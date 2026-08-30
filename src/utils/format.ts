import { OrderStatus } from '../types';

export const formatRupiah = (amount: number | string | undefined | null): string => {
  if (amount === undefined || amount === null || isNaN(Number(amount))) return 'Rp 0';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num).replace('IDR', 'Rp').trim();
};

export const formatNumber = (num: number | undefined | null): string => {
  if (num === undefined || num === null || isNaN(num)) return '0';
  return new Intl.NumberFormat('id-ID').format(num);
};

export const formatDate = (dateString: string | Date | undefined | null): string => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
};

export const formatTime = (dateString: string | Date | undefined | null): string => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
};

export const formatDateTime = (dateString: string | Date | undefined | null): string => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  return `${formatDate(d)}, ${formatTime(d)} WIB`;
};

export const generateInvoiceNumber = (sequence = 1): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const seq = String(sequence).padStart(4, '0');
  return `INV-${year}${month}${day}-${seq}`;
};

export const ORDER_STATUS_DETAILS: Record<
  OrderStatus,
  { label: string; percentage: number; color: string; badgeClass: string; stepIndex: number }
> = {
  menunggu: {
    label: 'Menunggu',
    percentage: 5,
    color: '#94A3B8',
    badgeClass: 'bg-slate-800/80 text-slate-300 border-slate-700',
    stepIndex: 0,
  },
  kendaraan_masuk: {
    label: 'Kendaraan Masuk',
    percentage: 15,
    color: '#38BDF8',
    badgeClass: 'bg-sky-950/80 text-sky-400 border-sky-800',
    stepIndex: 1,
  },
  before_photo: {
    label: 'Foto Before',
    percentage: 25,
    color: '#818CF8',
    badgeClass: 'bg-indigo-950/80 text-indigo-400 border-indigo-800',
    stepIndex: 2,
  },
  persiapan: {
    label: 'Persiapan',
    percentage: 35,
    color: '#F59E0B',
    badgeClass: 'bg-amber-950/80 text-amber-400 border-amber-800',
    stepIndex: 3,
  },
  cuci: {
    label: 'Pencucian',
    percentage: 45,
    color: '#FB923C',
    badgeClass: 'bg-orange-950/80 text-orange-400 border-orange-800',
    stepIndex: 4,
  },
  bilas: {
    label: 'Pembilasan',
    percentage: 55,
    color: '#06B6D4',
    badgeClass: 'bg-cyan-950/80 text-cyan-400 border-cyan-800',
    stepIndex: 5,
  },
  vacuum: {
    label: 'Vacuum Interior',
    percentage: 65,
    color: '#A855F7',
    badgeClass: 'bg-purple-950/80 text-purple-400 border-purple-800',
    stepIndex: 6,
  },
  finishing: {
    label: 'Finishing & Semir',
    percentage: 75,
    color: '#F97316',
    badgeClass: 'bg-orange-900/80 text-orange-300 border-orange-700',
    stepIndex: 7,
  },
  after_photo: {
    label: 'Foto After',
    percentage: 85,
    color: '#EC4899',
    badgeClass: 'bg-pink-950/80 text-pink-400 border-pink-800',
    stepIndex: 8,
  },
  quality_check: {
    label: 'Quality Check',
    percentage: 92,
    color: '#10B981',
    badgeClass: 'bg-emerald-950/80 text-emerald-400 border-emerald-800',
    stepIndex: 9,
  },
  selesai: {
    label: 'Selesai Cuci',
    percentage: 100,
    color: '#22C55E',
    badgeClass: 'bg-green-950/80 text-green-400 border-green-700',
    stepIndex: 10,
  },
  diambil_customer: {
    label: 'Diambil Customer',
    percentage: 100,
    color: '#14B8A6',
    badgeClass: 'bg-teal-950/80 text-teal-300 border-teal-700',
    stepIndex: 11,
  },
  dibatalkan: {
    label: 'Dibatalkan',
    percentage: 0,
    color: '#EF4444',
    badgeClass: 'bg-red-950/80 text-red-400 border-red-800',
    stepIndex: -1,
  },
};

export const ORDER_TIMELINE_STEPS: { status: OrderStatus; label: string; shortLabel: string }[] = [
  { status: 'kendaraan_masuk', label: 'Kendaraan Masuk', shortLabel: 'Masuk' },
  { status: 'before_photo', label: 'Foto Before', shortLabel: 'Before' },
  { status: 'cuci', label: 'Proses Cuci', shortLabel: 'Cuci' },
  { status: 'bilas', label: 'Pembilasan', shortLabel: 'Bilas' },
  { status: 'vacuum', label: 'Vacuum Interior', shortLabel: 'Vacuum' },
  { status: 'finishing', label: 'Finishing Semir', shortLabel: 'Finishing' },
  { status: 'after_photo', label: 'Foto After', shortLabel: 'After' },
  { status: 'quality_check', label: 'Quality Check', shortLabel: 'QC' },
  { status: 'selesai', label: 'Selesai & Siap Diambil', shortLabel: 'Selesai' },
];

export const getProgressPercentage = (status: OrderStatus): number => {
  return ORDER_STATUS_DETAILS[status]?.percentage || 0;
};

export const cleanPhoneNumber = (phone: string): string => {
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.substring(1);
  } else if (!cleaned.startsWith('62') && cleaned.length > 5) {
    cleaned = '62' + cleaned;
  }
  return cleaned;
};
