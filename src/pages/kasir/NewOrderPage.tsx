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
} from 'lucide-react';
import { Customer, Profile, Service, Order } from '../../types';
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

  // Service & Helper Selection
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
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
        setServices(servList.filter((s) => s.status === 'active'));
        if (servList.length > 0 && !selectedServiceId) {
          setSelectedServiceId(servList[0].id);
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

  // Pricing calculations
  const selectedService = services.find((s) => s.id === selectedServiceId) || services[0];
  const subtotal = selectedService ? selectedService.price : 0;
  const total = Math.max(0, subtotal - discountAmount);
  const remainingAmount = Math.max(0, total - paidAmount);

  // Set default paid amount when total changes
  useEffect(() => {
    setPaidAmount(total);
  }, [total]);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerPhone || customerPhone.length < 8) {
      error('Harap masukkan nomor WhatsApp customer yang valid');
      return;
    }
    if (!customerName) {
      error('Harap masukkan nama customer');
      return;
    }
    if (!plateNumber) {
      error('Harap masukkan plat nomor kendaraan');
      return;
    }
    if (!selectedServiceId) {
      error('Harap pilih layanan cuci/detailing');
      return;
    }

    setIsSubmitting(true);
    try {
      const order = await RadianceDataService.createOrderAtomic({
        customerName,
        customerPhone,
        customerAddress,
        plateNumber,
        brand: vehicleBrand,
        model: vehicleModel || 'Mobil',
        vehicleType,
        color: vehicleColor,
        serviceId: selectedServiceId,
        helperId: selectedHelperId || undefined,
        cashierId: user?.id,
        subtotal,
        discount: discountAmount,
        total,
        paidAmount,
        paymentMethod,
        notes,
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
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2.5">
            <span className="p-2 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-400">
              <Car className="w-6 h-6" />
            </span>
            ORDER BARU
          </h1>
          <p className="text-xs sm:text-sm text-stone-400 mt-1">
            Input data customer, jenis kendaraan & paket layanan carwash / detailing.
          </p>
        </div>
        <button
          onClick={() => onNavigate('/kasir')}
          className="self-start sm:self-auto px-4 py-2 bg-stone-900 hover:bg-stone-800 text-stone-300 text-xs font-bold rounded-xl border border-stone-800 transition-colors"
        >
          ← Lihat Antrean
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
                  Customer Ditemukan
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
                    placeholder="081274208301"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm focus:outline-none focus:border-orange-500 font-mono"
                  />
                </div>
                <p className="text-[10px] text-stone-400 mt-1">Ketik nomor untuk auto-lookup data pelanggan</p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  placeholder="Nama Customer"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            {/* Existing Customer Summary Badge */}
            {isExistingCustomer && existingCustomerData && (
              <div className="bg-[#121212] border border-stone-800/90 rounded-2xl p-3 text-xs flex items-center justify-between text-stone-300">
                <div>
                  <p className="font-bold text-white">{existingCustomerData.name}</p>
                  <p className="text-[11px] text-stone-400">Total Kunjungan: {existingCustomerData.total_visits}x</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-orange-400 block">Poin Loyalitas</span>
                  <span className="text-base font-black text-white">{existingCustomerData.points} Poin</span>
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
                  placeholder="B 1234 XYZ"
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                  required
                  className="w-full px-4 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm focus:outline-none focus:border-orange-500 font-bold uppercase tracking-wider"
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
                  placeholder="Innova, HR-V, Pajero, Ioniq 5"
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
                placeholder="Contoh: Ada baret halus di pintu kanan, wangi kopi interior"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-4 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          {/* SECTION 3: Service Selection Cards (from database) */}
          <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                3. Pilih Paket Layanan
              </h2>
              <span className="text-xs text-stone-400">Database Supabase</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {services.map((service) => {
                const isSelected = selectedServiceId === service.id;
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => setSelectedServiceId(service.id)}
                    className={`p-4 rounded-2xl border text-left transition-all relative ${
                      isSelected
                        ? 'bg-gradient-to-b from-orange-500/20 to-orange-950/40 border-orange-500 text-white shadow-lg shadow-orange-500/10'
                        : 'bg-[#121212] border-stone-800 text-stone-300 hover:border-stone-700 hover:bg-[#161616]'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <h3 className="font-extrabold text-base text-white">{service.name}</h3>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-orange-500 text-white flex items-center justify-center text-xs">
                          ✓
                        </span>
                      )}
                    </div>

                    <p className="text-xl font-black text-orange-400 mt-2">
                      {formatRupiah(service.price)}
                    </p>

                    <div className="flex items-center gap-2 text-xs text-stone-400 mt-2 pt-2 border-t border-stone-800/80">
                      <span>{service.stages ? service.stages.length : 5} tahapan</span>
                      <span>·</span>
                      <span className="text-amber-400 font-semibold">+{service.points} poin</span>
                    </div>

                    <p className="text-[11px] text-stone-400 mt-2 line-clamp-2 leading-relaxed">
                      {service.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SECTION 4: Helper Selection */}
          <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2">
              <Award className="w-4 h-4" />
              4. Tugaskan Helper / Tukang Cuci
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
                        <p className="text-[10px] text-emerald-400">Tersedia</p>
                      </div>
                    </div>
                    <div className="mt-2 text-[10px] text-stone-400 pt-1.5 border-t border-stone-800 flex justify-between">
                      <span>Order aktif:</span>
                      <span className="font-bold text-stone-200">{activeCount}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Col: Summary & Payment Box */}
        <div className="space-y-6">
          <div className="bg-[#181818] border border-stone-800 rounded-3xl p-5 sm:p-6 space-y-5 shadow-2xl sticky top-20">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2">
              <CreditCard className="w-4 h-4" />
              Rincian Pembayaran
            </h2>

            {/* Price Calculations */}
            <div className="space-y-3 text-xs">
              <div className="flex justify-between text-stone-300">
                <span>Subtotal Layanan:</span>
                <span className="font-bold text-white text-sm">{formatRupiah(subtotal)}</span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                  Diskon / Potongan (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  max={subtotal}
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500 font-mono"
                />
              </div>

              <div className="pt-2 border-t border-stone-800 flex justify-between text-base font-extrabold text-white">
                <span>TOTAL AKHIR:</span>
                <span className="text-orange-400 text-lg font-black">{formatRupiah(total)}</span>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-[11px] font-semibold text-stone-400 mb-1.5">
                  Metode Pembayaran
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['cash', 'qris', 'transfer', 'debit', 'ewallet'] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`py-2 rounded-xl text-[11px] font-bold uppercase transition-all ${
                        paymentMethod === method
                          ? 'bg-orange-500 text-white shadow-sm'
                          : 'bg-[#0D0D0D] text-stone-400 border border-stone-800 hover:text-white'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              {/* Paid Amount */}
              <div>
                <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                  Jumlah Dibayar Sekarang (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-sm font-bold focus:outline-none focus:border-orange-500 font-mono text-emerald-400"
                />
              </div>

              {/* Status Badge */}
              <div className="flex justify-between items-center p-3 rounded-2xl bg-[#0D0D0D] border border-stone-800">
                <span className="text-stone-400 text-[11px]">Status Bayar:</span>
                <span
                  className={`text-xs font-black uppercase px-2.5 py-0.5 rounded-full ${
                    remainingAmount === 0
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : paidAmount > 0
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                  }`}
                >
                  {remainingAmount === 0 ? 'Lunas' : paidAmount > 0 ? 'DP' : 'Belum Bayar'}
                </span>
              </div>

              {remainingAmount > 0 && (
                <div className="flex justify-between text-amber-400 text-xs font-bold">
                  <span>Sisa Tagihan:</span>
                  <span>{formatRupiah(remainingAmount)}</span>
                </div>
              )}
            </div>

            {/* Create Order Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-orange-500 hover:bg-orange-600 active:scale-[0.98] text-white font-extrabold rounded-2xl text-sm transition-all shadow-xl shadow-orange-500/25 flex items-center justify-center gap-2 group"
            >
              {isSubmitting ? (
                <span>Menyimpan Order...</span>
              ) : (
                <>
                  <span>BUAT ORDER</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Invoice Modal on Success */}
      <InvoiceModal
        order={createdOrder}
        isOpen={isInvoiceOpen}
        onClose={() => {
          setIsInvoiceOpen(false);
          onNavigate('/kasir');
        }}
      />
    </div>
  );
};
