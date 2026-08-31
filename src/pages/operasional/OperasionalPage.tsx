import React, { useState, useEffect } from 'react';
import {
  Clock,
  Car,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Award,
  ChevronRight,
  Filter,
  RefreshCw,
  Printer,
  Camera,
} from 'lucide-react';
import { Order, Profile, OrderStatus } from '../../types';
import { RadianceDataService } from '../../services/dataService';
import { formatDateTime, formatRupiah, ORDER_STATUS_DETAILS } from '../../utils/format';
import { useToast } from '../../contexts/ToastContext';
import { InvoiceModal } from '../../components/common/InvoiceModal';

export const OperasionalPage: React.FC = () => {
  const { success, error } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [helpers, setHelpers] = useState<Profile[]>([]);
  const [activeTab, setActiveTab] = useState<'queue' | 'helpers' | 'qc'>('queue');
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [ordList, helpList] = await Promise.all([
        RadianceDataService.getOrders(),
        RadianceDataService.getHelpers(),
      ]);
      setOrders(ordList);
      setHelpers(helpList);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await RadianceDataService.updateOrderStatus(
        orderId,
        status,
        `Status diubah secara manual ke ${ORDER_STATUS_DETAILS[status]?.label} oleh Admin Operasional`
      );
      success(`Status order berhasil diupdate ke: ${ORDER_STATUS_DETAILS[status]?.label}`);
      loadData();
    } catch (err: any) {
      error('Gagal update status: ' + err.message);
    }
  };

  const handleAssignHelper = async (orderId: string, helperId: string) => {
    try {
      await RadianceDataService.assignHelperToOrder(orderId, helperId);
      success('Helper berhasil ditugaskan ke order!');
      loadData();
    } catch (err: any) {
      error('Gagal menugaskan helper: ' + err.message);
    }
  };

  const activeQueue = orders.filter((o) => o.status !== 'selesai' && o.status !== 'diambil_customer');
  const qcList = orders.filter((o) => o.status === 'quality_check' || o.status === 'after_photo');

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider">
            <Clock className="w-4 h-4" />
            Divisi Operasional & QC
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-0.5">
            Manajemen Antrean & Kontrol Kualitas
          </h1>
          <p className="text-xs sm:text-sm text-stone-400">
            Pantau alokasi helper, tahapan detailing, dan approval quality control.
          </p>
        </div>

        <button
          onClick={loadData}
          className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-2 bg-stone-900 hover:bg-stone-800 text-stone-300 rounded-xl text-xs font-semibold border border-stone-800 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Antrean
        </button>
      </div>

      {/* Tabs */}
      <div className="flex bg-[#141414] p-1.5 rounded-2xl border border-stone-800 gap-1">
        <button
          onClick={() => setActiveTab('queue')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'queue'
              ? 'bg-orange-500 text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          Antrean Berjalan ({activeQueue.length})
        </button>
        <button
          onClick={() => setActiveTab('qc')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'qc'
              ? 'bg-orange-500 text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          Approval QC ({qcList.length})
        </button>
        <button
          onClick={() => setActiveTab('helpers')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'helpers'
              ? 'bg-orange-500 text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          Beban Kerja Helper ({helpers.length})
        </button>
      </div>

      {/* TAB 1: Antrean Berjalan */}
      {activeTab === 'queue' && (
        <div className="space-y-4">
          {activeQueue.length === 0 ? (
            <div className="bg-[#181818] border border-stone-800 rounded-3xl p-12 text-center text-stone-400">
              Tidak ada antrean cucian aktif saat ini.
            </div>
          ) : (
            activeQueue.map((order) => {
              const statusDetail = ORDER_STATUS_DETAILS[order.status] || ORDER_STATUS_DETAILS.menunggu;
              return (
                <div
                  key={order.id}
                  className="bg-[#181818] border border-stone-800 rounded-3xl p-5 space-y-4 shadow-xl"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded border border-orange-500/20">
                          {order.invoice_number}
                        </span>
                        <span className="text-base font-black text-white">{order.vehicle?.plate_number}</span>
                        <span className="text-xs text-orange-400 font-bold">({order.service?.name})</span>
                      </div>
                      <p className="text-xs text-stone-400 mt-1">
                        Kendaraan: {order.vehicle?.brand} {order.vehicle?.model} · Customer: {order.customer?.name} ({order.customer?.phone})
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-black uppercase px-3 py-1 rounded-full border ${statusDetail.badgeClass}`}>
                        {statusDetail.label} ({order.progress_percentage}%)
                      </span>
                      <button
                        onClick={() => setSelectedInvoiceOrder(order)}
                        className="p-2 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-bold"
                        title="Invoice"
                      >
                        <Printer className="w-3.5 h-3.5 text-orange-400" />
                      </button>
                    </div>
                  </div>

                  {/* Helper Assignment & Status Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-stone-400 mb-1">
                        Tugaskan / Ganti Helper:
                      </label>
                      <select
                        value={order.helper_id || ''}
                        onChange={(e) => handleAssignHelper(order.id, e.target.value)}
                        className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500"
                      >
                        <option value="">-- Pilih Helper --</option>
                        {helpers.map((h) => (
                          <option key={h.id} value={h.id} className="bg-[#181818]">
                            {h.name} (Tukang Cuci)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase text-stone-400 mb-1">
                        Override Status Cepat:
                      </label>
                      <select
                        value={order.status}
                        onChange={(e) => handleUpdateStatus(order.id, e.target.value as OrderStatus)}
                        className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500 font-bold text-orange-400"
                      >
                        {Object.entries(ORDER_STATUS_DETAILS).map(([key, val]) => (
                          <option key={key} value={key} className="bg-[#181818] text-white">
                            {val.label} ({val.percentage}%)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: Approval QC */}
      {activeTab === 'qc' && (
        <div className="space-y-4">
          {qcList.length === 0 ? (
            <div className="bg-[#181818] border border-stone-800 rounded-3xl p-12 text-center text-stone-400">
              Tidak ada mobil yang sedang menunggu Quality Check saat ini.
            </div>
          ) : (
            qcList.map((order) => (
              <div
                key={order.id}
                className="bg-[#181818] border border-stone-800 rounded-3xl p-6 space-y-4 shadow-xl"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-extrabold text-white text-base">
                      {order.vehicle?.plate_number} - {order.service?.name}
                    </h3>
                    <p className="text-xs text-stone-400">
                      Dikerjakan oleh: <strong className="text-white">{order.helper?.name}</strong>
                    </p>
                  </div>
                  <button
                    onClick={() => handleUpdateStatus(order.id, 'selesai')}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-lg"
                  >
                    ✓ Lolos QC & Tandai Selesai
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: Helper Workload */}
      {activeTab === 'helpers' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {helpers.map((h) => {
            const helperJobs = orders.filter(
              (o) => o.helper_id === h.id && o.status !== 'selesai' && o.status !== 'diambil_customer'
            );
            const finishedCount = orders.filter(
              (o) => o.helper_id === h.id && (o.status === 'selesai' || o.status === 'diambil_customer')
            ).length;

            return (
              <div
                key={h.id}
                className="bg-[#181818] border border-stone-800 rounded-3xl p-5 space-y-4 shadow-xl"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-400 flex items-center justify-center font-bold text-sm">
                    {(h.name || 'H').substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">{h.name}</h3>
                    <p className="text-xs text-stone-400">{h.phone || '0812...'}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-stone-800">
                  <div className="bg-[#121212] p-3 rounded-2xl border border-stone-800">
                    <span className="text-stone-400 block text-[10px] uppercase font-bold">Sedang Dikerjakan</span>
                    <p className="text-xl font-black text-orange-400 mt-0.5">{helperJobs.length} Mobil</p>
                  </div>
                  <div className="bg-[#121212] p-3 rounded-2xl border border-stone-800">
                    <span className="text-stone-400 block text-[10px] uppercase font-bold">Selesai Hari Ini</span>
                    <p className="text-xl font-black text-emerald-400 mt-0.5">{finishedCount} Mobil</p>
                  </div>
                </div>
              </div>
            );
          })}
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
