import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  FileSpreadsheet,
  PlusCircle,
  TrendingDown,
  TrendingUp,
  Award,
  Calendar,
  Download,
  Receipt,
  CheckCircle2,
  AlertCircle,
  X,
  Upload,
} from 'lucide-react';
import { Order, Expense, EmployeeBonus, ExpenseCategory } from '../../types';
import { RadianceDataService } from '../../services/dataService';
import { formatDate, formatDateTime, formatRupiah } from '../../utils/format';
import { exportFinancialReportToExcel, exportOrdersToExcel } from '../../utils/excel';
import { useToast } from '../../contexts/ToastContext';
import { uploadFileToStorage } from '../../lib/supabase';

export const KeuanganPage: React.FC = () => {
  const { success, error } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [bonuses, setBonuses] = useState<EmployeeBonus[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'expenses' | 'bonuses' | 'reports'>('overview');

  // Expense Modal State
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseCategoryId, setExpenseCategoryId] = useState('');
  const [expenseAmount, setExpenseAmount] = useState<number>(0);
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [expenseNotes, setExpenseNotes] = useState('');
  const [expenseReceiptFile, setExpenseReceiptFile] = useState<File | null>(null);
  const [isSavingExpense, setIsSavingExpense] = useState(false);

  const loadData = async () => {
    try {
      const [ordList, expList, bonList, catList] = await Promise.all([
        RadianceDataService.getOrders(),
        RadianceDataService.getExpenses(),
        RadianceDataService.getBonuses(),
        RadianceDataService.getExpenseCategories(),
      ]);
      setOrders(ordList);
      setExpenses(expList);
      setBonuses(bonList);
      setCategories(catList);
      if (catList.length > 0 && !expenseCategoryId) {
        setExpenseCategoryId(catList[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const totalIncome = orders.reduce((acc, o) => acc + (o.paid_amount || 0), 0);
  const totalExpenses = expenses.reduce((acc, e) => acc + (e.amount || 0), 0);
  const netProfit = totalIncome - totalExpenses;
  const totalBonuses = bonuses.reduce((acc, b) => acc + (b.amount || 0), 0);

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseTitle || expenseAmount <= 0) {
      error('Harap masukkan nama pengeluaran dan nominal yang valid');
      return;
    }

    setIsSavingExpense(true);
    try {
      let receiptUrl = undefined;
      if (expenseReceiptFile) {
        receiptUrl = await uploadFileToStorage('expense-proofs', expenseReceiptFile, 'expense');
      }

      await RadianceDataService.addExpense({
        title: expenseTitle,
        category_id: expenseCategoryId || undefined,
        amount: expenseAmount,
        expense_date: expenseDate,
        description: expenseNotes,
        receipt_url: receiptUrl,
      });

      success('Pengeluaran berhasil dicatat!');
      setIsExpenseModalOpen(false);
      setExpenseTitle('');
      setExpenseAmount(0);
      setExpenseReceiptFile(null);
      loadData();
    } catch (err: any) {
      error('Gagal mencatat pengeluaran: ' + err.message);
    } finally {
      setIsSavingExpense(false);
    }
  };

  const handleMarkBonusPaid = async (bonusId: string) => {
    try {
      await RadianceDataService.markBonusAsPaid(bonusId);
      success('Bonus helper berhasil ditandai LUNAS / DIBAYAR!');
      loadData();
    } catch (err: any) {
      error('Gagal memproses status bonus: ' + err.message);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider">
            <DollarSign className="w-4 h-4" />
            Divisi Finansial & Akuntansi
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-0.5">
            Manajemen Keuangan & Payroll
          </h1>
          <p className="text-xs sm:text-sm text-stone-400">
            Catat arus kas masuk, pengeluaran operasional, komisi helper, dan ekspor laporan Excel.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsExpenseModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white font-extrabold rounded-2xl text-xs shadow-lg shadow-rose-950/30 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            + Catat Pengeluaran
          </button>
          <button
            onClick={() => exportFinancialReportToExcel(orders, expenses, bonuses)}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-2xl text-xs shadow-lg transition-all"
          >
            <Download className="w-4 h-4" />
            Export Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* 4 Financial Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 space-y-2 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-400 uppercase">Pemasukan (Omset)</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400">{formatRupiah(totalIncome)}</p>
          <p className="text-[10px] text-stone-400">Dari total {orders.length} transaksi</p>
        </div>

        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 space-y-2 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-400 uppercase">Pengeluaran Operasional</span>
            <TrendingDown className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-black text-rose-400">{formatRupiah(totalExpenses)}</p>
          <p className="text-[10px] text-stone-400">Biaya shampoo, listrik, logistik</p>
        </div>

        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 space-y-2 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-400 uppercase">Laba Bersih (Net Profit)</span>
            <DollarSign className="w-4 h-4 text-orange-400" />
          </div>
          <p className="text-2xl font-black text-orange-400">{formatRupiah(netProfit)}</p>
          <p className="text-[10px] text-stone-400">Omset dikurangi pengeluaran</p>
        </div>

        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 space-y-2 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-400 uppercase">Komisi / Bonus Helper</span>
            <Award className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-black text-purple-400">{formatRupiah(totalBonuses)}</p>
          <p className="text-[10px] text-stone-400">Alokasi bagi hasil tukang cuci</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-[#141414] p-1.5 rounded-2xl border border-stone-800 gap-1">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'overview'
              ? 'bg-orange-500 text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          Semua Transaksi Masuk ({orders.length})
        </button>
        <button
          onClick={() => setActiveTab('expenses')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'expenses'
              ? 'bg-orange-500 text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          Pengeluaran ({expenses.length})
        </button>
        <button
          onClick={() => setActiveTab('bonuses')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'bonuses'
              ? 'bg-orange-500 text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          Payroll & Bonus ({bonuses.length})
        </button>
      </div>

      {/* Content */}
      {activeTab === 'overview' && (
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between pb-3 border-b border-stone-800">
            <h2 className="text-sm font-bold text-white uppercase">Daftar Pemasukan Carwash</h2>
            <button
              onClick={() => exportOrdersToExcel(orders)}
              className="text-xs text-orange-400 font-bold hover:underline flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" /> Download Orders Excel
            </button>
          </div>

          <div className="divide-y divide-stone-800/80">
            {orders.map((o) => (
              <div key={o.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-orange-400 font-bold">{o.invoice_number}</span>
                    <span className="font-bold text-white">{o.vehicle?.plate_number}</span>
                    <span className="text-stone-400">({o.customer?.name})</span>
                  </div>
                  <p className="text-stone-400 text-[11px] mt-0.5">
                    {o.service?.name} · {formatDateTime(o.created_at)}
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-black text-white text-sm block">{formatRupiah(o.paid_amount)}</span>
                  <span className="text-[10px] uppercase font-bold text-emerald-400">{o.payment_status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'expenses' && (
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between pb-3 border-b border-stone-800">
            <h2 className="text-sm font-bold text-white uppercase">Rincian Pengeluaran Operasional</h2>
            <button
              onClick={() => setIsExpenseModalOpen(true)}
              className="text-xs text-orange-400 font-bold hover:underline"
            >
              + Tambah Pengeluaran
            </button>
          </div>

          <div className="divide-y divide-stone-800/80">
            {expenses.map((e) => (
              <div key={e.id} className="py-3.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-white text-sm">{e.title}</p>
                  <p className="text-stone-400 text-[11px] mt-0.5">
                    Kategori: {e.category?.name || 'Operasional'} · Tanggal: {formatDate(e.expense_date)}
                  </p>
                  {e.description && <p className="text-stone-400 text-[11px] mt-0.5">{e.description}</p>}
                </div>
                <div className="text-right">
                  <span className="font-black text-rose-400 text-sm block">- {formatRupiah(e.amount)}</span>
                  {e.receipt_url && (
                    <a
                      href={e.receipt_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] text-orange-400 hover:underline inline-flex items-center gap-0.5"
                    >
                      <Receipt className="w-3 h-3" /> Bukti Struk
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'bonuses' && (
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between pb-3 border-b border-stone-800">
            <h2 className="text-sm font-bold text-white uppercase">Rekap Komisi Tukang Cuci / Helper</h2>
            <span className="text-xs text-purple-400 font-bold">Total: {formatRupiah(totalBonuses)}</span>
          </div>

          <div className="divide-y divide-stone-800/80">
            {bonuses.map((b) => (
              <div key={b.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-white text-sm">
                    {b.employee?.name || 'Helper Radiance'}
                  </p>
                  <p className="text-stone-400 text-[11px] mt-0.5">
                    Order Ref: {b.order?.invoice_number || b.order_id} · {formatDate(b.bonus_date)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="font-black text-emerald-400 text-sm block">+{formatRupiah(b.amount)}</span>
                    <span className={`text-[10px] font-bold uppercase ${b.status === 'paid' ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {b.status === 'paid' ? 'Sudah Dibayar' : 'Belum Ditransfer'}
                    </span>
                  </div>

                  {b.status !== 'paid' && (
                    <button
                      onClick={() => handleMarkBonusPaid(b.id)}
                      className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-colors"
                    >
                      Bayar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      {isExpenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#181818] border border-stone-800 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <h3 className="font-bold text-white text-base">Catat Pengeluaran Operasional</h3>
              <button
                onClick={() => setIsExpenseModalOpen(false)}
                className="text-stone-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateExpense} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Nama Pengeluaran *</label>
                <input
                  type="text"
                  placeholder="Beli Sabun Snow Foam & Semir Ban"
                  value={expenseTitle}
                  onChange={(e) => setExpenseTitle(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Kategori Pengeluaran</label>
                <select
                  value={expenseCategoryId}
                  onChange={(e) => setExpenseCategoryId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#181818]">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Nominal (Rp) *</label>
                <input
                  type="number"
                  min="0"
                  placeholder="150000"
                  value={expenseAmount || ''}
                  onChange={(e) => setExpenseAmount(Number(e.target.value) || 0)}
                  required
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm font-bold text-rose-400 focus:border-orange-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Tanggal</label>
                <input
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Upload Bukti Struk / Nota</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setExpenseReceiptFile(e.target.files?.[0] || null)}
                  className="w-full text-[11px] text-stone-400 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:bg-stone-800 file:text-stone-300"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsExpenseModalOpen(false)}
                  className="flex-1 py-2.5 bg-stone-800 text-stone-300 rounded-xl font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingExpense}
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-extrabold shadow-lg shadow-orange-500/25"
                >
                  {isSavingExpense ? 'Menyimpan...' : 'Simpan Pengeluaran'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
