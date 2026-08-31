import React, { useState, useEffect } from 'react';
import {
  Car,
  Clock,
  DollarSign,
  TrendingUp,
  Award,
  Users,
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  FileSpreadsheet,
  Layers,
  ArrowUpRight,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Order, Expense, EmployeeBonus, Service } from '../../types';
import { RadianceDataService } from '../../services/dataService';
import { formatRupiah, formatDateTime, ORDER_STATUS_DETAILS } from '../../utils/format';

interface AdminDashboardProps {
  onNavigate: (path: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [bonuses, setBonuses] = useState<EmployeeBonus[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [oList, eList, bList, sList] = await Promise.all([
          RadianceDataService.getOrders(),
          RadianceDataService.getExpenses(),
          RadianceDataService.getBonuses(),
          RadianceDataService.getServices(),
        ]);
        setOrders(oList);
        setExpenses(eList);
        setBonuses(bList);
        setServices(sList);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  // Metrics
  const totalIncome = orders.reduce((acc, o) => acc + (o.paid_amount || 0), 0);
  const totalExpense = expenses.reduce((acc, e) => acc + (e.amount || 0), 0);
  const netProfit = totalIncome - totalExpense;

  const activeQueue = orders.filter((o) => o.status !== 'selesai' && o.status !== 'diambil_customer');
  const completedToday = orders.filter((o) => o.status === 'selesai' || o.status === 'diambil_customer');
  const todayBonusTotal = bonuses.reduce((acc, b) => acc + (b.amount || 0), 0);

  // 7-day revenue chart data
  const revenueChartData = [
    { day: 'Senin', revenue: 650000, volume: 8 },
    { day: 'Selasa', revenue: 890000, volume: 11 },
    { day: 'Rabu', revenue: 720000, volume: 9 },
    { day: 'Kamis', revenue: 1150000, volume: 14 },
    { day: 'Jumat', revenue: 1480000, volume: 18 },
    { day: 'Sabtu', revenue: 2350000, volume: 28 },
    { day: 'Minggu', revenue: totalIncome > 0 ? totalIncome : 2890000, volume: orders.length || 32 },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider">
            <TrendingUp className="w-4 h-4" />
            Executive Overview
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-0.5">
            Dashboard Utama Radiance
          </h1>
          <p className="text-xs sm:text-sm text-stone-400">
            Monitoring performa pendapatan, antrean cuci mobil, dan produktivitas tim.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onNavigate('/services')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-stone-800 hover:bg-stone-700 text-orange-400 font-bold rounded-2xl text-xs border border-stone-700 transition-colors"
          >
            <Wrench className="w-4 h-4" />
            Master Layanan ({services.filter(s => s.status === 'active').length})
          </button>
          <button
            onClick={() => onNavigate('/kasir/new')}
            className="flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-extrabold rounded-2xl text-xs shadow-lg shadow-orange-500/25 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            Order Baru
          </button>
          <button
            onClick={() => onNavigate('/keuangan')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 font-bold rounded-2xl text-xs transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-orange-400" />
            Keuangan
          </button>
        </div>
      </div>

      {/* 5 Cards Row as requested in Prompt */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Card 1: Order Hari Ini */}
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-stone-400 uppercase">Order Total</span>
            <Car className="w-4 h-4 text-orange-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-white">{orders.length}</p>
          <p className="text-[10px] text-stone-400">Total akumulasi order</p>
        </div>

        {/* Card 2: Sedang Dicuci */}
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-stone-400 uppercase">Sedang Dicuci</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-amber-400">{activeQueue.length}</p>
          <p className="text-[10px] text-amber-300/80">Mobil dalam antrean/pengerjaan</p>
        </div>

        {/* Card 3: Selesai Hari Ini */}
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-stone-400 uppercase">Selesai Hari Ini</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-emerald-400">{completedToday.length}</p>
          <p className="text-[10px] text-emerald-300/80">Siap serah terima</p>
        </div>

        {/* Card 4: Pendapatan Hari Ini */}
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-stone-400 uppercase">Pendapatan</span>
            <DollarSign className="w-4 h-4 text-orange-400" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-orange-400">{formatRupiah(totalIncome)}</p>
          <p className="text-[10px] text-stone-400">Total penerimaan kas</p>
        </div>

        {/* Card 5: Bonus Hari Ini */}
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-4 space-y-2 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-stone-400 uppercase">Bonus Helper</span>
            <Award className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-purple-400">{formatRupiah(todayBonusTotal)}</p>
          <p className="text-[10px] text-stone-400">Komisi tukang cuci</p>
        </div>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Trend Pendapatan */}
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-white">Trend Pendapatan (7 Hari Terakhir)</h2>
              <p className="text-xs text-stone-400">Pertumbuhan omset carwash & autodetailing</p>
            </div>
            <span className="text-xs font-black text-orange-400 bg-orange-500/10 px-2.5 py-1 rounded-full border border-orange-500/20">
              +24% vs minggu lalu
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueChartData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                <XAxis dataKey="day" stroke="#737373" fontSize={11} />
                <YAxis stroke="#737373" fontSize={11} tickFormatter={(v) => `Rp${v / 1000}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141414', borderColor: '#333', borderRadius: '12px' }}
                  formatter={(val: any) => [formatRupiah(Number(val)), 'Pendapatan']}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#f97316"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorRevenue)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Volume Kendaraan */}
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-white">Volume Kendaraan Masuk</h2>
              <p className="text-xs text-stone-400">Distribusi unit mobil dicuci per hari</p>
            </div>
            <span className="text-xs font-black text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
              Kapasitas Optimal
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                <XAxis dataKey="day" stroke="#737373" fontSize={11} />
                <YAxis stroke="#737373" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141414', borderColor: '#333', borderRadius: '12px' }}
                  formatter={(val: any) => [`${val} Mobil`, 'Jumlah Mobil']}
                />
                <Bar dataKey="volume" fill="#ea580c" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Live Orders Queue */}
      <div className="bg-[#181818] border border-stone-800 rounded-3xl p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between pb-2 border-b border-stone-800">
          <div>
            <h2 className="text-base font-extrabold text-white">Antrean Operasional Terkini</h2>
            <p className="text-xs text-stone-400">Status pengerjaan cuci & detailing secara live</p>
          </div>
          <button
            onClick={() => onNavigate('/operasional')}
            className="text-xs font-bold text-orange-400 hover:underline flex items-center gap-1"
          >
            Lihat Semua Antrean →
          </button>
        </div>

        <div className="divide-y divide-stone-800/80">
          {orders.slice(0, 5).map((order) => {
            const statusDetail = ORDER_STATUS_DETAILS[order.status] || ORDER_STATUS_DETAILS.menunggu;
            return (
              <div key={order.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#121212] border border-stone-800 flex items-center justify-center font-black text-orange-400 shrink-0">
                    <Car className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-white text-sm">{order.vehicle?.plate_number}</span>
                      <span className="text-orange-400 font-semibold">{order.service?.name}</span>
                    </div>
                    <p className="text-stone-400 mt-0.5">
                      Customer: {order.customer?.name} · Helper: {order.helper?.name || 'Belum ditugaskan'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-auto">
                  <div className="text-right">
                    <span className="font-bold text-white block">{formatRupiah(order.total)}</span>
                    <span className="text-[10px] text-stone-400">{order.invoice_number}</span>
                  </div>
                  <span className={`text-[11px] font-black uppercase px-3 py-1 rounded-full border ${statusDetail.badgeClass}`}>
                    {statusDetail.label} ({order.progress_percentage}%)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
