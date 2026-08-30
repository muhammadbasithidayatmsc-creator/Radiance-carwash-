import React, { useState, useEffect } from 'react';
import {
  Car,
  Camera,
  CheckCircle2,
  Clock,
  Sparkles,
  Award,
  ChevronRight,
  ArrowRight,
  RefreshCw,
  Eye,
  AlertCircle,
} from 'lucide-react';
import { Order, OrderStatus, EmployeeBonus } from '../../types';
import { RadianceDataService } from '../../services/dataService';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { formatDate, formatDateTime, formatRupiah, ORDER_STATUS_DETAILS } from '../../utils/format';
import { CameraCaptureModal } from '../../components/common/CameraCaptureModal';

interface HelperDashboardProps {
  onNavigate?: (path: string) => void;
}

export const HelperDashboard: React.FC<HelperDashboardProps> = () => {
  const { user } = useAuth();
  const { success, error } = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [bonuses, setBonuses] = useState<EmployeeBonus[]>([]);
  const [activeTab, setActiveTab] = useState<'my_orders' | 'history' | 'bonuses'>('my_orders');

  // Camera modal state
  const [cameraModalConfig, setCameraModalConfig] = useState<{
    isOpen: boolean;
    orderId: string;
    type: 'before' | 'after';
  }>({
    isOpen: false,
    orderId: '',
    type: 'before',
  });

  const [isUpdating, setIsUpdating] = useState(false);

  const loadData = async () => {
    try {
      const [allOrders, allBonuses] = await Promise.all([
        RadianceDataService.getOrders(),
        RadianceDataService.getBonuses(),
      ]);

      // Filter for this helper or show all if helper not specifically assigned in demo
      const helperOrders = allOrders.filter(
        (o) => !o.helper_id || o.helper_id === user?.id || user?.role === 'super_admin'
      );
      setOrders(helperOrders);

      const helperBonuses = allBonuses.filter(
        (b) => b.employee_id === user?.id || user?.role === 'super_admin'
      );
      setBonuses(helperBonuses);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  // Status progression map
  const PROGRESS_STEPS: OrderStatus[] = [
    'kendaraan_masuk',
    'before_photo',
    'persiapan',
    'cuci',
    'bilas',
    'vacuum',
    'finishing',
    'after_photo',
    'quality_check',
    'selesai',
  ];

  const handleNextStep = async (order: Order) => {
    setIsUpdating(true);
    try {
      const currentIdx = PROGRESS_STEPS.indexOf(order.status);
      const nextStatus =
        currentIdx !== -1 && currentIdx < PROGRESS_STEPS.length - 1
          ? PROGRESS_STEPS[currentIdx + 1]
          : 'selesai';

      await RadianceDataService.updateOrderStatus(
        order.id,
        nextStatus,
        `Progres dinaikkan ke ${ORDER_STATUS_DETAILS[nextStatus]?.label} oleh ${user?.name || 'Helper'}`,
        user?.id
      );

      success(`Progres ${order.vehicle?.plate_number} diupdate ke: ${ORDER_STATUS_DETAILS[nextStatus]?.label}!`);
      loadData();
    } catch (err: any) {
      error('Gagal memperbarui status: ' + err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleMarkComplete = async (orderId: string) => {
    setIsUpdating(true);
    try {
      await RadianceDataService.updateOrderStatus(
        orderId,
        'selesai',
        'Pekerjaan cuci & detailing selesai sepenuhnya. Siap Quality Check/Diambil!',
        user?.id
      );
      success('Order berhasil ditandai SELESAI CUCI! Bonus otomatis tercatat.');
      loadData();
    } catch (err: any) {
      error('Gagal menyelesaikan order: ' + err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  // Metrics
  const activeJobs = orders.filter((o) => o.status !== 'selesai' && o.status !== 'diambil_customer');
  const completedToday = orders.filter((o) => o.status === 'selesai' || o.status === 'diambil_customer');
  const todayBonusTotal = bonuses.reduce((acc, b) => acc + (b.amount || 0), 0);

  return (
    <div className="space-y-6 pb-16 max-w-4xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider">
            <Award className="w-4 h-4" />
            Panel Helper / Tukang Cuci
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-0.5">
            Halo, {user?.name || 'Helper Radiance'} 👋
          </h1>
          <p className="text-xs text-stone-400 mt-1">
            Update tahapan cucian, foto sebelum/sesudah, dan pantau komisi harian Anda.
          </p>
        </div>

        <button
          onClick={loadData}
          className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-2 bg-stone-900 hover:bg-stone-800 text-stone-300 rounded-xl text-xs font-semibold border border-stone-800 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* 3 Metric Cards matching prompt */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-4 text-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
            Order Saya
          </span>
          <p className="text-2xl sm:text-3xl font-black text-orange-400 mt-1">
            {activeJobs.length}
          </p>
        </div>

        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-4 text-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
            Selesai Hari Ini
          </span>
          <p className="text-2xl sm:text-3xl font-black text-emerald-400 mt-1">
            {completedToday.length}
          </p>
        </div>

        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-4 text-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
            Bonus Hari Ini
          </span>
          <p className="text-xl sm:text-2xl font-black text-white mt-1">
            {formatRupiah(todayBonusTotal)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-[#141414] p-1.5 rounded-2xl border border-stone-800 gap-1">
        <button
          onClick={() => setActiveTab('my_orders')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'my_orders'
              ? 'bg-orange-500 text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          Cucian Aktif ({activeJobs.length})
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'history'
              ? 'bg-orange-500 text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          Riwayat Selesai ({completedToday.length})
        </button>
        <button
          onClick={() => setActiveTab('bonuses')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'bonuses'
              ? 'bg-orange-500 text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          Bonus Saya
        </button>
      </div>

      {/* Content */}
      {activeTab === 'my_orders' && (
        <div className="space-y-4">
          {activeJobs.length === 0 ? (
            <div className="bg-[#181818] border border-stone-800 rounded-3xl p-12 text-center text-stone-400 space-y-3">
              <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-400" />
              <p className="font-bold text-white text-base">Semua cucian telah selesai!</p>
              <p className="text-xs max-w-sm mx-auto">
                Tidak ada mobil dalam antrean pengerjaan Anda saat ini. Istirahat sejenak selagi menunggu order baru.
              </p>
            </div>
          ) : (
            activeJobs.map((order) => {
              const statusDetail = ORDER_STATUS_DETAILS[order.status] || ORDER_STATUS_DETAILS.menunggu;
              const beforePhotos = (order.photos || []).filter((p) => p.type === 'before');
              const afterPhotos = (order.photos || []).filter((p) => p.type === 'after');

              return (
                <div
                  key={order.id}
                  className="bg-[#181818] border border-stone-800/90 rounded-3xl p-5 sm:p-6 space-y-5 shadow-2xl"
                >
                  {/* Top Details */}
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-black text-white">
                          {order.vehicle?.plate_number}
                        </span>
                        <span className="text-xs text-orange-400 font-bold bg-orange-500/10 px-2.5 py-0.5 rounded-full border border-orange-500/20">
                          {order.service?.name}
                        </span>
                      </div>
                      <p className="text-xs text-stone-300 mt-1 font-medium">
                        {order.vehicle?.brand} {order.vehicle?.model} ({order.vehicle?.color || 'Warna -'})
                      </p>
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        Customer: <strong className="text-stone-300">{order.customer?.name}</strong> ({order.customer?.phone})
                      </p>
                    </div>

                    <span
                      className={`text-xs font-black uppercase px-3 py-1 rounded-full border ${statusDetail.badgeClass}`}
                    >
                      {statusDetail.label} ({order.progress_percentage}%)
                    </span>
                  </div>

                  {/* Notes if any */}
                  {order.notes && (
                    <div className="p-3 rounded-2xl bg-[#121212] border border-stone-800 text-xs text-amber-200/90 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span><strong>Catatan:</strong> {order.notes}</span>
                    </div>
                  )}

                  {/* Photo Thumbnails Gallery */}
                  {(beforePhotos.length > 0 || afterPhotos.length > 0) && (
                    <div className="flex gap-3 overflow-x-auto pb-1">
                      {beforePhotos.map((p) => (
                        <div key={p.id} className="relative w-24 h-16 rounded-xl overflow-hidden border border-stone-700 shrink-0">
                          <img src={p.image_url} alt="Before" className="w-full h-full object-cover" />
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/80 text-[9px] font-bold text-amber-400">
                            BEFORE
                          </span>
                        </div>
                      ))}
                      {afterPhotos.map((p) => (
                        <div key={p.id} className="relative w-24 h-16 rounded-xl overflow-hidden border border-emerald-700 shrink-0">
                          <img src={p.image_url} alt="After" className="w-full h-full object-cover" />
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/80 text-[9px] font-bold text-emerald-400">
                            AFTER
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-stone-400">
                      <span>Tahapan: <strong className="text-white">{statusDetail.label}</strong></span>
                      <span className="font-bold text-orange-400">{order.progress_percentage}%</span>
                    </div>
                    <div className="w-full h-2 bg-stone-900 rounded-full overflow-hidden border border-stone-800">
                      <div
                        className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-500"
                        style={{ width: `${order.progress_percentage}%` }}
                      />
                    </div>
                  </div>

                  {/* Action Buttons Group (Matching Prompt Exactly) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-stone-800">
                    <button
                      type="button"
                      onClick={() =>
                        setCameraModalConfig({ isOpen: true, orderId: order.id, type: 'before' })
                      }
                      className="flex items-center justify-center gap-1.5 py-3 px-2 bg-stone-900 hover:bg-stone-800 text-amber-300 font-bold rounded-2xl text-xs border border-amber-500/30 transition-all active:scale-95"
                    >
                      <Camera className="w-4 h-4 text-amber-400" />
                      FOTO BEFORE
                    </button>

                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleNextStep(order)}
                      className="flex items-center justify-center gap-1.5 py-3 px-2 bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 font-bold rounded-2xl text-xs border border-orange-500/40 transition-all active:scale-95"
                    >
                      <Sparkles className="w-4 h-4 text-orange-400" />
                      UPDATE PROGRES
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setCameraModalConfig({ isOpen: true, orderId: order.id, type: 'after' })
                      }
                      className="flex items-center justify-center gap-1.5 py-3 px-2 bg-stone-900 hover:bg-stone-800 text-pink-300 font-bold rounded-2xl text-xs border border-pink-500/30 transition-all active:scale-95"
                    >
                      <Camera className="w-4 h-4 text-pink-400" />
                      FOTO AFTER
                    </button>

                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleMarkComplete(order.id)}
                      className="flex items-center justify-center gap-1.5 py-3 px-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-2xl text-xs shadow-lg shadow-emerald-950/40 transition-all active:scale-95"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      SELESAI CUCI
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div className="space-y-3">
          {completedToday.map((o) => (
            <div
              key={o.id}
              className="bg-[#181818] border border-stone-800 rounded-3xl p-4 flex items-center justify-between text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-sm">{o.vehicle?.plate_number}</span>
                  <span className="text-orange-400 font-semibold">{o.service?.name}</span>
                </div>
                <p className="text-stone-400 mt-0.5">
                  Customer: {o.customer?.name} · Selesai pada {formatDateTime(o.completed_at || o.updated_at)}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 uppercase">
                  ✓ Selesai
                </span>
                <p className="text-white font-bold text-xs mt-1">
                  Bonus: +{formatRupiah(o.service?.helper_bonus || 5000)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bonuses Tab */}
      {activeTab === 'bonuses' && (
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-stone-800">
            <div>
              <h2 className="text-base font-bold text-white">Akumulasi Komisi & Bonus Anda</h2>
              <p className="text-xs text-stone-400">Bonus otomatis dicatat setiap kali Anda menyelesaikan order.</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-stone-400 uppercase font-semibold">Total Bonus</span>
              <p className="text-2xl font-black text-orange-400">{formatRupiah(todayBonusTotal)}</p>
            </div>
          </div>

          <div className="space-y-2">
            {bonuses.map((b) => (
              <div
                key={b.id}
                className="p-3.5 rounded-2xl bg-[#121212] border border-stone-800 flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-bold text-white">
                    Order Ref: {b.order?.invoice_number || b.order_id}
                  </p>
                  <p className="text-[11px] text-stone-400">
                    Tanggal: {formatDate(b.bonus_date)}
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-black text-emerald-400 text-sm">+{formatRupiah(b.amount)}</span>
                  <span
                    className={`block text-[10px] uppercase font-bold ${
                      b.status === 'paid' ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {b.status === 'paid' ? 'Sudah Ditransfer' : 'Menunggu Payroll'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Camera Capture Modal */}
      <CameraCaptureModal
        isOpen={cameraModalConfig.isOpen}
        orderId={cameraModalConfig.orderId}
        type={cameraModalConfig.type}
        uploadedBy={user?.id}
        onClose={() => setCameraModalConfig((prev) => ({ ...prev, isOpen: false }))}
        onSuccess={() => loadData()}
      />
    </div>
  );
};
