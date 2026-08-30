import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  FileSpreadsheet,
  Download,
  Upload,
  RotateCcw,
  CheckCircle2,
  SlidersHorizontal,
  Info,
  ShieldCheck,
  Calendar,
  User,
} from 'lucide-react';
import { ExcelTemplateConfig, TargetCustomerField } from '../../types';
import {
  getCustomerExcelTemplate,
  saveCustomerExcelTemplate,
  resetCustomerExcelTemplate,
  downloadOfficialTemplateSample,
  readExcelStructure,
  TARGET_FIELD_DEFINITIONS,
} from '../../utils/excel';
import { useToast } from '../../contexts/ToastContext';
import { formatDateTime } from '../../utils/format';

interface ExcelTemplateManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTemplateUpdated: () => void;
}

export const ExcelTemplateManagerModal: React.FC<ExcelTemplateManagerModalProps> = ({
  isOpen,
  onClose,
  onTemplateUpdated,
}) => {
  const { success, error, info } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [template, setTemplate] = useState<ExcelTemplateConfig | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editableMappings, setEditableMappings] = useState<Record<string, TargetCustomerField>>({});

  const loadTemplate = () => {
    const current = getCustomerExcelTemplate();
    setTemplate(current);
    if (current) {
      setEditableMappings({ ...current.mappings });
    } else {
      setEditableMappings({});
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadTemplate();
      setIsEditing(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleUploadTemplateFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const structure = await readExcelStructure(file);
      const mappingsRecord: Record<string, TargetCustomerField> = {};
      structure.columnMappings.forEach((m) => {
        mappingsRecord[m.excelColumn] = m.targetField;
      });

      const newTemplateConfig: ExcelTemplateConfig = {
        templateName: file.name,
        sheetName: structure.selectedSheet,
        headers: structure.headers,
        mappings: mappingsRecord,
        updated_at: new Date().toISOString(),
        saved_by: 'Admin',
      };

      saveCustomerExcelTemplate(newTemplateConfig);
      setTemplate(newTemplateConfig);
      setEditableMappings(mappingsRecord);
      success(`Template resmi berhasil diatur dari file "${file.name}"!`);
      onTemplateUpdated();
    } catch (err: any) {
      error('Gagal membaca template: ' + err.message);
    }
  };

  const handleSaveMappingChanges = () => {
    if (!template) return;

    const updatedTemplate: ExcelTemplateConfig = {
      ...template,
      mappings: editableMappings,
      updated_at: new Date().toISOString(),
    };

    saveCustomerExcelTemplate(updatedTemplate);
    setTemplate(updatedTemplate);
    setIsEditing(false);
    success('Konfigurasi pemetaan template berhasil disimpan!');
    onTemplateUpdated();
  };

  const handleResetToDefault = () => {
    if (window.confirm('Kembalikan konfigurasi template ke default sistem?')) {
      resetCustomerExcelTemplate();
      setTemplate(null);
      setEditableMappings({});
      info('Template dikembalikan ke default sistem.');
      onTemplateUpdated();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-stone-900 border border-stone-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-800 bg-stone-950/70">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-orange-500/10 border border-orange-500/30 text-orange-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white tracking-tight">
                Pengaturan Template Excel Pelanggan
              </h2>
              <p className="text-xs text-stone-400">
                Atur struktur kolom baku agar Import & Export otomatis presisi setiap hari.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white rounded-lg hover:bg-stone-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Quick Actions Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="file"
              ref={fileInputRef}
              accept=".xlsx, .xls"
              onChange={handleUploadTemplateFile}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-2 p-3.5 bg-stone-950 hover:bg-stone-800/80 text-white rounded-xl border border-stone-800 text-xs font-bold transition-all shadow-sm group"
            >
              <Upload className="w-4 h-4 text-orange-400 group-hover:scale-110 transition-transform" />
              Upload & Set File Template Baru
            </button>

            <button
              onClick={downloadOfficialTemplateSample}
              className="flex items-center justify-center gap-2 p-3.5 bg-stone-950 hover:bg-stone-800/80 text-white rounded-xl border border-stone-800 text-xs font-bold transition-all shadow-sm group"
            >
              <Download className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
              Download Template Contoh (.xlsx)
            </button>
          </div>

          {/* Current Template Status Card */}
          <div className="p-4 rounded-xl bg-stone-950/60 border border-stone-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-stone-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-orange-400" />
                Status Template Aktif:
              </div>
              {template ? (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                  Template Khusus Disimpan
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-stone-800 text-stone-400 text-[10px] font-bold">
                  Default Standar Sistem
                </span>
              )}
            </div>

            {template ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                <div>
                  <span className="text-stone-500 text-[10px] uppercase font-bold block">Nama File</span>
                  <span className="font-mono text-stone-200 font-bold truncate block">
                    {template.templateName}
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 text-[10px] uppercase font-bold block">Jumlah Kolom</span>
                  <span className="font-mono text-stone-200 font-bold block">
                    {template.headers.length} Kolom
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 text-[10px] uppercase font-bold block">Terakhir Diperbarui</span>
                  <span className="text-stone-300 block">
                    {formatDateTime(template.updated_at)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-stone-400 leading-relaxed">
                Saat ini sistem menggunakan struktur baku default Radiance (Nama, No WhatsApp, Plat Nomor, Merk, Model, Poin, Alamat, Email). Anda dapat meng-upload file template pelanggan resmi (misal: <strong>data_pelanggan_xxx.xlsx</strong>) di atas.
              </p>
            )}
          </div>

          {/* Column Mappings Table if Template is active */}
          {template && template.headers && template.headers.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-stone-300 uppercase tracking-wider">
                  Daftar Kolom Template & Pemetaan:
                </h3>
                {!isEditing ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="text-xs text-orange-400 hover:text-orange-300 font-semibold"
                  >
                    Edit Pemetaan
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setIsEditing(false);
                        setEditableMappings({ ...template.mappings });
                      }}
                      className="text-xs text-stone-400 hover:text-stone-300"
                    >
                      Batal
                    </button>
                    <button
                      onClick={handleSaveMappingChanges}
                      className="text-xs font-bold text-emerald-400 hover:text-emerald-300"
                    >
                      Simpan Perubahan
                    </button>
                  </div>
                )}
              </div>

              <div className="border border-stone-800 rounded-xl overflow-hidden bg-stone-950/40">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-950 text-stone-400 uppercase tracking-wider font-semibold border-b border-stone-800">
                    <tr>
                      <th className="py-2.5 px-3">Kolom Excel</th>
                      <th className="py-2.5 px-3">Field Database</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-800/60 font-mono">
                    {template.headers.map((hdr, idx) => {
                      const field = isEditing ? editableMappings[hdr] || 'ignore' : template.mappings[hdr] || 'ignore';
                      const def = TARGET_FIELD_DEFINITIONS.find((d) => d.field === field);

                      return (
                        <tr key={idx} className="hover:bg-stone-900/60">
                          <td className="py-2.5 px-3 font-sans font-bold text-white">
                            {hdr}
                          </td>
                          <td className="py-2 px-3 font-sans">
                            {isEditing ? (
                              <select
                                value={field}
                                onChange={(e) =>
                                  setEditableMappings({
                                    ...editableMappings,
                                    [hdr]: e.target.value as TargetCustomerField,
                                  })
                                }
                                className="px-2.5 py-1 bg-stone-900 border border-stone-700 text-stone-200 rounded-lg text-xs"
                              >
                                {TARGET_FIELD_DEFINITIONS.map((d) => (
                                  <option key={d.field} value={d.field}>
                                    {d.label} {d.required ? '(Wajib)' : ''}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                                  field === 'phone' || field === 'name'
                                    ? 'bg-orange-500/20 text-orange-400'
                                    : field !== 'ignore'
                                    ? 'bg-emerald-500/20 text-emerald-400'
                                    : 'bg-stone-800 text-stone-500'
                                }`}
                              >
                                {def?.label || field}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-stone-800 bg-stone-950/70">
          {template ? (
            <button
              onClick={handleResetToDefault}
              className="flex items-center gap-1.5 px-3 py-1.5 text-stone-500 hover:text-rose-400 text-xs transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset ke Default
            </button>
          ) : (
            <div />
          )}

          <button
            onClick={onClose}
            className="px-5 py-2 bg-stone-800 hover:bg-stone-700 text-white font-bold rounded-xl text-xs transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
