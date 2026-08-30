import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  PlusCircle,
  Download,
  Upload,
  Phone,
  Car,
  Coins,
  FileSpreadsheet,
  X,
  CheckCircle2,
  SlidersHorizontal,
  History,
  Trash2,
  Edit2,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  Calendar,
  Layers,
  Sparkles,
} from 'lucide-react';
import { Customer, Vehicle, ImportHistoryItem, Profile } from '../../types';
import { RadianceDataService } from '../../services/dataService';
import { exportCustomersToExcel } from '../../utils/excel';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { formatDateTime, formatRupiah } from '../../utils/format';
import { CustomerImportModal } from '../../components/customers/CustomerImportModal';
import { ExcelTemplateManagerModal } from '../../components/customers/ExcelTemplateManagerModal';

export const CustomersPage: React.FC = () => {
  const { user, role } = useAuth();
  const { success, error, info } = useToast();

  const [activeTab, setActiveTab] = useState<'customers' | 'history'>('customers');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [importHistory, setImportHistory] = useState<ImportHistoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Modals
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomerForVehicle, setSelectedCustomerForVehicle] = useState<Customer | null>(null);

  // Add / Edit Customer Form State
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [initialPlate, setInitialPlate] = useState('');
  const [initialBrand, setInitialBrand] = useState('Toyota');
  const [initialModel, setInitialModel] = useState('');
  const [initialType, setInitialType] = useState('MPV');
  const [initialColor, setInitialColor] = useState('');

  // Add Vehicle to existing customer form
  const [newVehPlate, setNewVehPlate] = useState('');
  const [newVehBrand, setNewVehBrand] = useState('Toyota');
  const [newVehModel, setNewVehModel] = useState('');
  const [newVehType, setNewVehType] = useState('MPV');
  const [newVehColor, setNewVehColor] = useState('');

  const canManageCustomers = role === 'super_admin' || role === 'admin_operasional' || role === 'admin_keuangan' || role === 'kasir';
  const canImportExcel = role === 'super_admin' || role === 'admin_operasional' || role === 'admin_keuangan';

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [custList, historyList] = await Promise.all([
        RadianceDataService.getCustomers(),
        RadianceDataService.getImportHistory(),
      ]);
      setCustomers(custList);
      setImportHistory(historyList);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredCustomers = customers.filter((c) => {
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      (c.address && c.address.toLowerCase().includes(q)) ||
      (c.vehicles || []).some(
        (v) =>
          v.plate_number.toLowerCase().includes(q) ||
          v.brand.toLowerCase().includes(q) ||
          v.model.toLowerCase().includes(q)
      )
    );
  });

  const totalVehiclesCount = customers.reduce((sum, c) => sum + (c.vehicles?.length || 0), 0);
  const totalPointsSum = customers.reduce((sum, c) => sum + (c.points || 0), 0);

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formPhone) {
      error('Nama dan Nomor WhatsApp wajib diisi');
      return;
    }

    try {
      if (editingCustomer) {
        const updated: Customer = {
          ...editingCustomer,
          name: formName,
          phone: formPhone,
          email: formEmail || undefined,
          address: formAddress || undefined,
          updated_at: new Date().toISOString(),
        };
        await RadianceDataService.saveCustomer(updated);
        success(`Data customer "${formName}" berhasil diperbarui!`);
      } else {
        const cust = await RadianceDataService.createCustomer({
          name: formName,
          phone: formPhone,
          email: formEmail || undefined,
          address: formAddress || undefined,
        });

        if (initialPlate) {
          await RadianceDataService.addVehicleToCustomer({
            customer_id: cust.id,
            plate_number: initialPlate.toUpperCase(),
            brand: initialBrand || 'Toyota',
            model: initialModel || 'Mobil',
            vehicle_type: initialType || 'MPV',
            color: initialColor || undefined,
          });
        }
        success(`Customer baru "${formName}" berhasil didaftarkan!`);
      }

      setIsAddModalOpen(false);
      setEditingCustomer(null);
      setFormName('');
      setFormPhone('');
      setFormEmail('');
      setFormAddress('');
      setInitialPlate('');
      setInitialModel('');
      loadData();
    } catch (err: any) {
      error('Gagal menyimpan customer: ' + err.message);
    }
  };

  const handleOpenEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setFormName(customer.name);
    setFormPhone(customer.phone);
    setFormEmail(customer.email || '');
    setFormAddress(customer.address || '');
    setIsAddModalOpen(true);
  };

  const handleDeleteCustomer = async (customer: Customer) => {
    if (
      window.confirm(
        `Yakin ingin menghapus customer "${customer.name}" (${customer.phone})? Data riwayat kendaraan yang terikat juga akan dihapus.`
      )
    ) {
      try {
        await RadianceDataService.deleteCustomer(customer.id);
        success(`Customer "${customer.name}" berhasil dihapus.`);
        loadData();
      } catch (err: any) {
        error('Gagal menghapus customer: ' + err.message);
      }
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerForVehicle || !newVehPlate) {
      error('Plat nomor wajib diisi');
      return;
    }

    try {
      await RadianceDataService.addVehicleToCustomer({
        customer_id: selectedCustomerForVehicle.id,
        plate_number: newVehPlate.toUpperCase(),
        brand: newVehBrand || 'Toyota',
        model: newVehModel || 'Mobil',
        vehicle_type: newVehType || 'MPV',
        color: newVehColor || undefined,
      });

      success(`Kendaraan ${newVehPlate.toUpperCase()} berhasil ditambahkan untuk ${selectedCustomerForVehicle.name}`);
      setSelectedCustomerForVehicle(null);
      setNewVehPlate('');
      setNewVehModel('');
      setNewVehColor('');
      loadData();
    } catch (err: any) {
      error('Gagal menambah kendaraan: ' + err.message);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider">
            <Users className="w-4 h-4" />
            Database Pelanggan & CRM
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-0.5">
            Data Pelanggan & Kendaraan
          </h1>
          <p className="text-xs sm:text-sm text-stone-400">
            Kelola profil customer, nomor WhatsApp, poin loyalitas, serta sinkronisasi Excel harian.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {canImportExcel && (
            <button
              onClick={() => setIsTemplateModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-stone-900 hover:bg-stone-800 text-stone-300 rounded-xl text-xs font-semibold border border-stone-800 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-orange-400" />
              Template Excel
            </button>
          )}

          {canImportExcel && (
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-stone-950 rounded-xl text-xs font-black shadow-lg shadow-orange-500/20 transition-all"
            >
              <Upload className="w-4 h-4" />
              + IMPORT EXCEL
            </button>
          )}

          <button
            onClick={() => exportCustomersToExcel(customers)}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export Excel
          </button>

          {canManageCustomers && (
            <button
              onClick={() => {
                setEditingCustomer(null);
                setFormName('');
                setFormPhone('');
                setFormEmail('');
                setFormAddress('');
                setInitialPlate('');
                setInitialModel('');
                setIsAddModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-2 bg-stone-800 hover:bg-stone-700 text-white rounded-xl text-xs font-bold transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Tambah Customer
            </button>
          )}
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-stone-900/80 border border-stone-800">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-400 font-medium">Total Pelanggan</span>
            <Users className="w-4 h-4 text-orange-400" />
          </div>
          <div className="text-2xl font-black text-white mt-1">
            {customers.length.toLocaleString('id-ID')}
          </div>
          <div className="text-[10px] text-stone-500 mt-0.5">Terdaftar di database</div>
        </div>

        <div className="p-4 rounded-xl bg-stone-900/80 border border-stone-800">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-400 font-medium">Kendaraan Terdaftar</span>
            <Car className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black text-white mt-1">
            {totalVehiclesCount.toLocaleString('id-ID')}
          </div>
          <div className="text-[10px] text-stone-500 mt-0.5">Mobil & Motor customer</div>
        </div>

        <div className="p-4 rounded-xl bg-stone-900/80 border border-stone-800">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-400 font-medium">Total Poin Loyalitas</span>
            <Coins className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-400 mt-1">
            {totalPointsSum.toLocaleString('id-ID')}
          </div>
          <div className="text-[10px] text-stone-500 mt-0.5">Poin aktif beredar</div>
        </div>

        <div className="p-4 rounded-xl bg-stone-900/80 border border-stone-800">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-400 font-medium">Riwayat Import Excel</span>
            <History className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-white mt-1">
            {importHistory.length.toLocaleString('id-ID')}
          </div>
          <div className="text-[10px] text-stone-500 mt-0.5">Sesi batch UPSERT</div>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-800">
        <button
          onClick={() => setActiveTab('customers')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ${
            activeTab === 'customers'
              ? 'border-orange-500 text-orange-400 bg-orange-500/5'
              : 'border-transparent text-stone-400 hover:text-stone-200'
          }`}
        >
          <Users className="w-4 h-4" />
          Daftar Pelanggan ({filteredCustomers.length})
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ${
            activeTab === 'history'
              ? 'border-orange-500 text-orange-400 bg-orange-500/5'
              : 'border-transparent text-stone-400 hover:text-stone-200'
          }`}
        >
          <History className="w-4 h-4" />
          Riwayat Import Excel ({importHistory.length})
        </button>
      </div>

      {/* TAB 1: CUSTOMERS LIST */}
      {activeTab === 'customers' && (
        <div className="space-y-4">
          {/* Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
              <input
                type="text"
                placeholder="Cari berdasarkan nama, nomor WhatsApp, atau plat nomor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-stone-900 border border-stone-800 text-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="text-xs text-stone-400">
              Menampilkan <strong>{filteredCustomers.length}</strong> dari <strong>{customers.length}</strong> pelanggan
            </div>
          </div>

          {/* Customer Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCustomers.map((customer) => {
              const cleanWaPhone = customer.phone.replace(/[^\d]/g, '');
              const waLink = `https://wa.me/${cleanWaPhone}?text=Halo%20Kak%20${encodeURIComponent(
                customer.name
              )},%20terima%20kasih%20telah%20memilih%20Radiance%20Carwash%20%26%20Autodetailing!`;

              return (
                <div
                  key={customer.id}
                  className="bg-stone-900 border border-stone-800 hover:border-stone-700 rounded-2xl p-4.5 flex flex-col justify-between space-y-4 transition-all shadow-sm group"
                >
                  <div className="space-y-3">
                    {/* Card Header: Name & Poin */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-white text-sm group-hover:text-orange-400 transition-colors">
                          {customer.name}
                        </h3>
                        <div className="flex items-center gap-1.5 text-xs text-stone-400 mt-0.5">
                          <Phone className="w-3.5 h-3.5 text-stone-500" />
                          <span className="font-mono">{customer.phone}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold">
                        <Coins className="w-3.5 h-3.5" />
                        <span>{customer.points} Poin</span>
                      </div>
                    </div>

                    {/* Address & Email if available */}
                    {(customer.address || customer.email) && (
                      <div className="text-[11px] text-stone-400 space-y-0.5 pt-1 border-t border-stone-800/60">
                        {customer.address && (
                          <div className="truncate">
                            <span className="text-stone-500">Alamat:</span> {customer.address}
                          </div>
                        )}
                        {customer.email && (
                          <div className="truncate">
                            <span className="text-stone-500">Email:</span> {customer.email}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Registered Vehicles List */}
                    <div className="space-y-1.5 pt-1 border-t border-stone-800/60">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-stone-400 font-semibold flex items-center gap-1">
                          <Car className="w-3.5 h-3.5 text-orange-400" /> Kendaraan ({customer.vehicles?.length || 0})
                        </span>
                        {canManageCustomers && (
                          <button
                            onClick={() => setSelectedCustomerForVehicle(customer)}
                            className="text-orange-400 hover:text-orange-300 text-[10px] font-bold"
                          >
                            + Tambah Mobil
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {customer.vehicles && customer.vehicles.length > 0 ? (
                          customer.vehicles.map((v) => (
                            <span
                              key={v.id}
                              className="px-2 py-0.5 bg-stone-950 border border-stone-800 text-stone-300 rounded-md text-[11px] font-mono flex items-center gap-1"
                            >
                              <strong className="text-white">{v.plate_number}</strong>
                              <span className="text-stone-500 text-[10px]">
                                ({v.brand} {v.model})
                              </span>
                            </span>
                          ))
                        ) : (
                          <span className="text-stone-600 text-[11px] italic">
                            Belum ada kendaraan terdaftar
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="flex items-center justify-between pt-2 border-t border-stone-800/60 text-xs">
                    <div className="text-[10px] text-stone-500">
                      Kunjungan: <strong className="text-stone-300">{customer.total_visits || 0}x</strong>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={waLink}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg transition-colors title='Hubungi WhatsApp'"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>

                      {canManageCustomers && (
                        <button
                          onClick={() => handleOpenEdit(customer)}
                          className="p-1.5 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-lg transition-colors title='Edit Data'"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {canManageCustomers && (
                        <button
                          onClick={() => handleDeleteCustomer(customer)}
                          className="p-1.5 bg-stone-800 hover:bg-rose-950/40 text-stone-400 hover:text-rose-400 rounded-lg transition-colors title='Hapus Data'"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredCustomers.length === 0 && (
            <div className="p-12 text-center bg-stone-900/50 rounded-2xl border border-stone-800 space-y-3">
              <Users className="w-10 h-10 text-stone-600 mx-auto" />
              <h4 className="text-sm font-bold text-white">Tidak ada data customer yang cocok</h4>
              <p className="text-xs text-stone-400 max-w-sm mx-auto">
                Coba sesuaikan kata kunci pencarian Anda atau gunakan tombol <strong>+ IMPORT EXCEL</strong> untuk memasukkan data massal.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: IMPORT HISTORY */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-xl bg-stone-900 border border-stone-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <History className="w-4 h-4 text-orange-400" />
                Catatan Log Import & UPSERT Excel
              </h3>
              <p className="text-xs text-stone-400">
                Riwayat upload file Excel pelanggan dengan ringkasan data baru, update, dan status proses.
              </p>
            </div>

            {canImportExcel && (
              <button
                onClick={() => setIsImportModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-stone-950 font-bold rounded-lg text-xs transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Excel Baru
              </button>
            )}
          </div>

          <div className="border border-stone-800 rounded-2xl overflow-hidden bg-stone-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-950 text-stone-400 uppercase tracking-wider font-semibold border-b border-stone-800">
                  <tr>
                    <th className="py-3 px-4">Waktu Import</th>
                    <th className="py-3 px-4">Nama File</th>
                    <th className="py-3 px-4 text-center">Total Baris</th>
                    <th className="py-3 px-4 text-center">Baru (Insert)</th>
                    <th className="py-3 px-4 text-center">Update</th>
                    <th className="py-3 px-4 text-center">Duplikat</th>
                    <th className="py-3 px-4 text-center">Error</th>
                    <th className="py-3 px-4">Diimport Oleh</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-800 font-mono">
                  {importHistory.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-stone-500 font-sans text-xs">
                        Belum ada riwayat import Excel tercatat.
                      </td>
                    </tr>
                  ) : (
                    importHistory.map((item) => (
                      <tr key={item.id} className="hover:bg-stone-800/40 transition-colors">
                        <td className="py-3 px-4 font-sans text-stone-300 whitespace-nowrap">
                          {formatDateTime(item.created_at)}
                        </td>
                        <td className="py-3 px-4 font-sans font-bold text-white flex items-center gap-2">
                          <FileSpreadsheet className="w-4 h-4 text-orange-400 shrink-0" />
                          <span className="truncate max-w-[200px]">{item.file_name}</span>
                        </td>
                        <td className="py-3 px-4 text-center text-stone-200 font-bold">
                          {item.total_rows.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-4 text-center text-emerald-400 font-bold">
                          +{item.new_records.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-4 text-center text-blue-400 font-bold">
                          {item.updated_records.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-4 text-center text-amber-400">
                          {item.duplicate_records || 0}
                        </td>
                        <td className="py-3 px-4 text-center text-rose-400 font-bold">
                          {item.error_records || 0}
                        </td>
                        <td className="py-3 px-4 font-sans text-stone-300">
                          {item.imported_by_name || 'Admin'}
                        </td>
                        <td className="py-3 px-4 text-center font-sans">
                          {item.status === 'success' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                              <CheckCircle2 className="w-3 h-3" /> Berhasil
                            </span>
                          ) : item.status === 'partial' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-bold">
                              Sebagian
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 text-[10px] font-bold">
                              Gagal
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: ADD / EDIT CUSTOMER */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-stone-900 border border-stone-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-800 bg-stone-950">
              <h3 className="font-bold text-white text-base">
                {editingCustomer ? 'Edit Profil Pelanggan' : 'Pendaftaran Pelanggan Baru'}
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-stone-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="p-6 space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-stone-300 font-semibold">Nama Lengkap Customer *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Budi Santoso"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-800 rounded-xl text-stone-200 focus:outline-none focus:border-orange-500 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-stone-300 font-semibold">
                  Nomor WhatsApp / HP (Kunci Unik) *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Contoh: 081234567890"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-800 rounded-xl text-stone-200 focus:outline-none focus:border-orange-500 text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-stone-400">Email (Opsional)</label>
                  <input
                    type="email"
                    placeholder="email@domain.com"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-800 rounded-xl text-stone-200 focus:outline-none focus:border-orange-500 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-stone-400">Alamat / Domisili</label>
                  <input
                    type="text"
                    placeholder="Kota / Alamat"
                    value={formAddress}
                    onChange={(e) => setFormAddress(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-800 rounded-xl text-stone-200 focus:outline-none focus:border-orange-500 text-xs"
                  />
                </div>
              </div>

              {!editingCustomer && (
                <div className="pt-3 border-t border-stone-800 space-y-3">
                  <div className="font-bold text-orange-400 flex items-center gap-1.5">
                    <Car className="w-4 h-4" /> Kendaraan Pertama (Opsional)
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-stone-400">Plat Nomor</label>
                      <input
                        type="text"
                        placeholder="Contoh: B 1234 XYZ"
                        value={initialPlate}
                        onChange={(e) => setInitialPlate(e.target.value)}
                        className="w-full px-3 py-2 bg-stone-950 border border-stone-800 rounded-xl text-stone-200 focus:outline-none focus:border-orange-500 text-xs font-mono uppercase"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-stone-400">Model Kendaraan</label>
                      <input
                        type="text"
                        placeholder="Innova, Fortuner, dll"
                        value={initialModel}
                        onChange={(e) => setInitialModel(e.target.value)}
                        className="w-full px-3 py-2 bg-stone-950 border border-stone-800 rounded-xl text-stone-200 focus:outline-none focus:border-orange-500 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-stone-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-300 font-bold rounded-xl text-xs transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-stone-950 font-black rounded-xl text-xs transition-colors shadow-lg shadow-orange-500/20"
                >
                  {editingCustomer ? 'Simpan Perubahan' : 'Daftarkan Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD VEHICLE TO CUSTOMER */}
      {selectedCustomerForVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-stone-900 border border-stone-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-800 bg-stone-950">
              <div>
                <h3 className="font-bold text-white text-base">Tambah Kendaraan</h3>
                <p className="text-xs text-stone-400">
                  Untuk: <strong>{selectedCustomerForVehicle.name}</strong>
                </p>
              </div>
              <button
                onClick={() => setSelectedCustomerForVehicle(null)}
                className="text-stone-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddVehicle} className="p-6 space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-stone-300 font-semibold">Plat Nomor Kendaraan *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: B 9876 ABC"
                  value={newVehPlate}
                  onChange={(e) => setNewVehPlate(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-800 rounded-xl text-stone-200 focus:outline-none focus:border-orange-500 text-xs font-mono uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-stone-400">Merk Mobil</label>
                  <input
                    type="text"
                    placeholder="Toyota, Honda, dll"
                    value={newVehBrand}
                    onChange={(e) => setNewVehBrand(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-800 rounded-xl text-stone-200 focus:outline-none focus:border-orange-500 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-stone-400">Model / Tipe</label>
                  <input
                    type="text"
                    placeholder="Innova, Avanza, dll"
                    value={newVehModel}
                    onChange={(e) => setNewVehModel(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-800 rounded-xl text-stone-200 focus:outline-none focus:border-orange-500 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-stone-400">Kategori</label>
                  <select
                    value={newVehType}
                    onChange={(e) => setNewVehType(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-800 rounded-xl text-stone-200 focus:outline-none focus:border-orange-500 text-xs"
                  >
                    <option value="MPV">MPV (Medium)</option>
                    <option value="SUV">SUV (Large)</option>
                    <option value="Sedan">Sedan (Small/Medium)</option>
                    <option value="Hatchback">Hatchback / City Car</option>
                    <option value="Motor">Motor / Roda Dua</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-stone-400">Warna Kendaraan</label>
                  <input
                    type="text"
                    placeholder="Hitam, Putih, dll"
                    value={newVehColor}
                    onChange={(e) => setNewVehColor(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-950 border border-stone-800 rounded-xl text-stone-200 focus:outline-none focus:border-orange-500 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-stone-800">
                <button
                  type="button"
                  onClick={() => setSelectedCustomerForVehicle(null)}
                  className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-300 font-bold rounded-xl text-xs transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-stone-950 font-black rounded-xl text-xs transition-colors shadow-lg shadow-orange-500/20"
                >
                  Simpan Kendaraan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: EXCEL IMPORT MODAL */}
      <CustomerImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportCompleted={() => {
          loadData();
          setActiveTab('customers');
        }}
        currentUser={user}
        existingCustomers={customers}
      />

      {/* MODAL 4: EXCEL TEMPLATE CONFIG MODAL */}
      <ExcelTemplateManagerModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        onTemplateUpdated={() => {
          loadData();
        }}
      />
    </div>
  );
};
