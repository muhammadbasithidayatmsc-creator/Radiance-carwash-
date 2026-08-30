import React, { useState, useEffect } from 'react';
import {
  Car,
  Clock,
  Sparkles,
  Gift,
  Award,
  CheckCircle2,
  Phone,
  FileText,
  Printer,
  ChevronRight,
  Eye,
  Camera,
  Coins,
  ShieldCheck,
} from 'lucide-react';
import { Order, Customer, Reward, OrderProgress } from '../../types';
import { RadianceDataService } from '../../services/dataService';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { formatDate, formatDateTime, formatRupiah, ORDER_STATUS_DETAILS } from '../../utils/format';
import { InvoiceModal } from '../../components/common/InvoiceModal';

export const CustomerPortal: React.FC = () => {
  const { user } = useAuth();
  const { success, error } = useToast();

  const [activeTab, setActiveTab] = useState<'tracking' | 'history' | 'rewards'>('tracking');
  const [customerData, setCustomerData] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadCustomerData = async () => {
    setIsLoading(true);
    try {
      // Find customer by phone or take first customer
      let cust = null;
      if (user?.phone) {
        cust = await RadianceDataService.findCustomerByPhone(user.phone);
      }
      if (!cust) {
        const custList = await RadianceDataService.getCustomers();
        cust = custList[0] || null;
      }
      setCustomerData(cust);

      const [allOrders, allRewards] = await Promise.all([
        RadianceDataService.getOrders(),
        RadianceDataService.getRewards(),
      ]);

      if (cust) {
        setOrders(allOrders.filter((o) => o.customer_id === cust.id || o.customer?.phone === cust.phone));
      } else {
        setOrders(allOrders);
      }
      setRewards(allRewards);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCustomerData();
  }, [user]);

  const handleRedeemReward = async (reward: Reward) => {
    if (!customerData) return;
    const cost = reward.points_cost || reward.points_required || 0;
    if (customerData.points < cost) {
      error(`Poin tidak cukup! Butuh ${cost} poin, Anda memiliki ${customerData.points} poin.`);
      return;
    }

    try {
      await RadianceDataService.redeemReward(customerData.id, reward.id);
      success(`Selamat! Voucher "${reward.name}" berhasil ditukarkan.`);
      loadCustomerData();
    } catch (err: any) {
      error('Gagal menukarkan reward: ' + err.message);
    }
  };

  const activeOrders = orders.filter((o) => o.status !== 'selesai' && o.status !== 'diambil_customer');
  const historyOrders = orders.filter((o) => o.status === 'selesai' || o.status === 'diambil_customer');

  const STAGES_LIST = [
    { key: 'kendaraan_masuk', label: 'Kendaraan Masuk' },
    { key: 'before_photo', label: 'Foto Kondisi Awal' },
    { key: 'persiapan', label: 'Persiapan & Semprot Air' },
    { key: 'cuci', label: 'Cuci & Snow Foam' },
    { key: 'bilas', label: 'Bilas Bersih' },
    { key: 'vacuum', label: 'Vacuum & Lap Interior' },
    { key: 'finishing', label: 'Finishing & Semir Ban' },
    { key: 'after_photo', label: 'Foto After' },
    { key: 'quality_check', label: 'Quality Control (QC)' },
    { key: 'selesai', label: 'Selesai & Siap Diambil' },
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16">
      {/* Customer Header Banner */}
      <div className="bg-gradient-to-br from-[#1C1C1C] to-[#121212] border border-stone-800 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-widest">
              <Sparkles className="w-4 h-4" />
              Customer Loyalty Portal
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Halo, {customerData?.name || user?.name || 'Pelanggan Setia'} 👋
            </h1>
            <p className="text-xs text-stone-400">
              Selamat datang di portal tracking cucian & loyalty Radiance Carwash.
            </p>
          </div>

          {/* Points Pill Card */}
          <div className="bg-[#0F0F0F]/80 backdrop-blur-md border border-orange-500/30 rounded-2xl p-4 flex items-center gap-3.5 shadow-lg">
            <div className="w-12 h-12 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center border border-orange-500/30">
              <Coins className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider block">
                Total Poin Anda
              </span>
              <p className="text-2xl font-black text-white">
                {customerData?.points || 0} <span className="text-xs text-orange-400 font-bold">PTS</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-[#141414] p-1.5 rounded-2xl border border-stone-800 gap-1">
        <button
          onClick={() => setActiveTab('tracking')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'tracking'
              ? 'bg-orange-500 text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          Live Tracking ({activeOrders.length})
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'history'
              ? 'bg-orange-500 text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          Riwayat Cucian ({historyOrders.length})
        </button>
        <button
          onClick={() => setActiveTab('rewards')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'rewards'
              ? 'bg-orange-500 text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          Katalog Hadiah / Reward
        </button>
      </div>

      {/* TAB 1: LIVE TRACKING */}
      {activeTab === 'tracking' && (
        <div className="space-y-6">
          {activeOrders.length === 0 ? (
            <div className="bg-[#181818] border border-stone-800 rounded-3xl p-12 text-center text-stone-400 space-y-3">
              <Car className="w-12 h-12 mx-auto text-orange-400/60" />
              <p className="font-bold text-white text-base">Tidak ada kendaraan yang sedang dicuci</p>
              <p className="text-xs max-w-sm mx-auto">
                Bawa kendaraan Anda ke workshop Radiance Carwash & Autodetailing untuk menikmati layanan premium kami!
              </p>
            </div>
          ) : (
            activeOrders.map((order) => {
              const statusDetail = ORDER_STATUS_DETAILS[order.status] || ORDER_STATUS_DETAILS.menunggu;
              const beforePhotos = (order.photos || []).filter((p) => p.type === 'before');
              const afterPhotos = (order.photos || []).filter((p) => p.type === 'after');

              return (
                <div
                  key={order.id}
                  className="bg-[#181818] border border-stone-800 rounded-3xl p-6 space-y-6 shadow-2xl"
                >
                  {/* Top Details */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xl font-black text-white">
                          {order.vehicle?.plate_number}
                        </span>
                        <span className="text-xs font-bold text-orange-400 bg-orange-500/10 px-2.5 py-0.5 rounded-full border border-orange-500/30">
                          {order.service?.name}
                        </span>
                      </div>
                      <p className="text-xs text-stone-300 mt-1">
                        {order.vehicle?.brand} {order.vehicle?.model} · Helper: {order.helper?.name || 'Tim Radiance'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-black uppercase px-3 py-1 rounded-full border ${statusDetail.badgeClass}`}
                      >
                        {statusDetail.label}
                      </span>
                      <button
                        onClick={() => setSelectedInvoiceOrder(order)}
                        className="flex items-center gap-1 px-3 py-1 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold rounded-xl transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Invoice
                      </button>
                    </div>
                  </div>

                  {/* Visual Stepper Progression (10 Realtime Steps) */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-300">Live Status Progres:</span>
                      <span className="text-lg font-black text-orange-400">{order.progress_percentage}%</span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-3 bg-stone-900 rounded-full overflow-hidden border border-stone-800">
                      <div
                        className="h-full bg-gradient-to-r from-orange-500 via-amber-400 to-emerald-400 transition-all duration-700 shadow-md"
                        style={{ width: `${order.progress_percentage}%` }}
                      />
                    </div>

                    {/* Stepper Timeline */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2">
                      {STAGES_LIST.map((stage, idx) => {
                        const stepPercent = (idx + 1) * 10;
                        const isDone = order.progress_percentage >= stepPercent;
                        const isCurrent =
                          order.progress_percentage >= stepPercent - 10 &&
                          order.progress_percentage < stepPercent;

                        return (
                          <div
                            key={stage.key}
                            className={`p-2.5 rounded-xl border text-[11px] transition-all flex flex-col justify-between ${
                              isDone
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                : isCurrent
                                ? 'bg-orange-500/15 border-orange-500 text-white font-bold animate-pulse'
                                : 'bg-[#121212] border-stone-800/80 text-stone-400'
                            }`}
                          >
                            <span className="text-[9px] uppercase tracking-wider block text-stone-400">
                              Step {idx + 1}
                            </span>
                            <span className="mt-1 leading-tight font-semibold">{stage.label}</span>
                            <span className="mt-2 text-[10px] font-mono">
                              {isDone ? '✓ Selesai' : isCurrent ? '⏳ Sedang Berjalan' : 'Antre'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Photo Documentation (Before & After) */}
                  <div className="pt-4 border-t border-stone-800 space-y-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-1.5">
                      <Camera className="w-4 h-4" />
                      Dokumentasi Foto Real-time
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Before Photo Box */}
                      <div className="bg-[#121212] border border-stone-800 rounded-2xl p-3 space-y-2">
                        <span className="text-xs font-bold text-amber-400 block uppercase">
                          Kondisi Awal (Before)
                        </span>
                        {beforePhotos.length > 0 ? (
                          <div className="rounded-xl overflow-hidden aspect-video bg-black border border-stone-800">
                            <img
                              src={beforePhotos[0].image_url}
                              alt="Before"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="aspect-video rounded-xl bg-stone-900/60 border border-stone-800 flex items-center justify-center text-xs text-stone-400">
                            Foto sebelum cuci belum diunggah
                          </div>
                        )}
                      </div>

                      {/* After Photo Box */}
                      <div className="bg-[#121212] border border-stone-800 rounded-2xl p-3 space-y-2">
                        <span className="text-xs font-bold text-emerald-400 block uppercase">
                          Hasil Selesai (After)
                        </span>
                        {afterPhotos.length > 0 ? (
                          <div className="rounded-xl overflow-hidden aspect-video bg-black border border-stone-800">
                            <img
                              src={afterPhotos[0].image_url}
                              alt="After"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="aspect-video rounded-xl bg-stone-900/60 border border-stone-800 flex items-center justify-center text-xs text-stone-400">
                            Foto setelah cuci akan muncul saat selesai
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: HISTORY */}
      {activeTab === 'history' && (
        <div className="space-y-3">
          {historyOrders.length === 0 ? (
            <div className="bg-[#181818] border border-stone-800 rounded-3xl p-12 text-center text-stone-400">
              Belum ada riwayat transaksi cucian selesai.
            </div>
          ) : (
            historyOrders.map((o) => (
              <div
                key={o.id}
                className="bg-[#181818] border border-stone-800 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs shadow-lg"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-white text-sm">
                      {o.vehicle?.plate_number}
                    </span>
                    <span className="text-orange-400 font-bold bg-orange-500/10 px-2.5 py-0.5 rounded-full border border-orange-500/20">
                      {o.service?.name}
                    </span>
                  </div>
                  <p className="text-stone-300 mt-1">
                    {o.vehicle?.brand} {o.vehicle?.model} · {formatDateTime(o.created_at)}
                  </p>
                  <p className="text-stone-400 text-[11px] mt-0.5">
                    Invoice: <strong className="text-stone-300 font-mono">{o.invoice_number}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-left sm:text-right">
                    <span className="text-[10px] text-stone-400 uppercase">Total Biaya</span>
                    <p className="font-black text-white text-sm">{formatRupiah(o.total)}</p>
                    <span className="text-[10px] text-emerald-400 font-bold uppercase">
                      ✓ {o.payment_status}
                    </span>
                  </div>

                  <button
                    onClick={() => setSelectedInvoiceOrder(o)}
                    className="p-2.5 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl transition-colors"
                    title="Lihat Invoice"
                  >
                    <FileText className="w-4 h-4 text-orange-400" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: REWARDS CATALOG */}
      {activeTab === 'rewards' && (
        <div className="space-y-4">
          <div className="p-4 bg-orange-950/20 border border-orange-500/30 rounded-2xl text-xs text-orange-200 flex items-center gap-3">
            <Coins className="w-5 h-5 text-orange-400 shrink-0" />
            <div>
              <p className="font-bold">Kumpulkan poin di setiap transaksi!</p>
              <p className="text-[11px] text-stone-300">
                Poin dapat ditukarkan dengan cuci gratis, diskon paket detailing, atau merchandise eksklusif.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {rewards.map((reward) => {
              const canRedeem = (customerData?.points || 0) >= reward.points_cost;
              return (
                <div
                  key={reward.id}
                  className="bg-[#181818] border border-stone-800 rounded-3xl p-5 space-y-3 flex flex-col justify-between shadow-xl"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-white text-base">{reward.name}</h3>
                      <span className="px-2.5 py-1 rounded-full bg-orange-500/20 border border-orange-500/30 text-orange-400 text-xs font-black">
                        {reward.points_cost} PTS
                      </span>
                    </div>
                    <p className="text-xs text-stone-400 leading-relaxed">
                      {reward.description}
                    </p>
                  </div>

                  <button
                    onClick={() => handleRedeemReward(reward)}
                    disabled={!canRedeem}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                      canRedeem
                        ? 'bg-orange-500 hover:bg-orange-600 active:scale-95 text-white shadow-lg shadow-orange-500/25'
                        : 'bg-stone-900 text-stone-500 border border-stone-800 cursor-not-allowed'
                    }`}
                  >
                    <Gift className="w-3.5 h-3.5" />
                    {canRedeem ? 'Tukarkan Hadiah Ini' : 'Poin Belum Mencukupi'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      <InvoiceModal
        order={selectedInvoiceOrder}
        isOpen={Boolean(selectedInvoiceOrder)}
        onClose={() => setSelectedInvoiceOrder(null)}
      />
    </div>
  );
};
