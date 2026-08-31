import React, { useState, useEffect } from 'react';
import {
  Car,
  User,
  Phone,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Plus,
  Shield,
  CreditCard,
  Percent,
  Coins,
  ArrowRight,
  Printer,
  FileCheck,
  Award,
  Search,
  Check,
  X,
  Trash2,
  Clock,
  Truck,
  Layers,
} from 'lucide-react';
import { Customer, Profile, Service, Order, OrderItem, SERVICE_CATEGORIES, BUSINESS_INFO } from '../../types';
import { RadianceDataService } from '../../services/dataService';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { formatRupiah } from '../../utils/format';
import { InvoiceModal } from '../../components/common/InvoiceModal';

interface NewOrderPageProps {
  onOrderCreated?: (order: Order) => void;
  onNavigate: (path: string) => void;
}

export const NewOrderPage: React.FC<NewOrderPageProps> = ({ onOrderCreated, onNavigate }) => {
  const { user } = useAuth();
  const { success, error, warning } = useToast();

  // Data lists from DB
  const [services, setServices] = useState<Service[]>([]);
  const [helpers, setHelpers] = useState<Profile[]>([]);
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Form State
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [isExistingCustomer, setIsExistingCustomer] = useState(false);
  const [existingCustomerData, setExistingCustomerData] = useState<Customer | null>(null);

  // Vehicle State
  const [plateNumber, setPlateNumber] = useState('');
  const [vehicleBrand, setVehicleBrand] = useState('Toyota');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleType, setVehicleType] = useState('MPV');
  const [vehicleColor, setVehicleColor] = useState('Hitam');
  const [notes, setNotes] = useState('');

  // Multi-Service Selection State
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [serviceSearch, setServiceSearch] = useState('');
  const [selectedServices, setSelectedServices] = useState<Service[]>([]);
  const [selectedHelperId, setSelectedHelperId] = useState<string>('');

  // Payment Math State
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer' | 'qris' | 'debit' | 'ewallet'>('cash');

  // Creation State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

  // Fetch dynamic database services & helpers
  useEffect(() => {
    const fetchData = async () => {
      setIsLoadingData(true);
      try {
        const [servList, helpList, ordList] = await Promise.all([
          RadianceDataService.getServices(),
          RadianceDataService.getHelpers(),
          RadianceDataService.getOrders(),
        ]);
        const activeServ = servList.filter((s) => s.status === 'active');
        setServices(activeServ);
        if (activeServ.length > 0 && selectedServices.length === 0) {
          setSelectedServices([activeServ[0]]);
        }
        setHelpers(helpList);
        if (helpList.length > 0 && !selectedHelperId) {
          setSelectedHelperId(helpList[0].id);
        }
        setActiveOrders(ordList);
      } catch (err) {
        console.error('Failed to load services/helpers', err);
      } finally {
        setIsLoadingData(false);
      }
    };
    fetchData();
  }, []);

  // WhatsApp Debounced Auto-Lookup
  useEffect(() => {
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (cleanPhone.length >= 8) {
      const timer = setTimeout(async () => {
        const found = await RadianceDataService.findCustomerByPhone(cleanPhone);
        if (found) {
          setIsExistingCustomer(true);
          setExistingCustomerData(found);
          setCustomerName(found.name);
          setCustomerAddress(found.address || '');

          // If customer has vehicles, autofill the first one
          if (found.vehicles && found.vehicles.length > 0) {
            const v = found.vehicles[0];
            setPlateNumber(v.plate_number);
            setVehicleBrand(v.brand);
            setVehicleModel(v.model);
            setVehicleType(v.vehicle_type);
            setVehicleColor(v.color || '');
          }
        } else {
          setIsExistingCustomer(false);
          setExistingCustomerData(null);
        }
      }, 400);
      return () => clearTimeout(timer);
    } else {
      setIsExistingCustomer(false);
      setExistingCustomerData(null);
    }
  }, [customerPhone]);

  // Service toggle handler
  const handleToggleService = (service: Service) => {
    const exists = selectedServices.some((s) => s.id === service.id);
    if (exists) {
      if (selectedServices.length === 1) {
        warning('Minimal 1 paket layanan harus dipilih.');
        return;
      }
      setSelectedServices(selectedServices.filter((s) => s.id !== service.id));
    } else {
      setSelectedServices([...selectedServices, service]);
    }
  };

  const handleRemoveSelectedService = (id: string) => {
    if (selectedServices.length === 1) {
      warning('Minimal 1 paket layanan harus dipilih.');
      return;
    }
    setSelectedServices(selectedServices.filter((s) => s.id !== id));
  };

  // Pricing calculations
  const subtotal = selectedServices.reduce((acc, s) => acc + s.price, 0);
  const totalBonusHelper = selectedServices.reduce(
    (acc, s) => acc + (s.bonus_helper || s.helper_bonus || 0),
    0
  );
  const totalPoints = selectedServices.reduce((acc, s) => acc + (s.points || 0), 0);
  const total = Math.max(0, subtotal - discountAmount);
  const remainingAmount = Math.max(0, total - paidAmount);

  // Set default paid amount when total changes
  useEffect(() => {
    setPaidAmount(total);
  }, [total]);

  // Filtered services for picker
  const filteredCatalog = services.filter((s) => {
    if (selectedCategory !== 'all' && (s.category || '').toUpperCase() !== (selectedCategory || '').toUpperCase()) {
      return false;
    }
    if (serviceSearch.trim()) {
      const q = serviceSearch.toLowerCase().trim();
      return (
        s.name.toLowerCase().includes(q) ||
        s.description?.toLowerCase().includes(q) ||
        (s.category || '').toLowerCase().includes(q) ||
        s.benefits?.some((b) => b.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerPhone || customerPhone.length < 8) {
      error('Harap masukkan nomor WhatsApp customer yang valid');
      return;
    }
    if (!customerName.trim()) {
      error('Harap masukkan nama customer');
      return;
    }
    if (!plateNumber.trim()) {
      error('Harap masukkan plat nomor kendaraan');
      return;
    }
    if (selectedServices.length === 0) {
      error('Harap pilih minimal satu layanan cuci/detailing');
      return;
    }

    setIsSubmitting(true);
    try {
      // Build order items snapshots
      const orderItems: OrderItem[] = selectedServices.map((s, idx) => ({
        id: `item-${Date.now()}-${idx}`,
        service_id: s.id,
        service_name: s.name,
        service_category: s.category,
        service_price: s.price,
        service_description: s.description,
        quantity: 1,
        subtotal: s.price,
        helper_bonus: s.bonus_helper || s.helper_bonus || 0,
        benefits: s.benefits,
      }));

      const order = await RadianceDataService.createOrderAtomic({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        plateNumber: plateNumber.toUpperCase().trim(),
        brand: vehicleBrand,
        model: vehicleModel.trim() || 'Mobil',
        vehicleType,
        color: vehicleColor.trim(),
        serviceId: selectedServices[0].id,
        items: orderItems,
        helperId: selectedHelperId || undefined,
        cashierId: user?.id,
        subtotal,
        discount: discountAmount,
        total,
        paidAmount,
        paymentMethod,
        notes: notes.trim(),
      });

      setCreatedOrder(order);
      setIsInvoiceOpen(true);
      success(`Order ${order.invoice_number} berhasil dibuat!`);
      if (onOrderCreated) onOrderCreated(order);
    } catch (err: any) {
      error('Gagal membuat order: ' + (err.message || 'Error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2.5">
            <span className="p-2 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-400">
              <Car className="w-6 h-6" />
            </span>
            ORDER BARU (KASIR)
          </h1>
          <p className="text-xs sm:text-sm text-stone-400 mt-1">
            Input data pelanggan, kendaraan, serta pilih paket layanan dari Master Pricelist Radiance.
          </p>
        </div>
        <button
          onClick={() => onNavigate('/kasir')}
          className="self-start sm:self-auto px-4 py-2 bg-stone-900 hover:bg-stone-800 text-stone-300 text-xs font-bold rounded-xl border border-stone-800 transition-colors"
        >
          ← Antrean Kasir
        </button>
      </div>

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Form Sections */}
        <div className="lg:col-span-2 space-y-6">
          {/* SECTION 1: Customer Data */}
          <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2">
                <User className="w-4 h-4" />
                1. Data Pelanggan
              </h2>
              {isExistingCustomer && existingCustomerData && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Pelanggan Terdaftar
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Nomor WhatsApp *
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-3 w-4 h-4 text-stone-400" />
                  <input
                    type="text"
                    placeholder="082171188865"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm focus:outline-none focus:border-orange-500 font-mono"
                  />
                </div>
                <p className="text-[10px] text-stone-500 mt-1">Ketik nomor untuk auto-lookup profil & riwayat</p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  placeholder="Nama Pelanggan"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm focus:outline-none focus:border-orange-500 font-semibold"
                />
              </div>
            </div>

            {/* Existing Customer Summary Badge */}
            {isExistingCustomer && existingCustomerData && (
              <div className="bg-[#121212] border border-stone-800/90 rounded-2xl p-3 text-xs flex items-center justify-between text-stone-300">
                <div>
                  <p className="font-bold text-white">{existingCustomerData.name}</p>
                  <p className="text-[11px] text-stone-400">Total Kunjungan: {existingCustomerData.total_visits || 0}x</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-orange-400 block">Poin Loyalitas</span>
                  <span className="text-base font-black text-amber-400 font-mono">{existingCustomerData.points || 0} Poin</span>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 2: Vehicle Data */}
          <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2">
              <Car className="w-4 h-4" />
              2. Data Kendaraan
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Plat Nomor Polisi *
                </label>
                <input
                  type="text"
                  placeholder="BG 1234 XY"
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                  required
                  className="w-full px-4 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm focus:outline-none focus:border-orange-500 font-bold uppercase tracking-wider font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Brand / Merek Mobil
                </label>
                <select
                  value={vehicleBrand}
                  onChange={(e) => setVehicleBrand(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm focus:outline-none focus:border-orange-500"
                >
                  {['Toyota', 'Honda', 'Mitsubishi', 'Hyundai', 'Suzuki', 'Daihatsu', 'BMW', 'Mercedes-Benz', 'Wuling', 'Nissan', 'Mazda', 'Lainnya'].map((b) => (
                    <option key={b} value={b} className="bg-[#181818]">{b}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Model / Seri Mobil
                </label>
                <input
                  type="text"
                  placeholder="Innova, Fortuner, HR-V, Ioniq 5"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Jenis & Warna
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500"
                  >
                    {['MPV', 'SUV', 'Sedan', 'Hatchback', 'EV / Listrik', 'Double Cabin', 'Motor'].map((t) => (
                      <option key={t} value={t} className="bg-[#181818]">{t}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Hitam, Putih"
                    value={vehicleColor}
                    onChange={(e) => setVehicleColor(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                Catatan Khusus Kendaraan (Opsional)
              </label>
              <input
                type="text"
                placeholder="Contoh: Ada baret di bemper depan, minta vacuum bagasi teliti"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-4 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          {/* SECTION 3: Service Selection (Master Layanan Catalog) */}
          <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  3. Pilih Paket Layanan ({selectedServices.length} Dipilih)
                </h2>
                <p className="text-[11px] text-stone-400">
                  Pilih satu atau lebih paket dari 22 Master Layanan Radiance.
                </p>
              </div>

              {/* Search input in service catalog */}
              <div className="relative w-full sm:w-60">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
                <input
                  type="text"
                  placeholder="Cari paket..."
                  value={serviceSearch}
                  onChange={(e) => setServiceSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-xs text-white placeholder-stone-500 focus:border-orange-500"
                />
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                  selectedCategory === 'all'
                    ? 'bg-orange-500 text-white'
                    : 'bg-[#121212] text-stone-400 hover:text-white border border-stone-800'
                }`}
              >
                Semua ({services.length})
              </button>
              {SERVICE_CATEGORIES.map((cat) => {
                const count = services.filter((s) => (s.category || '').toUpperCase() === (cat || '').toUpperCase()).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                      (selectedCategory || '').toUpperCase() === (cat || '').toUpperCase()
                        ? 'bg-orange-500 text-white'
                        : 'bg-[#121212] text-stone-400 hover:text-white border border-stone-800'
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>

            {/* Selected Items Summary Badge */}
            {selectedServices.length > 0 && (
              <div className="bg-[#121212] p-3 rounded-2xl border border-orange-500/30 space-y-2">
                <span className="text-[10px] uppercase font-bold text-orange-400 block tracking-wider">
                  Paket Terpilih untuk Order Ini:
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedServices.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-xl bg-orange-500/15 border border-orange-500/40 text-white font-bold"
                    >
                      <span>{s.name}</span>
                      <span className="text-orange-400 font-mono">({formatRupiah(s.price)})</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSelectedService(s.id)}
                        className="text-stone-400 hover:text-rose-400 ml-1"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Services Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
              {filteredCatalog.map((service) => {
                const isSelected = selectedServices.some((s) => s.id === service.id);
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => handleToggleService(service)}
                    className={`p-3.5 rounded-2xl border text-left transition-all relative flex flex-col justify-between ${
                      isSelected
                        ? 'bg-gradient-to-b from-orange-500/20 to-orange-950/40 border-orange-500 text-white shadow-lg shadow-orange-500/10'
                        : 'bg-[#121212] border-stone-800 text-stone-300 hover:border-stone-700 hover:bg-[#161616]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-stone-900 border border-stone-800 text-stone-400">
                          {service.category}
                        </span>
                        <div
                          className={`w-5 h-5 rounded-lg flex items-center justify-center text-xs font-bold transition-all ${
                            isSelected ? 'bg-orange-500 text-white' : 'border border-stone-700 text-transparent'
                          }`}
                        >
                          ✓
                        </div>
                      </div>

                      <h3 className="font-extrabold text-sm text-white mt-2 leading-snug">{service.name}</h3>

                      {service.category_note && (
                        <span className="text-[10px] text-orange-400 font-semibold block mt-0.5">
                          ⚡ {service.category_note}
                        </span>
                      )}

                      <p className="text-[11px] text-stone-400 mt-1 line-clamp-2 leading-relaxed">
                        {service.description}
                      </p>
                    </div>

                    <div className="pt-2 mt-2 border-t border-stone-800/80 flex items-center justify-between">
                      <span className="text-base font-black text-orange-400 font-mono">
                        {formatRupiah(service.price)}
                      </span>
                      <span className="text-[10px] text-purple-400 font-semibold">
                        Helper: +{formatRupiah(service.bonus_helper || service.helper_bonus || 0)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SECTION 4: Helper Assignment */}
          <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2">
              <Award className="w-4 h-4" />
              4. Tugaskan Helper / Tim Cuci
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {helpers.map((helper) => {
                const isSelected = selectedHelperId === helper.id;
                const activeCount = activeOrders.filter(
                  (o) => o.helper_id === helper.id && o.status !== 'selesai' && o.status !== 'diambil_customer'
                ).length;

                return (
                  <button
                    key={helper.id}
                    type="button"
                    onClick={() => setSelectedHelperId(helper.id)}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'bg-orange-500/15 border-orange-500 text-white shadow-md'
                        : 'bg-[#121212] border-stone-800 text-stone-300 hover:border-stone-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {helper.avatar_url ? (
                        <img
                          src={helper.avatar_url}
                          alt={helper.name}
                          className="w-8 h-8 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-stone-800 flex items-center justify-center font-bold text-xs text-orange-400">
                          {helper.name.substring(0, 1)}
                        </div>
                      )}
                      <div>
                        <p className="font-bold text-xs text-white leading-tight">{helper.name}</p>
                        <span className="text-[10px] text-stone-400">Antrean: {activeCount} mobil</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Col: Calculation & Checkout */}
        <div className="space-y-6">
          <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 sm:p-6 space-y-5 shadow-xl sticky top-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2 pb-2 border-b border-stone-800">
              <CreditCard className="w-4 h-4" />
              Ringkasan & Pembayaran
            </h2>

            {/* Selected Items Breakdown */}
            <div className="space-y-2 text-xs">
              <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">
                Item Layanan ({selectedServices.length}):
              </span>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {selectedServices.map((s) => (
                  <div key={s.id} className="flex justify-between text-stone-300">
                    <span className="line-clamp-1 pr-2">{s.name}</span>
                    <span className="font-mono font-bold text-white whitespace-nowrap">
                      {formatRupiah(s.price)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Math Breakdown */}
            <div className="space-y-3 pt-3 border-t border-stone-800 text-xs">
              <div className="flex justify-between text-stone-400">
                <span>Subtotal Layanan</span>
                <span className="font-mono font-bold text-white">{formatRupiah(subtotal)}</span>
              </div>

              {/* Discount Input */}
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-stone-400">
                  Potongan Diskon (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  max={subtotal}
                  value={discountAmount || ''}
                  placeholder="0"
                  onChange={(e) => setDiscountAmount(Number(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs font-mono focus:border-orange-500"
                />
              </div>

              {/* Grand Total */}
              <div className="flex justify-between items-baseline pt-2 border-t border-dashed border-stone-800">
                <span className="text-sm font-black text-white">TOTAL BAYAR</span>
                <span className="text-2xl font-black text-orange-400 font-mono">{formatRupiah(total)}</span>
              </div>

              {/* Bonus Helper & Points Badges */}
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <div className="bg-[#121212] p-2 rounded-xl border border-stone-800 text-center">
                  <span className="text-[10px] text-stone-500 block">Bonus Helper</span>
                  <span className="font-bold text-purple-400 font-mono">+{formatRupiah(totalBonusHelper)}</span>
                </div>
                <div className="bg-[#121212] p-2 rounded-xl border border-stone-800 text-center">
                  <span className="text-[10px] text-stone-500 block">Poin Didapat</span>
                  <span className="font-bold text-amber-400 font-mono">+{totalPoints} Poin</span>
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="space-y-2 pt-3 border-t border-stone-800 text-xs">
              <label className="block font-bold uppercase tracking-wider text-stone-400">
                Metode Pembayaran
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'cash', label: 'Tunai / Cash' },
                  { id: 'qris', label: 'QRIS' },
                  { id: 'transfer', label: 'Transfer BCA' },
                  { id: 'debit', label: 'Debit Card' },
                  { id: 'ewallet', label: 'E-Wallet' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id as any)}
                    className={`py-2 px-1 rounded-xl font-bold text-[11px] transition-all ${
                      paymentMethod === m.id
                        ? 'bg-orange-500 text-white shadow-md'
                        : 'bg-[#121212] text-stone-400 hover:text-white border border-stone-800'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Paid Amount */}
            <div className="space-y-2 pt-1 text-xs">
              <label className="block font-bold uppercase tracking-wider text-stone-400">
                Jumlah Uang Diterima (Rp)
              </label>
              <input
                type="number"
                min="0"
                value={paidAmount}
                onChange={(e) => setPaidAmount(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm font-black text-emerald-400 font-mono focus:border-orange-500"
              />

              <div className="flex gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPaidAmount(total)}
                  className="flex-1 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-300 text-[11px] font-bold rounded-lg"
                >
                  Bayar Lunas
                </button>
                <button
                  type="button"
                  onClick={() => setPaidAmount(Math.round(total / 2))}
                  className="flex-1 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-300 text-[11px] font-bold rounded-lg"
                >
                  DP 50%
                </button>
                <button
                  type="button"
                  onClick={() => setPaidAmount(0)}
                  className="flex-1 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-300 text-[11px] font-bold rounded-lg"
                >
                  Bayar Nanti
                </button>
              </div>

              {remainingAmount > 0 && (
                <p className="text-[11px] text-amber-400 font-semibold pt-1">
                  Sisa Pembayaran: <span className="font-mono">{formatRupiah(remainingAmount)}</span>
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 bg-orange-500 hover:bg-orange-600 active:scale-95 disabled:opacity-50 text-white font-black rounded-2xl text-sm shadow-xl shadow-orange-500/25 flex items-center justify-center gap-2 transition-all"
            >
              {isSubmitting ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  Memproses Transaksi...
                </>
              ) : (
                <>
                  <Printer className="w-4 h-4" />
                  Buat Order & Cetak Nota
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Invoice Modal for Newly Created Order */}
      {createdOrder && (
        <InvoiceModal
          order={createdOrder}
          isOpen={isInvoiceOpen}
          onClose={() => {
            setIsInvoiceOpen(false);
            onNavigate('/kasir');
          }}
        />
      )}
    </div>
  );
};
