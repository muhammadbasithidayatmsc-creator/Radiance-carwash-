import React, { useState, useEffect, useRef } from 'react';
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
  AlertCircle,
  FileSpreadsheet,
  FileText,
  Upload,
  RefreshCw,
  Search,
  Filter,
  Shield,
  Truck,
  Layers,
  ChevronDown,
  Check,
  Eye,
  Calendar,
  Zap,
  Info,
} from 'lucide-react';
import { Service, ServiceCategory, SERVICE_CATEGORIES, BUSINESS_INFO } from '../../types';
import { RadianceDataService } from '../../services/dataService';
import { formatRupiah } from '../../utils/format';
import { useToast } from '../../contexts/ToastContext';
import { ServiceImportResult, ServiceImportPreviewItem } from '../../services/serviceService';

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  'PAKET CUCIAN MOBIL': {
    bg: 'bg-blue-500/10',
    text: 'text-blue-400',
    border: 'border-blue-500/30',
  },
  'PAKET SALON MOBIL & INTERIOR': {
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    border: 'border-emerald-500/30',
  },
  'PAKET POLES BODY': {
    bg: 'bg-amber-500/10',
    text: 'text-amber-400',
    border: 'border-amber-500/30',
  },
  'PAKET UNDERCARRIAGE & ANTI KARAT': {
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    border: 'border-red-500/30',
  },
  'PAKET NANO COATING LAMINATING': {
    bg: 'bg-purple-500/10',
    text: 'text-purple-400',
    border: 'border-purple-500/30',
  },
};

export const ServicesPage: React.FC = () => {
  const { success, error, info } = useToast();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'active' | 'inactive'>('all');

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [detailService, setDetailService] = useState<Service | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Service | null>(null);

  // Import State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importResult, setImportResult] = useState<ServiceImportResult | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('PAKET CUCIAN MOBIL');
  const [categoryNote, setCategoryNote] = useState('');
  const [price, setPrice] = useState<number>(0);
  const [bonusHelper, setBonusHelper] = useState<number>(10000);
  const [durationMinutes, setDurationMinutes] = useState<number>(45);
  const [durationDays, setDurationDays] = useState('');
  const [durability, setDurability] = useState('');
  const [insurance, setInsurance] = useState('');
  const [pickupDeliveryIncluded, setPickupDeliveryIncluded] = useState(false);
  const [points, setPoints] = useState<number>(10);
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [benefits, setBenefits] = useState<string[]>([]);
  const [newBenefitInput, setNewBenefitInput] = useState('');

  const loadServices = async () => {
    try {
      setLoading(true);
      const list = await RadianceDataService.getServices();
      setServices(list);
    } catch (e) {
      console.error(e);
      error('Gagal memuat master layanan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  // Filtered List
  const filteredServices = services.filter((s) => {
    if (selectedStatus !== 'all' && s.status !== selectedStatus) return false;
    if (selectedCategory !== 'all' && (s.category || '').toUpperCase() !== (selectedCategory || '').toUpperCase()) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchName = s.name.toLowerCase().includes(q);
      const matchDesc = s.description?.toLowerCase().includes(q);
      const matchCat = (s.category || '').toLowerCase().includes(q);
      const matchBenefits = s.benefits?.some((b) => b.toLowerCase().includes(q));
      if (!matchName && !matchDesc && !matchCat && !matchBenefits) return false;
    }
    return true;
  });

  // Category counts
  const categoryCounts = SERVICE_CATEGORIES.reduce((acc, cat) => {
    acc[cat] = services.filter((s) => (s.category || '').toUpperCase() === (cat || '').toUpperCase()).length;
    return acc;
  }, {} as Record<string, number>);

  const activeCount = services.filter((s) => s.status === 'active').length;
  const inactiveCount = services.filter((s) => s.status === 'inactive').length;

  const handleOpenFormModal = (serv?: Service) => {
    if (serv) {
      setEditingService(serv);
      setName(serv.name);
      setCategory(serv.category);
      setCategoryNote(serv.category_note || '');
      setPrice(serv.price);
      setBonusHelper(serv.bonus_helper || serv.helper_bonus || 10000);
      setDurationMinutes(serv.duration_minutes || 45);
      setDurationDays(serv.duration_days || '');
      setDurability(serv.durability || '');
      setInsurance(serv.insurance || '');
      setPickupDeliveryIncluded(Boolean(serv.pickup_delivery_included));
      setPoints(serv.points || 10);
      setDescription(serv.description || '');
      setStatus(serv.status || 'active');
      setBenefits(serv.benefits ? [...serv.benefits] : []);
    } else {
      setEditingService(null);
      setName('');
      setCategory('PAKET CUCIAN MOBIL');
      setCategoryNote('');
      setPrice(50000);
      setBonusHelper(10000);
      setDurationMinutes(45);
      setDurationDays('');
      setDurability('');
      setInsurance('');
      setPickupDeliveryIncluded(false);
      setPoints(10);
      setDescription('');
      setStatus('active');
      setBenefits([]);
    }
    setNewBenefitInput('');
    setIsFormModalOpen(true);
  };

  const handleAddBenefit = () => {
    if (!newBenefitInput.trim()) return;
    setBenefits([...benefits, newBenefitInput.trim()]);
    setNewBenefitInput('');
  };

  const handleRemoveBenefit = (index: number) => {
    setBenefits(benefits.filter((_, i) => i !== index));
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || price <= 0) {
      error('Harap masukkan nama layanan dan tarif harga yang valid.');
      return;
    }

    try {
      const payload: Partial<Service> & { name: string; price: number } = {
        name: name.trim(),
        category,
        category_note: categoryNote.trim() || undefined,
        price,
        bonus_helper: bonusHelper,
        helper_bonus: bonusHelper,
        duration_minutes: durationMinutes,
        duration_days: durationDays.trim() || undefined,
        durability: durability.trim() || undefined,
        insurance: insurance.trim() || undefined,
        pickup_delivery_included: pickupDeliveryIncluded,
        points,
        description: description.trim(),
        benefits,
        status,
      };

      if (editingService) {
        payload.id = editingService.id;
        await RadianceDataService.saveService(payload);
        success(`Layanan "${name}" berhasil diperbarui!`);
      } else {
        await RadianceDataService.saveService(payload);
        success(`Layanan baru "${name}" berhasil ditambahkan ke katalog!`);
      }

      setIsFormModalOpen(false);
      await loadServices();
    } catch (err: any) {
      error('Gagal menyimpan layanan: ' + (err.message || err));
    }
  };

  const handleToggleStatus = async (serv: Service) => {
    try {
      const updated = await RadianceDataService.toggleServiceStatus(serv.id);
      success(`Status "${serv.name}" diubah menjadi ${updated.status === 'active' ? 'AKTIF' : 'NONAKTIF'}`);
      await loadServices();
    } catch (err: any) {
      error('Gagal mengubah status: ' + err.message);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      const res = await RadianceDataService.deleteService(deleteTarget.id);
      if (res.softDeleted) {
        info(res.message);
      } else {
        success(res.message);
      }
      setDeleteTarget(null);
      await loadServices();
    } catch (err: any) {
      error('Gagal menghapus layanan: ' + err.message);
    }
  };

  const handleResetDefaults = async () => {
    if (
      window.confirm(
        'Apakah Anda yakin ingin memulihkan 22 Master Layanan Resmi Radiance? Data perubahan kustom pada 22 layanan default akan di-reset.'
      )
    ) {
      try {
        await RadianceDataService.resetToDefaultServices();
        success('Berhasil memulihkan 22 Master Layanan resmi Radiance!');
        await loadServices();
      } catch (err: any) {
        error('Gagal reset layanan: ' + err.message);
      }
    }
  };

  const handleExportExcel = async () => {
    try {
      await RadianceDataService.exportServicesToExcel();
      success('File Excel Master Layanan berhasil diunduh!');
    } catch (err: any) {
      error('Gagal mengekspor ke Excel: ' + err.message);
    }
  };

  const handleExportPdf = async () => {
    try {
      await RadianceDataService.exportPricelistToPdf();
      success('Official Pricelist PDF berhasil digenerate & diunduh!');
    } catch (err: any) {
      error('Gagal mengekspor PDF: ' + err.message);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await RadianceDataService.parseExcelForImport(file);
      setImportResult(result);
      setIsImportModalOpen(true);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err: any) {
      error('Gagal membaca file Excel: ' + (err.message || 'Format tidak didukung'));
    }
  };

  const handleCommitImport = async () => {
    if (!importResult || importResult.validRows === 0) return;
    try {
      setIsImporting(true);
      const savedCount = await RadianceDataService.commitImportServices(importResult.items);
      success(`Berhasil mengimpor ${savedCount} paket layanan ke dalam database!`);
      setIsImportModalOpen(false);
      setImportResult(null);
      await loadServices();
    } catch (err: any) {
      error('Gagal mengimpor layanan: ' + err.message);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Hidden file input for Excel import */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".xlsx, .xls, .csv"
        className="hidden"
      />

      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider">
            <Wrench className="w-4 h-4" />
            Master Layanan & Pricelist
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
            Katalog Paket Layanan & Detailing
          </h1>
          <p className="text-xs sm:text-sm text-stone-400 mt-1 max-w-3xl">
            Kelola seluruh 22 paket resmi Radiance: tarif harga, alokasi bonus helper, durasi kerja, masa ketahanan, garansi, serta fasilitas layanan.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleOpenFormModal()}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-extrabold rounded-2xl text-xs shadow-lg shadow-orange-500/25 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            Tambah Layanan
          </button>

          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-[#181818] hover:bg-stone-800 text-emerald-400 border border-stone-800 rounded-2xl text-xs font-bold transition-all"
            title="Download Master Layanan format Excel (.xlsx)"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Excel
          </button>

          <button
            onClick={handleExportPdf}
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-[#181818] hover:bg-stone-800 text-rose-400 border border-stone-800 rounded-2xl text-xs font-bold transition-all"
            title="Download Pricelist resmi format PDF"
          >
            <FileText className="w-4 h-4" />
            Pricelist PDF
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-[#181818] hover:bg-stone-800 text-blue-400 border border-stone-800 rounded-2xl text-xs font-bold transition-all"
            title="Import daftar layanan dari file Excel"
          >
            <Upload className="w-4 h-4" />
            Import Excel
          </button>

          <button
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3 py-2.5 bg-stone-900 hover:bg-stone-800 text-stone-400 hover:text-stone-200 border border-stone-800 rounded-2xl text-xs font-semibold transition-all"
            title="Pulihkan ke 22 Master Layanan Default Radiance"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset 22 Default
          </button>
        </div>
      </div>

      {/* Metric Highlights */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#181818] border border-stone-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-stone-400 text-xs font-semibold">
            <span>Total Paket Layanan</span>
            <Layers className="w-4 h-4 text-orange-400" />
          </div>
          <p className="text-2xl font-black text-white mt-1">{services.length}</p>
          <span className="text-[10px] text-stone-500 mt-0.5 block">Tersimpan di IndexedDB</span>
        </div>

        <div className="bg-[#181818] border border-stone-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-stone-400 text-xs font-semibold">
            <span>Layanan Aktif</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400 mt-1">{activeCount}</p>
          <span className="text-[10px] text-stone-500 mt-0.5 block">Tampil di Kasir & Order</span>
        </div>

        <div className="bg-[#181818] border border-stone-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-stone-400 text-xs font-semibold">
            <span>Layanan Nonaktif</span>
            <AlertCircle className="w-4 h-4 text-stone-500" />
          </div>
          <p className="text-2xl font-black text-stone-400 mt-1">{inactiveCount}</p>
          <span className="text-[10px] text-stone-500 mt-0.5 block">Diarsipkan dari kasir</span>
        </div>

        <div className="bg-[#181818] border border-stone-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-stone-400 text-xs font-semibold">
            <span>Total Kategori</span>
            <Sparkles className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-black text-purple-400 mt-1">{SERVICE_CATEGORIES.length}</p>
          <span className="text-[10px] text-stone-500 mt-0.5 block">Cuci, Salon, Poles, Rust, Coating</span>
        </div>
      </div>

      {/* Category Tabs & Search Bar */}
      <div className="space-y-3">
        {/* Category horizontal scroll */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              selectedCategory === 'all'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'bg-[#181818] text-stone-400 hover:text-white border border-stone-800'
            }`}
          >
            <span>Semua Kategori</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/40 text-stone-300 font-mono">
              {services.length}
            </span>
          </button>

          {SERVICE_CATEGORIES.map((cat) => {
            const isSelected = (selectedCategory || '').toUpperCase() === (cat || '').toUpperCase();
            const count = categoryCounts[cat] || 0;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                    : 'bg-[#181818] text-stone-400 hover:text-white border border-stone-800'
                }`}
              >
                <span>{cat}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/40 text-stone-300 font-mono">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Status Filter */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500" />
            <input
              type="text"
              placeholder="Cari nama layanan, fasilitas, atau kata kunci..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[#181818] border border-stone-800 rounded-2xl text-xs text-white placeholder-stone-500 focus:border-orange-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status filter dropdown */}
          <div className="flex items-center gap-1.5 bg-[#181818] border border-stone-800 p-1 rounded-2xl w-full sm:w-auto">
            <button
              onClick={() => setSelectedStatus('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedStatus === 'all' ? 'bg-stone-800 text-white' : 'text-stone-400 hover:text-white'
              }`}
            >
              Semua
            </button>
            <button
              onClick={() => setSelectedStatus('active')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedStatus === 'active' ? 'bg-emerald-500/20 text-emerald-400 font-extrabold' : 'text-stone-400 hover:text-white'
              }`}
            >
              Aktif
            </button>
            <button
              onClick={() => setSelectedStatus('inactive')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedStatus === 'inactive' ? 'bg-rose-500/20 text-rose-400 font-extrabold' : 'text-stone-400 hover:text-white'
              }`}
            >
              Nonaktif
            </button>
          </div>
        </div>
      </div>

      {/* Services Grid */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-orange-500 animate-spin mx-auto" />
          <p className="text-sm text-stone-400">Memuat katalog master layanan...</p>
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-12 text-center space-y-4">
          <Wrench className="w-12 h-12 text-stone-600 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white">Tidak ada layanan yang sesuai</h3>
            <p className="text-xs text-stone-400 max-w-sm mx-auto">
              Coba sesuaikan kata kunci pencarian atau kategori filter di atas.
            </p>
          </div>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
              setSelectedStatus('all');
            }}
            className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-white rounded-xl text-xs font-bold"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredServices.map((s) => {
            const catStyle = CATEGORY_COLORS[s.category] || {
              bg: 'bg-stone-800',
              text: 'text-stone-300',
              border: 'border-stone-700',
            };

            return (
              <div
                key={s.id}
                className={`bg-[#181818] border rounded-3xl p-5 space-y-4 shadow-xl transition-all flex flex-col justify-between relative group ${
                  s.status === 'active'
                    ? 'border-stone-800 hover:border-orange-500/50'
                    : 'border-rose-900/30 opacity-75 bg-[#141414]'
                }`}
              >
                {/* Header & Badges */}
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${catStyle.bg} ${catStyle.text} ${catStyle.border}`}
                    >
                      {s.category}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                          s.status === 'active'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        {s.status === 'active' ? 'AKTIF' : 'NONAKTIF'}
                      </span>

                      <button
                        onClick={() => setDetailService(s)}
                        className="p-1.5 rounded-lg bg-stone-900 border border-stone-800 text-stone-400 hover:text-white"
                        title="Lihat Detail Fasilitas"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Service Name */}
                  <div>
                    <h3 className="font-black text-white text-base leading-snug group-hover:text-orange-400 transition-colors">
                      {s.name}
                    </h3>
                    {s.category_note && (
                      <span className="text-[11px] text-orange-400 font-semibold mt-0.5 block">
                        ⚡ {s.category_note}
                      </span>
                    )}
                  </div>

                  {/* Price */}
                  <div className="flex items-baseline gap-2 pt-1">
                    <span className="text-2xl font-black text-orange-400 tracking-tight font-mono">
                      {formatRupiah(s.price)}
                    </span>
                    {s.pickup_delivery_included && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                        <Truck className="w-3 h-3" />
                        Free Antar Jemput
                      </span>
                    )}
                  </div>

                  {/* Description */}
                  <p className="text-xs text-stone-400 leading-relaxed line-clamp-2">
                    {s.description || 'Layanan perawatan standar profesional Radiance.'}
                  </p>

                  {/* Benefits pills if any */}
                  {s.benefits && s.benefits.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">
                        Fasilitas Termasuk ({s.benefits.length}):
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {s.benefits.slice(0, 3).map((b, i) => (
                          <span
                            key={i}
                            className="text-[10px] px-2 py-0.5 rounded-lg bg-stone-900/90 border border-stone-800 text-stone-300"
                          >
                            ✓ {b}
                          </span>
                        ))}
                        {s.benefits.length > 3 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-lg bg-stone-800 text-stone-400 font-semibold">
                            +{s.benefits.length - 3} lainnya
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Key highlights (Duration, Durability, Warranty) */}
                  <div className="flex flex-wrap gap-2 text-[10px] text-stone-400 pt-1">
                    {s.duration_days ? (
                      <span className="flex items-center gap-1 bg-stone-900/80 px-2 py-1 rounded-lg border border-stone-800">
                        <Calendar className="w-3 h-3 text-orange-400" />
                        {s.duration_days}
                      </span>
                    ) : s.duration_minutes ? (
                      <span className="flex items-center gap-1 bg-stone-900/80 px-2 py-1 rounded-lg border border-stone-800">
                        <Clock className="w-3 h-3 text-blue-400" />
                        ~{s.duration_minutes} Menit
                      </span>
                    ) : null}

                    {s.durability && (
                      <span className="flex items-center gap-1 bg-stone-900/80 px-2 py-1 rounded-lg border border-stone-800">
                        <Zap className="w-3 h-3 text-amber-400" />
                        Tahan: {s.durability}
                      </span>
                    )}

                    {s.insurance && (
                      <span className="flex items-center gap-1 bg-stone-900/80 px-2 py-1 rounded-lg border border-stone-800">
                        <Shield className="w-3 h-3 text-purple-400" />
                        Garansi: {s.insurance}
                      </span>
                    )}
                  </div>
                </div>

                {/* Bottom Stats & Actions */}
                <div className="space-y-3 pt-3 border-t border-stone-800/80">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-[#121212] p-2 rounded-xl border border-stone-800 text-center">
                      <span className="text-[10px] text-stone-500 block font-semibold">Bonus Helper</span>
                      <span className="font-black text-purple-400 mt-0.5 block font-mono">
                        +{formatRupiah(s.bonus_helper || s.helper_bonus || 0)}
                      </span>
                    </div>
                    <div className="bg-[#121212] p-2 rounded-xl border border-stone-800 text-center">
                      <span className="text-[10px] text-stone-500 block font-semibold">Poin Pelanggan</span>
                      <span className="font-black text-amber-400 mt-0.5 block font-mono">
                        +{s.points || 10} Poin
                      </span>
                    </div>
                  </div>

                  {/* Actions bar */}
                  <div className="flex items-center justify-between gap-1.5 pt-1">
                    <button
                      onClick={() => handleToggleStatus(s)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        s.status === 'active'
                          ? 'bg-stone-900 hover:bg-stone-800 text-stone-300 border border-stone-800'
                          : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30'
                      }`}
                    >
                      {s.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenFormModal(s)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/30 text-xs font-bold transition-all"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        Edit
                      </button>

                      <button
                        onClick={() => setDeleteTarget(s)}
                        className="p-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-all"
                        title="Hapus / Arsipkan Layanan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL: ADD / EDIT SERVICE */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto">
          <div className="bg-[#181818] border border-stone-800 rounded-3xl w-full max-w-2xl shadow-2xl p-6 space-y-4 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800 sticky top-0 bg-[#181818] z-10">
              <div>
                <h3 className="font-bold text-white text-lg">
                  {editingService ? 'Edit Paket Layanan' : 'Tambah Paket Layanan Baru'}
                </h3>
                <p className="text-xs text-stone-400">
                  {editingService
                    ? 'Perbarui informasi paket, harga, komisi helper, dan benefit.'
                    : 'Tambahkan paket layanan baru ke dalam master data aplikasi.'}
                </p>
              </div>
              <button
                onClick={() => setIsFormModalOpen(false)}
                className="p-2 text-stone-400 hover:text-white rounded-xl bg-stone-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveService} className="space-y-4 text-xs">
              {/* Category & Category Note */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Kategori Layanan *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                    required
                    className="w-full px-3 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs font-semibold focus:border-orange-500"
                  >
                    {SERVICE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">
                    Catatan Kategori (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Pengerjaan 3-4 Hari, Pengerjaan 1 Hari"
                    value={categoryNote}
                    onChange={(e) => setCategoryNote(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Name */}
              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Nama Layanan *</label>
                <input
                  type="text"
                  placeholder="Contoh: PAKET 3 - COMPLETE INTERIOR TREATMENT"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm font-bold focus:border-orange-500"
                />
              </div>

              {/* Price & Bonus Helper */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Tarif Harga (Rp) *</label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value) || 0)}
                    required
                    className="w-full px-3 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm font-black text-orange-400 focus:border-orange-500 font-mono"
                  />
                  <span className="text-[10px] text-stone-500 mt-1 block">Preview: {formatRupiah(price)}</span>
                </div>

                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Bonus / Komisi Helper (Rp) *</label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={bonusHelper}
                    onChange={(e) => setBonusHelper(Number(e.target.value) || 0)}
                    required
                    className="w-full px-3 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm font-black text-purple-400 focus:border-orange-500 font-mono"
                  />
                  <span className="text-[10px] text-stone-500 mt-1 block">
                    Alokasi per order: {formatRupiah(bonusHelper)}
                  </span>
                </div>
              </div>

              {/* Duration (Minutes or Days) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Estimasi Durasi (Menit)</label>
                  <input
                    type="number"
                    min="5"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value) || 45)}
                    className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Estimasi Durasi Hari (Jika Detailing)</label>
                  <input
                    type="text"
                    placeholder="Contoh: 3-4 Hari, 1 Hari"
                    value={durationDays}
                    onChange={(e) => setDurationDays(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Poin Pelanggan</label>
                  <input
                    type="number"
                    min="0"
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value) || 10)}
                    className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500 font-mono"
                  />
                </div>
              </div>

              {/* Durability, Warranty/Insurance & Pickup Delivery */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Ketahanan / Durability</label>
                  <input
                    type="text"
                    placeholder="Contoh: 6 Bulan, 1 Tahun, 3 Tahun, 5 Tahun"
                    value={durability}
                    onChange={(e) => setDurability(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Garansi / Asuransi</label>
                  <input
                    type="text"
                    placeholder="Contoh: Garansi 3 Tahun (Maintenance 6 Bulan Sekali)"
                    value={insurance}
                    onChange={(e) => setInsurance(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Pickup and Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex items-center gap-2 p-3 rounded-xl bg-[#0D0D0D] border border-stone-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pickupDeliveryIncluded}
                    onChange={(e) => setPickupDeliveryIncluded(e.target.checked)}
                    className="rounded text-orange-500 focus:ring-orange-500"
                  />
                  <div>
                    <span className="font-bold text-white block">Gratis Antar Jemput</span>
                    <span className="text-[10px] text-stone-400">Termasuk fasilitas pickup & delivery gratis</span>
                  </div>
                </label>

                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Status Publikasi Layanan</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
                    className="w-full px-3 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs font-semibold focus:border-orange-500"
                  >
                    <option value="active">🟢 AKTIF (Bisa dipesan kasir)</option>
                    <option value="inactive">🔴 NONAKTIF (Disembunyikan)</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Deskripsi Lengkap</label>
                <textarea
                  rows={2}
                  placeholder="Detail lengkap proses dan fasilitas pengerjaan..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500 leading-relaxed"
                />
              </div>

              {/* Benefits / Facilities List */}
              <div className="space-y-2 pt-1 border-t border-stone-800">
                <label className="block font-bold uppercase text-stone-400">
                  Daftar Fasilitas / Benefit Termasuk
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Tambah poin benefit (contoh: Free Sanding Full Body)..."
                    value={newBenefitInput}
                    onChange={(e) => setNewBenefitInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddBenefit();
                      }
                    }}
                    className="flex-1 px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddBenefit}
                    className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-white rounded-xl font-bold text-xs"
                  >
                    + Tambah
                  </button>
                </div>

                {benefits.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1 max-h-32 overflow-y-auto p-2 bg-[#0D0D0D] rounded-xl border border-stone-800/80">
                    {benefits.map((b, i) => (
                      <span
                        key={i}
                        className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-stone-900 border border-stone-800 text-stone-200"
                      >
                        <span>✓ {b}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveBenefit(i)}
                          className="text-stone-500 hover:text-rose-400"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="pt-3 flex gap-2 border-t border-stone-800 sticky bottom-0 bg-[#181818]">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="flex-1 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-xl font-bold text-xs transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white rounded-xl font-black text-xs shadow-lg shadow-orange-500/25 transition-all"
                >
                  {editingService ? 'Simpan Perubahan' : 'Simpan Layanan Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DETAIL / PREVIEW SERVICE */}
      {detailService && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#181818] border border-stone-800 rounded-3xl w-full max-w-lg shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/30">
                {detailService.category}
              </span>
              <button
                onClick={() => setDetailService(null)}
                className="p-1.5 text-stone-400 hover:text-white rounded-xl bg-stone-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <h2 className="text-xl font-black text-white">{detailService.name}</h2>
              {detailService.category_note && (
                <p className="text-xs font-bold text-orange-400">⚡ {detailService.category_note}</p>
              )}

              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-orange-400 font-mono">
                  {formatRupiah(detailService.price)}
                </span>
                {detailService.pickup_delivery_included && (
                  <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    GRATIS Antar Jemput
                  </span>
                )}
              </div>

              {detailService.description && (
                <div className="bg-[#121212] p-3 rounded-2xl border border-stone-800 text-xs text-stone-300 whitespace-pre-line leading-relaxed">
                  {detailService.description}
                </div>
              )}

              {/* Benefits list */}
              {detailService.benefits && detailService.benefits.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block">
                    Fasilitas & Pengerjaan Termasuk:
                  </span>
                  <div className="space-y-1 bg-[#121212] p-3 rounded-2xl border border-stone-800">
                    {detailService.benefits.map((b, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-stone-200">
                        <Check className="w-3.5 h-3.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Specs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                <div className="bg-[#121212] p-2.5 rounded-xl border border-stone-800">
                  <span className="text-[10px] text-stone-500 block">Durasi</span>
                  <span className="font-bold text-white mt-0.5 block">
                    {detailService.duration_days || `~${detailService.duration_minutes || 45} Menit`}
                  </span>
                </div>
                <div className="bg-[#121212] p-2.5 rounded-xl border border-stone-800">
                  <span className="text-[10px] text-stone-500 block">Ketahanan</span>
                  <span className="font-bold text-amber-400 mt-0.5 block">
                    {detailService.durability || '-'}
                  </span>
                </div>
                <div className="bg-[#121212] p-2.5 rounded-xl border border-stone-800">
                  <span className="text-[10px] text-stone-500 block">Garansi</span>
                  <span className="font-bold text-purple-400 mt-0.5 block">
                    {detailService.insurance || '-'}
                  </span>
                </div>
                <div className="bg-[#121212] p-2.5 rounded-xl border border-stone-800">
                  <span className="text-[10px] text-stone-500 block">Bonus Helper</span>
                  <span className="font-bold text-emerald-400 mt-0.5 block font-mono">
                    +{formatRupiah(detailService.bonus_helper || detailService.helper_bonus || 0)}
                  </span>
                </div>
                <div className="bg-[#121212] p-2.5 rounded-xl border border-stone-800">
                  <span className="text-[10px] text-stone-500 block">Poin Loyalitas</span>
                  <span className="font-bold text-blue-400 mt-0.5 block font-mono">
                    +{detailService.points || 10} Poin
                  </span>
                </div>
                <div className="bg-[#121212] p-2.5 rounded-xl border border-stone-800">
                  <span className="text-[10px] text-stone-500 block">Status</span>
                  <span
                    className={`font-bold mt-0.5 block ${
                      detailService.status === 'active' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {detailService.status === 'active' ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                onClick={() => {
                  const s = detailService;
                  setDetailService(null);
                  handleOpenFormModal(s);
                }}
                className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold text-xs shadow-lg shadow-orange-500/25"
              >
                Edit Layanan Ini
              </button>
              <button
                onClick={() => setDetailService(null)}
                className="px-5 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-xl font-bold text-xs"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DELETE / ARCHIVE CONFIRMATION */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#181818] border border-stone-800 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="font-black text-white text-lg">Hapus / Nonaktifkan Layanan?</h3>
              <p className="text-xs text-stone-400">
                Anda akan menghapus <span className="text-white font-bold">"{deleteTarget.name}"</span>.
              </p>
            </div>

            <div className="bg-[#121212] p-3 rounded-2xl border border-stone-800 text-xs text-stone-400 space-y-1">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                <Info className="w-4 h-4" />
                <span>Perlindungan Integritas Audit:</span>
              </div>
              <p>
                Jika layanan ini pernah dipakai pada order transaksi sebelumnya, sistem akan secara otomatis melakukan <strong>Soft Delete (Nonaktifkan)</strong> agar nota dan riwayat pelanggan tetap utuh.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-xl font-bold text-xs"
              >
                Batal
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black text-xs shadow-lg shadow-rose-600/30"
              >
                Ya, Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: IMPORT EXCEL PREVIEW */}
      {isImportModalOpen && importResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto">
          <div className="bg-[#181818] border border-stone-800 rounded-3xl w-full max-w-3xl shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto my-8">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <div>
                <h3 className="font-bold text-white text-lg flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
                  Preview Import Layanan dari Excel
                </h3>
                <p className="text-xs text-stone-400">
                  Tinjau data layanan sebelum disimpan secara permanen ke IndexedDB.
                </p>
              </div>
              <button
                onClick={() => {
                  setIsImportModalOpen(false);
                  setImportResult(null);
                }}
                className="p-1.5 text-stone-400 hover:text-white rounded-xl bg-stone-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Stats Summary */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-[#121212] p-3 rounded-2xl border border-stone-800 text-center">
                <span className="text-[10px] text-stone-500 block">Total Baris File</span>
                <span className="text-xl font-black text-white">{importResult.totalRows}</span>
              </div>
              <div className="bg-[#121212] p-3 rounded-2xl border border-stone-800 text-center">
                <span className="text-[10px] text-stone-500 block">Baris Valid</span>
                <span className="text-xl font-black text-emerald-400">{importResult.validRows}</span>
              </div>
              <div className="bg-[#121212] p-3 rounded-2xl border border-stone-800 text-center">
                <span className="text-[10px] text-stone-500 block">Baris Bermasalah</span>
                <span className="text-xl font-black text-rose-400">{importResult.invalidRows}</span>
              </div>
            </div>

            {/* Table Preview */}
            <div className="border border-stone-800 rounded-2xl overflow-hidden max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-900/90 text-stone-400 text-[10px] uppercase font-bold sticky top-0">
                  <tr>
                    <th className="p-3">Status</th>
                    <th className="p-3">Kategori</th>
                    <th className="p-3">Nama Layanan</th>
                    <th className="p-3 text-right">Harga</th>
                    <th className="p-3 text-right">Bonus Helper</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-800 text-stone-300">
                  {importResult.items.map((item, idx) => (
                    <tr key={idx} className={item.isValid ? 'hover:bg-stone-900/50' : 'bg-rose-950/20'}>
                      <td className="p-3">
                        {item.isValid ? (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                            Valid
                          </span>
                        ) : (
                          <span
                            className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 font-bold"
                            title={item.errors.join(', ')}
                          >
                            Error
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-semibold text-stone-400">{item.category}</td>
                      <td className="p-3 font-bold text-white">
                        {item.name}
                        {item.errors.length > 0 && (
                          <span className="text-[10px] text-rose-400 block font-normal mt-0.5">
                            ⚠ {item.errors.join(', ')}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-orange-400">
                        {formatRupiah(item.price)}
                      </td>
                      <td className="p-3 text-right font-mono text-purple-400">
                        +{formatRupiah(item.bonus_helper)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2 border-t border-stone-800">
              <button
                type="button"
                onClick={() => {
                  setIsImportModalOpen(false);
                  setImportResult(null);
                }}
                className="flex-1 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-xl font-bold text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isImporting || importResult.validRows === 0}
                onClick={handleCommitImport}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-black text-xs shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2"
              >
                {isImporting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Menyimpan ke IndexedDB...
                  </>
                ) : (
                  `Konfirmasi & Simpan (${importResult.validRows} Layanan)`
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
