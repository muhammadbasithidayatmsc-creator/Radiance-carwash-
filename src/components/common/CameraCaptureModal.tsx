import React, { useState, useRef } from 'react';
import { Camera, Upload, X, Check, RefreshCw, Image as ImageIcon } from 'lucide-react';
import { uploadFileToStorage } from '../../lib/supabase';
import { RadianceDataService } from '../../services/dataService';
import { useToast } from '../../contexts/ToastContext';

interface CameraCaptureModalProps {
  orderId: string;
  type: 'before' | 'after';
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (photoUrl: string) => void;
  uploadedBy?: string;
}

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  orderId,
  type,
  isOpen,
  onClose,
  onSuccess,
  uploadedBy,
}) => {
  const { success, error } = useToast();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleRetake = () => {
    setPreviewUrl(null);
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      error('Harap ambil foto terlebih dahulu');
      return;
    }

    setIsUploading(true);
    try {
      // Upload to Supabase Storage 'vehicle-photos'
      const publicUrl = await uploadFileToStorage('vehicle-photos', selectedFile, `order-${orderId}`);
      
      // Save record in database
      await RadianceDataService.addVehiclePhoto(orderId, type, publicUrl, uploadedBy);

      // If before photo, update status to before_photo or next stage
      if (type === 'before') {
        await RadianceDataService.updateOrderStatus(orderId, 'before_photo', 'Foto before berhasil diunggah oleh helper', uploadedBy);
      } else if (type === 'after') {
        await RadianceDataService.updateOrderStatus(orderId, 'after_photo', 'Foto after berhasil diunggah oleh helper', uploadedBy);
      }

      success(`Foto ${type.toUpperCase()} berhasil disimpan!`);
      onSuccess(publicUrl);
      onClose();
    } catch (err: any) {
      error('Gagal mengunggah foto: ' + (err.message || 'Error'));
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="bg-[#181818] border border-stone-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 bg-[#1F1F1F] border-b border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-500/10 text-orange-400 border border-orange-500/20">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">
                Foto {type === 'before' ? 'BEFORE (Sebelum Cuci)' : 'AFTER (Setelah Cuci)'}
              </h3>
              <p className="text-xs text-stone-400">Gunakan kamera HP atau pilih dari galeri</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-white p-2 rounded-lg hover:bg-stone-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {/* Hidden Camera Input with capture="environment" for direct mobile camera invocation */}
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleFileChange}
          />

          {!previewUrl ? (
            <div className="border-2 border-dashed border-stone-700 hover:border-orange-500/60 rounded-2xl p-8 text-center transition-all bg-[#121212] flex flex-col items-center justify-center gap-4">
              <div className="w-16 h-16 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 flex items-center justify-center">
                <Camera className="w-8 h-8" />
              </div>
              <div>
                <p className="font-bold text-white text-base">Ambil Foto Kondisi Mobil</p>
                <p className="text-xs text-stone-400 max-w-xs mt-1">
                  Pastikan plat nomor dan kondisi bodi mobil terlihat jelas dan terang.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 w-full pt-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-bold rounded-xl text-sm transition-all shadow-lg shadow-orange-500/20"
                >
                  <Camera className="w-4 h-4" />
                  Buka Kamera HP
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative rounded-2xl overflow-hidden border border-stone-700 bg-black aspect-video flex items-center justify-center">
                <img
                  src={previewUrl}
                  alt={`Preview ${type}`}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-3 left-3 px-3 py-1 bg-black/70 backdrop-blur-md rounded-full text-xs font-bold uppercase tracking-wider text-orange-400 border border-orange-500/30">
                  {type === 'before' ? 'Before Photo' : 'After Photo'}
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleRetake}
                  disabled={isUploading}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-300 font-semibold rounded-xl text-xs transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Ambil Ulang
                </button>
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={isUploading}
                  className="flex-2 flex items-center justify-center gap-2 py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-bold rounded-xl text-xs transition-all shadow-lg shadow-orange-500/20"
                >
                  {isUploading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Mengunggah...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Simpan & Kirim
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
