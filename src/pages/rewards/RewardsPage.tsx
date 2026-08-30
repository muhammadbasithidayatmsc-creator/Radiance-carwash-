import React, { useState, useEffect } from 'react';
import { Gift, Coins, PlusCircle, Sparkles, X, CheckCircle2 } from 'lucide-react';
import { Reward } from '../../types';
import { RadianceDataService } from '../../services/dataService';
import { useToast } from '../../contexts/ToastContext';

export const RewardsPage: React.FC = () => {
  const { success, error } = useToast();
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [pointsCost, setPointsCost] = useState<number>(50);

  const loadRewards = async () => {
    try {
      const list = await RadianceDataService.getRewards();
      setRewards(list);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadRewards();
  }, []);

  const handleCreateReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || pointsCost <= 0) {
      error('Harap masukkan nama reward dan biaya poin yang valid');
      return;
    }

    try {
      await RadianceDataService.createReward({
        name,
        description,
        points_cost: pointsCost,
        stock: 999,
        is_active: true,
      });

      success('Hadiah loyalitas baru berhasil ditambahkan!');
      setIsModalOpen(false);
      setName('');
      setDescription('');
      loadRewards();
    } catch (err: any) {
      error('Gagal menambahkan reward: ' + err.message);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider">
            <Gift className="w-4 h-4" />
            Program Loyalitas & Retensi
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-0.5">
            Katalog Reward Poin Pelanggan
          </h1>
          <p className="text-xs sm:text-sm text-stone-400">
            Kelola voucher cuci gratis, diskon paket detailing, dan merchandise yang dapat ditukarkan customer.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-extrabold rounded-2xl text-xs shadow-lg shadow-orange-500/25 transition-all"
        >
          <PlusCircle className="w-4 h-4" />
          + Tambah Reward Baru
        </button>
      </div>

      {/* Rewards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {rewards.map((r) => (
          <div
            key={r.id}
            className="bg-[#181818] border border-stone-800 hover:border-orange-500/40 rounded-3xl p-6 space-y-4 shadow-xl transition-all flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-white text-base">{r.name}</h3>
                <span className="px-3 py-1 rounded-full bg-orange-500/20 border border-orange-500/30 text-orange-400 text-xs font-black">
                  {r.points_cost} PTS
                </span>
              </div>
              <p className="text-xs text-stone-400 leading-relaxed min-h-[36px]">
                {r.description}
              </p>
            </div>

            <div className="pt-3 border-t border-stone-800 flex items-center justify-between text-xs text-stone-400">
              <span>Status: <strong className="text-emerald-400">Aktif</strong></span>
              <span className="text-orange-400 font-bold">Katalog Live</span>
            </div>
          </div>
        ))}
      </div>

      {/* Add Reward Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#181818] border border-stone-800 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <h3 className="font-bold text-white text-base">Tambah Reward Poin Baru</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-stone-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateReward} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Nama Hadiah / Voucher *</label>
                <input
                  type="text"
                  placeholder="Contoh: Gratis Cuci Mobil Reguler 1x"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Deskripsi Reward</label>
                <textarea
                  rows={2}
                  placeholder="Syarat & ketentuan penukaran..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Biaya Poin Penukaran (PTS) *</label>
                <input
                  type="number"
                  min="1"
                  value={pointsCost}
                  onChange={(e) => setPointsCost(Number(e.target.value) || 0)}
                  required
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm font-bold text-orange-400 focus:border-orange-500 font-mono"
                />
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
                  Simpan Reward
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
