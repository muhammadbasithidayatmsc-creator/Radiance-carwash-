import React, { useState, useEffect } from 'react';
import {
  Wrench,
  Sparkles,
  PlusCircle,
  Clock,
  Award,
  Coins,
  Edit,
  Trash2,
  X,
  CheckCircle2,
} from 'lucide-react';
import { Service } from '../../types';
import { RadianceDataService } from '../../services/dataService';
import { formatRupiah } from '../../utils/format';
import { useToast } from '../../contexts/ToastContext';

export const ServicesPage: React.FC = () => {
  const { success, error } = useToast();
  const [services, setServices] = useState<Service[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<number>(0);
  const [durationMinutes, setDurationMinutes] = useState<number>(45);
  const [helperBonus, setHelperBonus] = useState<number>(5000);
  const [points, setPoints] = useState<number>(10);

  const loadServices = async () => {
    try {
      const list = await RadianceDataService.getServices();
      setServices(list);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const handleOpenModal = (serv?: Service) => {
    if (serv) {
      setEditingService(serv);
      setName(serv.name);
      setDescription(serv.description || '');
      setPrice(serv.price);
      setDurationMinutes(serv.duration_minutes);
      setHelperBonus(serv.helper_bonus);
      setPoints(serv.points);
    } else {
      setEditingService(null);
      setName('');
      setDescription('');
      setPrice(50000);
      setDurationMinutes(45);
      setHelperBonus(5000);
      setPoints(10);
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || price <= 0) {
      error('Harap masukkan nama layanan dan tarif harga yang valid');
      return;
    }

    try {
      if (editingService) {
        await RadianceDataService.updateService(editingService.id, {
          name,
          description,
          price,
          duration_minutes: durationMinutes,
          helper_bonus: helperBonus,
          points,
        });
        success('Layanan berhasil diperbarui!');
      } else {
        await RadianceDataService.createService({
          name,
          description,
          price,
          duration_minutes: durationMinutes,
          helper_bonus: helperBonus,
          points,
          stages: [
            { key: 'kendaraan_masuk', label: 'Kendaraan Masuk', order: 1 },
            { key: 'cuci', label: 'Cuci & Sabun Foam', order: 2 },
            { key: 'bilas', label: 'Bilas Bersih', order: 3 },
            { key: 'vacuum', label: 'Vacuum Interior', order: 4 },
            { key: 'finishing', label: 'Finishing & Semir Ban', order: 5 },
          ],
        });
        success('Layanan baru berhasil ditambahkan!');
      }

      setIsModalOpen(false);
      loadServices();
    } catch (err: any) {
      error('Gagal menyimpan layanan: ' + err.message);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider">
            <Wrench className="w-4 h-4" />
            Master Data
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-0.5">
            Katalog Paket Layanan & Detailing
          </h1>
          <p className="text-xs sm:text-sm text-stone-400">
            Atur daftar harga layanan, estimasi durasi pengerjaan, poin loyalitas, serta alokasi bonus tukang cuci.
          </p>
        </div>

        <button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-extrabold rounded-2xl text-xs shadow-lg shadow-orange-500/25 transition-all"
        >
          <PlusCircle className="w-4 h-4" />
          + Tambah Layanan Baru
        </button>
      </div>

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {services.map((s) => (
          <div
            key={s.id}
            className="bg-[#181818] border border-stone-800 hover:border-orange-500/40 rounded-3xl p-6 space-y-4 shadow-xl transition-all flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <h3 className="font-black text-white text-lg">{s.name}</h3>
                <button
                  onClick={() => handleOpenModal(s)}
                  className="p-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-400 hover:text-orange-400 transition-colors"
                >
                  <Edit className="w-4 h-4" />
                </button>
              </div>

              <p className="text-2xl font-black text-orange-400">{formatRupiah(s.price)}</p>

              <p className="text-xs text-stone-400 leading-relaxed min-h-[36px]">
                {s.description || 'Layanan perawatan standar profesional Radiance.'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-stone-800/80 text-xs">
              <div className="bg-[#121212] p-2.5 rounded-xl border border-stone-800 text-center">
                <span className="text-[10px] text-stone-400 block font-semibold">Durasi</span>
                <span className="font-bold text-white mt-0.5 block">{s.duration_minutes}m</span>
              </div>
              <div className="bg-[#121212] p-2.5 rounded-xl border border-stone-800 text-center">
                <span className="text-[10px] text-stone-400 block font-semibold">Bonus Helper</span>
                <span className="font-bold text-purple-400 mt-0.5 block">+{formatRupiah(s.helper_bonus)}</span>
              </div>
              <div className="bg-[#121212] p-2.5 rounded-xl border border-stone-800 text-center">
                <span className="text-[10px] text-stone-400 block font-semibold">Poin Cust</span>
                <span className="font-bold text-amber-400 mt-0.5 block">+{s.points} Poin</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Add / Edit Service */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#181818] border border-stone-800 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <h3 className="font-bold text-white text-base">
                {editingService ? 'Edit Layanan' : 'Tambah Layanan Baru'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-stone-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Nama Layanan *</label>
                <input
                  type="text"
                  placeholder="Contoh: Cuci Snow Foam Premium"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Deskripsi</label>
                <textarea
                  rows={2}
                  placeholder="Detail fasilitas paket cuci..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Tarif Harga (Rp) *</label>
                  <input
                    type="number"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value) || 0)}
                    required
                    className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm font-bold text-orange-400 focus:border-orange-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Estimasi Durasi (Menit)</label>
                  <input
                    type="number"
                    min="5"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value) || 30)}
                    className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Komisi Helper (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={helperBonus}
                    onChange={(e) => setHelperBonus(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Poin Loyalitas</label>
                  <input
                    type="number"
                    min="0"
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500 font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 bg-stone-800 text-stone-300 rounded-xl font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-extrabold shadow-lg"
                >
                  Simpan Layanan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
