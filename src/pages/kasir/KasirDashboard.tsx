import React, { useState, useEffect } from 'react';
import {
  Clock,
  PlusCircle,
  Search,
  CheckCircle2,
  AlertCircle,
  FileText,
  DollarSign,
  Car,
  User,
  Phone,
  Printer,
  Sparkles,
  Layers,
  ChevronRight,
} from 'lucide-react';
import { Order } from '../../types';
import { RadianceDataService } from '../../services/dataService';
import { formatDate, formatDateTime, formatRupiah, ORDER_STATUS_DETAILS } from '../../utils/format';
import { InvoiceModal } from '../../components/common/InvoiceModal';
import { useToast } from '../../contexts/ToastContext';

interface KasirDashboardProps {
  onNavigate: (path: string) => void;
}

export const KasirDashboard: React.FC<KasirDashboardProps> = ({ onNavigate }) => {
  const { success, error } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [selectedOrderForInvoice, setSelectedOrderForInvoice] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadOrders = async () => {
    setIsLoading(true);
    try {
      const data = await RadianceDataService.getOrders();
      setOrders(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  // Filtered orders
  const filteredOrders = orders.filter((o) => {
    const q = searchQuery.toLowerCase().trim();
    const matchSearch =
      !q ||
      o.invoice_number.toLowerCase().includes(q) ||
      (o.customer?.name || '').toLowerCase().includes(q) ||
      (o.customer?.phone || '').includes(q) ||
      (o.vehicle?.plate_number || '').toLowerCase().includes(q) ||
      (o.vehicle?.model || '').toLowerCase().includes(q);

    if (!matchSearch) return false;

    if (selectedStatusFilter === 'active') {
      return o.status !== 'selesai' && o.status !== 'diambil_customer' && o.status !== 'dibatalkan';
    }
    if (selectedStatusFilter === 'completed') {
      return o.status === 'selesai' || o.status === 'diambil_customer';
    }
    if (selectedStatusFilter === 'unpaid') {
      return o.payment_status !== 'lunas';
    }
    return true;
  });

  const handleQuickPay = async (orderId: string, remaining: number) => {
    try {
      await RadianceDataService.recordPayment(orderId, remaining, 'cash', undefined, 'Pelunasan Kasir');
      success('Pembayaran pelunasan berhasil dicatat!');
      loadOrders();
    } catch (err: any) {
      error('Gagal memproses pembayaran: ' + err.message);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2.5">
            <span className="p-2 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-400">
              <Clock className="w-6 h-6" />
            </span>
            KASIR & ANTREAN CUCIAN
          </h1>
          <p className="text-xs sm:text-sm text-stone-400 mt-1">
            Kelola antrean kendaraan, penerimaan pembayaran, dan cetak invoice pelanggan.
          </p>
        </div>

        <button
          onClick={() => onNavigate('/kasir/new')}
          className="flex items-center justify-center gap-2 px-5 py-3 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-extrabold rounded-2xl text-sm transition-all shadow-xl shadow-orange-500/25"
        >
          <PlusCircle className="w-4 h-4" />
          + BUAT ORDER BARU
        </button>
      </div>

      {/* Stats Mini Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#181818] border border-stone-800 rounded-2xl p-4">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Antrean Aktif</span>
          <p className="text-2xl font-black text-orange-400 mt-1">
            {orders.filter((o) => o.status !== 'selesai' && o.status !== 'diambil_customer').length}
          </p>
        </div>
        <div className="bg-[#181818] border border-stone-800 rounded-2xl p-4">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Selesai Hari Ini</span>
          <p className="text-2xl font-black text-emerald-400 mt-1">
            {orders.filter((o) => o.status === 'selesai' || o.status === 'diambil_customer').length}
          </p>
        </div>
        <div className="bg-[#181818] border border-stone-800 rounded-2xl p-4">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Total Order</span>
          <p className="text-2xl font-black text-white mt-1">{orders.length}</p>
        </div>
        <div className="bg-[#181818] border border-stone-800 rounded-2xl p-4">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Belum Lunas</span>
          <p className="text-2xl font-black text-amber-400 mt-1">
            {orders.filter((o) => o.payment_status !== 'lunas').length}
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-[#181818] border border-stone-800 rounded-3xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-stone-400" />
            <input
              type="text"
              placeholder="Cari Plat Nomor, Invoice, Nama Customer, No WA..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white placeholder-stone-400 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: 'all', label: 'Semua Order' },
              { id: 'active', label: 'Antrean Aktif' },
              { id: 'completed', label: 'Selesai' },
              { id: 'unpaid', label: 'Belum Lunas' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedStatusFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  selectedStatusFilter === tab.id
                    ? 'bg-orange-500 text-white shadow-md'
                    : 'bg-[#0D0D0D] border border-stone-800 text-stone-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {filteredOrders.length === 0 ? (
          <div className="bg-[#181818] border border-stone-800 rounded-3xl p-12 text-center text-stone-400 space-y-3">
            <Car className="w-12 h-12 mx-auto text-stone-400" />
            <p className="font-bold text-white text-base">Tidak ada order yang cocok</p>
            <p className="text-xs max-w-sm mx-auto">
              Silakan buat order baru atau ubah kata kunci pencarian Anda.
            </p>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const statusDetail = ORDER_STATUS_DETAILS[order.status] || ORDER_STATUS_DETAILS.menunggu;
            return (
              <div
                key={order.id}
                className="bg-[#181818] border border-stone-800/90 hover:border-orange-500/40 rounded-3xl p-5 transition-all shadow-xl space-y-4"
              >
                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-800/80">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-black text-orange-400 bg-orange-500/10 px-2.5 py-1 rounded-lg border border-orange-500/20">
                      {order.invoice_number}
                    </span>
                    <span className="text-xs text-stone-400">
                      {formatDateTime(order.created_at)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-black uppercase px-3 py-1 rounded-full border ${statusDetail.badgeClass}`}
                    >
                      {statusDetail.label} ({order.progress_percentage}%)
                    </span>
                    <span
                      className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                        order.payment_status === 'lunas'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {(order.payment_status || 'belum_bayar').toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {/* Vehicle & Service */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Car className="w-4 h-4 text-orange-400 shrink-0" />
                      <span className="font-extrabold text-white text-sm">
                        {order.vehicle?.plate_number}
                      </span>
                    </div>
                    <p className="text-stone-300 font-medium">
                      {order.vehicle?.brand} {order.vehicle?.model} ({order.vehicle?.color || 'Warna -'})
                    </p>
                    <p className="text-orange-400 font-bold">
                      {order.service?.name}
                    </p>
                  </div>

                  {/* Customer & Helper */}
                  <div className="space-y-1 text-stone-300">
                    <div className="flex items-center gap-1.5 font-bold text-white">
                      <User className="w-3.5 h-3.5 text-stone-400" />
                      {order.customer?.name}
                    </div>
                    <div className="flex items-center gap-1.5 text-stone-400">
                      <Phone className="w-3.5 h-3.5" />
                      {order.customer?.phone}
                    </div>
                    <p className="text-stone-400 text-[11px]">
                      Helper: <strong className="text-stone-200">{order.helper?.name || 'Belum ditugaskan'}</strong>
                    </p>
                  </div>

                  {/* Payment Amounts & Actions */}
                  <div className="flex flex-col justify-between items-start md:items-end space-y-2">
                    <div className="text-left md:text-right">
                      <span className="text-[10px] text-stone-400 uppercase font-semibold">Total Tagihan</span>
                      <p className="text-base font-black text-white">{formatRupiah(order.total)}</p>
                      {order.remaining_amount > 0 && (
                        <p className="text-[11px] text-amber-400 font-bold">
                          Sisa: {formatRupiah(order.remaining_amount)}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 w-full md:w-auto">
                      {order.remaining_amount > 0 && (
                        <button
                          onClick={() => handleQuickPay(order.id, order.remaining_amount)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors"
                        >
                          Lunasi
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedOrderForInvoice(order)}
                        className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-bold transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5 text-orange-400" />
                        Invoice
                      </button>
                    </div>
                  </div>
                </div>

                {/* Progress Bar Visual */}
                <div className="pt-2 border-t border-stone-800/60">
                  <div className="flex justify-between text-[11px] text-stone-400 mb-1">
                    <span>Progres Pengerjaan</span>
                    <span className="font-bold text-orange-400">{order.progress_percentage}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-500"
                      style={{ width: `${order.progress_percentage}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Invoice Modal */}
      <InvoiceModal
        order={selectedOrderForInvoice}
        isOpen={Boolean(selectedOrderForInvoice)}
        onClose={() => setSelectedOrderForInvoice(null)}
      />
    </div>
  );
};
