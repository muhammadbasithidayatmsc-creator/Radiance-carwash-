import Dexie, { Table } from 'dexie';
import {
  Customer,
  EmployeeBonus,
  Expense,
  ExpenseCategory,
  ImportHistoryItem,
  NotificationItem,
  Order,
  OrderProgress,
  Payment,
  PointTransaction,
  Profile,
  Reward,
  Service,
  UserSettings,
  Vehicle,
  VehiclePhoto,
} from '../types';

export interface AppSetting {
  key: string;
  value: any;
  updated_at: string;
}

export class RadianceDatabase extends Dexie {
  profiles!: Table<Profile, string>;
  customers!: Table<Customer, string>;
  vehicles!: Table<Vehicle, string>;
  services!: Table<Service, string>;
  orders!: Table<Order, string>;
  order_progress!: Table<OrderProgress, string>;
  vehicle_photos!: Table<VehiclePhoto, string>;
  payments!: Table<Payment, string>;
  expense_categories!: Table<ExpenseCategory, string>;
  expenses!: Table<Expense, string>;
  employee_bonuses!: Table<EmployeeBonus, string>;
  rewards!: Table<Reward, string>;
  point_transactions!: Table<PointTransaction, string>;
  notifications!: Table<NotificationItem, string>;
  import_history!: Table<ImportHistoryItem, string>;
  app_settings!: Table<AppSetting, string>;
  user_settings!: Table<UserSettings, string>;

  constructor() {
    super('RadianceCarwashDB');

    this.version(1).stores({
      profiles: 'id, phone, role, status, name, email, username',
      customers: 'id, phone, name, status, points, total_visits, total_spending, created_at, updated_at',
      vehicles: 'id, customer_id, plate_number, brand, model, vehicle_type, created_at',
      services: 'id, name, status, price, helper_bonus, created_at',
      orders: 'id, invoice_number, customer_id, vehicle_id, service_id, cashier_id, helper_id, status, payment_status, created_at, updated_at',
      order_progress: 'id, order_id, status, percentage, created_at',
      vehicle_photos: 'id, order_id, type, created_at',
      payments: 'id, order_id, payment_method, payment_status, paid_at, created_at',
      expense_categories: 'id, name, status, created_at',
      expenses: 'id, category_id, amount, expense_date, created_at',
      employee_bonuses: 'id, employee_id, order_id, status, bonus_date, created_at',
      rewards: 'id, name, status, points_required, created_at',
      point_transactions: 'id, customer_id, order_id, transaction_type, created_at',
      notifications: 'id, user_id, is_read, type, created_at',
      import_history: 'id, file_name, status, created_at',
      app_settings: 'key',
      user_settings: 'id, user_id, updated_at',
    });
  }
}

export const db = new RadianceDatabase();

// Initial Seed Data for offline-first bootstrapping
export const SEED_PROFILES: Profile[] = [
  {
    id: 'p-owner-kevin',
    name: 'Kevin (Owner)',
    username: 'kevin_owner',
    phone: '081274208301',
    email: 'kevin@radiance.id',
    address: 'Jl. Ahmad Yani No. 88, Workshop Utama',
    bio: 'Founder & Owner Radiance Carwash & Detailing Studio.',
    role: 'super_admin',
    avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    status: 'active',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'p-ops-budi',
    name: 'Budi Santoso',
    username: 'budi_ops',
    phone: '081211112222',
    email: 'budi.ops@radiance.id',
    address: 'Jl. Merdeka No. 12',
    bio: 'Kepala Operasional & Quality Control Detailing.',
    role: 'admin_operasional',
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    status: 'active',
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'p-fin-hendra',
    name: 'Hendra Wijaya',
    username: 'hendra_fin',
    phone: '081233334444',
    email: 'hendra.fin@radiance.id',
    address: 'Jl. Sudirman Blok B4',
    bio: 'Staff Keuangan, Pembukuan & Penggajian Tim.',
    role: 'admin_keuangan',
    avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    status: 'active',
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'p-kasir-siti',
    name: 'Siti Rahma',
    username: 'siti_kasir',
    phone: '081255556666',
    email: 'siti.kasir@radiance.id',
    address: 'Jl. Melati No. 5',
    bio: 'Kasir Front Office & Layanan Pelanggan.',
    role: 'kasir',
    avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    status: 'active',
    created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'p-kasir-rina',
    name: 'Rina Kartika',
    username: 'rina_kasir',
    phone: '081277778888',
    email: 'rina.kasir@radiance.id',
    address: 'Jl. Dahlia No. 19',
    bio: 'Kasir Shift Sore & Pembayaran.',
    role: 'kasir',
    avatar_url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80',
    status: 'active',
    created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'p-helper-ahmad',
    name: 'Ahmad',
    username: 'ahmad_helper',
    phone: '081311110001',
    bio: 'Senior Detailer & Specialist Snow Wash.',
    role: 'helper',
    avatar_url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
    status: 'active',
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'p-helper-rizal',
    name: 'Rizal',
    username: 'rizal_helper',
    phone: '081311110002',
    bio: 'Detailer Interior & Vacuum Specialist.',
    role: 'helper',
    avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
    status: 'active',
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'p-helper-fikri',
    name: 'Fikri',
    username: 'fikri_helper',
    phone: '081311110003',
    bio: 'Specialist Paint Correction & Nano Coating.',
    role: 'helper',
    avatar_url: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
    status: 'active',
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'p-helper-deni',
    name: 'Deni',
    username: 'deni_helper',
    phone: '081311110004',
    bio: 'Specialist Cuci Mesin & Undercarriage.',
    role: 'helper',
    avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    status: 'active',
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const SEED_SERVICES: Service[] = [
  {
    id: 's-reguler',
    name: 'Cuci Reguler',
    description: 'Pencucian bodi luar bertekanan tinggi, sampo snow wash, semir ban & lap microfiber kering.',
    price: 40000,
    duration_minutes: 30,
    points: 10,
    stages: ['Kendaraan Masuk', 'Before Photo', 'Cuci Snow Wash', 'Bilas & Lap Kering', 'Semir Ban', 'Selesai'],
    helper_bonus: 5000,
    status: 'active',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-premium',
    name: 'Cuci Premium',
    description: 'Cuci bodi snow wash, vacuum interior menyeluruh, pembersihan karpet & dashboard dressing, semir ban premium.',
    price: 75000,
    duration_minutes: 50,
    points: 20,
    stages: ['Kendaraan Masuk', 'Before Photo', 'Cuci Snow Wash', 'Bilas', 'Vacuum Interior', 'Dashboard Dressing', 'After Photo', 'Quality Check', 'Selesai'],
    helper_bonus: 10000,
    status: 'active',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-detailing',
    name: 'Detailing Mobil',
    description: 'Full detailing bodi, dekontaminasi cat, claying, poles 2-step swirl removal, engine bay & interior deep clean.',
    price: 350000,
    duration_minutes: 180,
    points: 60,
    stages: ['Kendaraan Masuk', 'Before Photo', 'Engine Bay Clean', 'Claying & Decontam', 'Poles Step 1', 'Poles Step 2', 'Interior Deep Clean', 'After Photo', 'Quality Check', 'Selesai'],
    helper_bonus: 30000,
    status: 'active',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-salon',
    name: 'Salon Mobil',
    description: 'Paket restorasi lengkap cat, pelapisan nano ceramic coating, pembersihan jamur kaca, pelindung jok kulit & fogging anti-bakteri.',
    price: 550000,
    duration_minutes: 240,
    points: 100,
    stages: ['Kendaraan Masuk', 'Before Photo', 'Claying Cat', 'Jamur Kaca Treatment', 'Paint Correction 3-Step', 'Nano Ceramic Coating', 'Interior Fogging', 'After Photo', 'Quality Check', 'Selesai'],
    helper_bonus: 50000,
    status: 'active',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const SEED_EXPENSE_CATEGORIES: ExpenseCategory[] = [
  { id: 'c-ops', name: 'Operasional', status: 'active', created_at: new Date().toISOString() },
  { id: 'c-chem', name: 'Chemical / Sabun & Wax', status: 'active', created_at: new Date().toISOString() },
  { id: 'c-listrik', name: 'Listrik (PLN)', status: 'active', created_at: new Date().toISOString() },
  { id: 'c-air', name: 'Air / PDAM', status: 'active', created_at: new Date().toISOString() },
  { id: 'c-maint', name: 'Maintenance & Service Mesin', status: 'active', created_at: new Date().toISOString() },
  { id: 'c-tools', name: 'Peralatan & Lap Microfiber', status: 'active', created_at: new Date().toISOString() },
  { id: 'c-gaji', name: 'Gaji Pokok Karyawan', status: 'active', created_at: new Date().toISOString() },
  { id: 'c-bonus', name: 'Bonus Helper', status: 'active', created_at: new Date().toISOString() },
  { id: 'c-lain', name: 'Lainnya', status: 'active', created_at: new Date().toISOString() },
];

export const SEED_REWARDS: Reward[] = [
  {
    id: 'r-1',
    name: 'Gratis Cuci Reguler',
    description: 'Voucher 1x Cuci Reguler bodi luar gratis untuk mobil kesayangan Anda.',
    points_required: 100,
    status: 'active',
    created_at: new Date().toISOString(),
  },
  {
    id: 'r-2',
    name: 'Gratis Cuci Premium + Vacuum',
    description: 'Voucher Cuci Premium lengkap interior vacuum & semir ban.',
    points_required: 180,
    status: 'active',
    created_at: new Date().toISOString(),
  },
  {
    id: 'r-3',
    name: 'Diskon Detailing Rp 100.000',
    description: 'Potongan langsung Rp 100.000 untuk paket Detailing Mobil.',
    points_required: 250,
    status: 'active',
    created_at: new Date().toISOString(),
  },
  {
    id: 'r-4',
    name: 'Gratis Jamur Kaca Treatment',
    description: 'Pembersihan kaca depan mobil dari jamur & water spot membandel.',
    points_required: 300,
    status: 'active',
    created_at: new Date().toISOString(),
  },
  {
    id: 'r-5',
    name: 'Radiance Member Card Exclusive',
    description: 'Kartu member fisik eksklusif & potongan harga spesial 15%.',
    points_required: 500,
    status: 'active',
    created_at: new Date().toISOString(),
  },
];

export const SEED_CUSTOMERS: Customer[] = [
  {
    id: 'c-andi',
    name: 'Andi Pratama',
    phone: '081234567890',
    email: 'andi.pratama@gmail.com',
    address: 'Jl. Sudirman No. 45, Jakarta',
    points: 1250,
    total_visits: 14,
    total_spending: 1450000,
    status: 'active',
    created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'c-maya',
    name: 'Maya Lestari',
    phone: '081398765432',
    email: 'maya.lestari@gmail.com',
    address: 'Komplek Permata Hijau Blok C2',
    points: 320,
    total_visits: 5,
    total_spending: 425000,
    status: 'active',
    created_at: new Date(Date.now() - 40 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'c-bima',
    name: 'Bima Saputra',
    phone: '081987654321',
    email: 'bima.saputra@yahoo.com',
    address: 'Jl. Senopati No. 12',
    points: 480,
    total_visits: 3,
    total_spending: 1050000,
    status: 'active',
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'c-kevin',
    name: 'Kevin Chandra (VIP)',
    phone: '081274208301',
    email: 'kevin.radiance@gmail.com',
    address: 'Radiance HQ Office',
    points: 2100,
    total_visits: 22,
    total_spending: 3850000,
    status: 'active',
    created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const SEED_VEHICLES: Vehicle[] = [
  {
    id: 'v-1',
    customer_id: 'c-andi',
    plate_number: 'B 1234 XYZ',
    brand: 'Toyota',
    model: 'Innova Zenix',
    vehicle_type: 'MPV',
    color: 'Hitam Metalik',
    notes: 'Velg warna gunmetal, jangan semir bagian tapak ban',
    created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'v-2',
    customer_id: 'c-maya',
    plate_number: 'B 5678 GHI',
    brand: 'Honda',
    model: 'HR-V',
    vehicle_type: 'SUV',
    color: 'Putih Pearl',
    notes: 'Ada parfum gantung di spion tengah, hati-hati saat lap kaca dalam',
    created_at: new Date(Date.now() - 40 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'v-3',
    customer_id: 'c-bima',
    plate_number: 'B 2468 BMA',
    brand: 'Mitsubishi',
    model: 'Pajero Sport',
    vehicle_type: 'SUV',
    color: 'Abu-Abu Metalik',
    notes: 'Lumpur bawah kolong tebal sehabis touring',
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'v-4',
    customer_id: 'c-kevin',
    plate_number: 'B 8888 RAD',
    brand: 'Hyundai',
    model: 'Ioniq 5',
    vehicle_type: 'Electric Vehicle (EV)',
    color: 'Gravity Gold Matte',
    notes: 'Cat Matte / Doff — Gunakan sampo netral khusus cat doff tanpa wax',
    created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const SEED_ORDERS: Order[] = [
  {
    id: 'ord-101',
    invoice_number: 'INV-20260830-001',
    customer_id: 'c-andi',
    vehicle_id: 'v-1',
    service_id: 's-premium',
    cashier_id: 'p-kasir-siti',
    helper_id: 'p-helper-ahmad',
    status: 'cuci',
    progress_percentage: 45,
    subtotal: 75000,
    discount: 0,
    total: 75000,
    paid_amount: 75000,
    remaining_amount: 0,
    payment_status: 'lunas',
    notes: 'Cuci bersih sebelum perjalanan luar kota besok',
    created_at: new Date(Date.now() - 45 * 60000).toISOString(),
    updated_at: new Date(Date.now() - 10 * 60000).toISOString(),
  },
  {
    id: 'ord-102',
    invoice_number: 'INV-20260830-002',
    customer_id: 'c-maya',
    vehicle_id: 'v-2',
    service_id: 's-reguler',
    cashier_id: 'p-kasir-rina',
    helper_id: 'p-helper-rizal',
    status: 'finishing',
    progress_percentage: 80,
    subtotal: 40000,
    discount: 0,
    total: 40000,
    paid_amount: 40000,
    remaining_amount: 0,
    payment_status: 'lunas',
    notes: 'Tolong semir ban rata luar dalam',
    created_at: new Date(Date.now() - 75 * 60000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 60000).toISOString(),
  },
  {
    id: 'ord-103',
    invoice_number: 'INV-20260830-003',
    customer_id: 'c-bima',
    vehicle_id: 'v-3',
    service_id: 's-detailing',
    cashier_id: 'p-kasir-siti',
    helper_id: 'p-helper-fikri',
    status: 'persiapan',
    progress_percentage: 20,
    subtotal: 350000,
    discount: 50000,
    total: 300000,
    paid_amount: 150000,
    remaining_amount: 150000,
    payment_status: 'dp',
    notes: 'Poles bodi baret halus + engine bay',
    created_at: new Date(Date.now() - 120 * 60000).toISOString(),
    updated_at: new Date(Date.now() - 30 * 60000).toISOString(),
  },
  {
    id: 'ord-104',
    invoice_number: 'INV-20260830-004',
    customer_id: 'c-kevin',
    vehicle_id: 'v-4',
    service_id: 's-salon',
    cashier_id: 'p-kasir-siti',
    helper_id: 'p-helper-deni',
    status: 'selesai',
    progress_percentage: 100,
    subtotal: 550000,
    discount: 0,
    total: 550000,
    paid_amount: 550000,
    remaining_amount: 0,
    payment_status: 'lunas',
    notes: 'Coating EV siap dipamerkan di booth',
    created_at: new Date(Date.now() - 240 * 60000).toISOString(),
    updated_at: new Date(Date.now() - 20 * 60000).toISOString(),
    completed_at: new Date(Date.now() - 20 * 60000).toISOString(),
  },
];

export const SEED_PAYMENTS: Payment[] = [
  {
    id: 'pay-1',
    order_id: 'ord-101',
    amount: 75000,
    payment_method: 'qris',
    payment_status: 'lunas',
    paid_at: new Date(Date.now() - 45 * 60000).toISOString(),
    created_by: 'p-kasir-siti',
  },
  {
    id: 'pay-2',
    order_id: 'ord-102',
    amount: 40000,
    payment_method: 'cash',
    payment_status: 'lunas',
    paid_at: new Date(Date.now() - 75 * 60000).toISOString(),
    created_by: 'p-kasir-rina',
  },
  {
    id: 'pay-3',
    order_id: 'ord-103',
    amount: 150000,
    payment_method: 'transfer',
    payment_status: 'dp',
    paid_at: new Date(Date.now() - 120 * 60000).toISOString(),
    created_by: 'p-kasir-siti',
  },
  {
    id: 'pay-4',
    order_id: 'ord-104',
    amount: 550000,
    payment_method: 'transfer',
    payment_status: 'lunas',
    paid_at: new Date(Date.now() - 240 * 60000).toISOString(),
    created_by: 'p-kasir-siti',
  },
];

export const SEED_EXPENSES: Expense[] = [
  {
    id: 'exp-1',
    category_id: 'c-chem',
    title: 'Pembelian Sabun Snow Wash 20L & Semir Ban',
    description: 'Restock sampo carwash berbusa tebal & semir ban silikon 2 jerigen.',
    amount: 320000,
    expense_date: new Date().toISOString().split('T')[0],
    created_at: new Date(Date.now() - 5 * 3600000).toISOString(),
    created_by: 'p-fin-hendra',
  },
  {
    id: 'exp-2',
    category_id: 'c-tools',
    title: 'Pembelian 1 Lusin Lap Microfiber Edgeless 40x40',
    description: 'Lap halus khusus poles cat bodi mobil & kaca.',
    amount: 180000,
    expense_date: new Date().toISOString().split('T')[0],
    created_at: new Date(Date.now() - 6 * 3600000).toISOString(),
    created_by: 'p-fin-hendra',
  },
];

export const SEED_BONUSES: EmployeeBonus[] = [
  {
    id: 'bon-1',
    employee_id: 'p-helper-ahmad',
    order_id: 'ord-101',
    amount: 10000,
    status: 'pending',
    bonus_date: new Date().toISOString().split('T')[0],
    created_at: new Date().toISOString(),
  },
  {
    id: 'bon-2',
    employee_id: 'p-helper-rizal',
    order_id: 'ord-102',
    amount: 5000,
    status: 'pending',
    bonus_date: new Date().toISOString().split('T')[0],
    created_at: new Date().toISOString(),
  },
  {
    id: 'bon-3',
    employee_id: 'p-helper-deni',
    order_id: 'ord-104',
    amount: 50000,
    status: 'paid',
    bonus_date: new Date().toISOString().split('T')[0],
    created_at: new Date().toISOString(),
  },
];

export const SEED_PHOTOS: VehiclePhoto[] = [
  {
    id: 'ph-1',
    order_id: 'ord-101',
    type: 'before',
    image_url: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800&auto=format&fit=crop&q=80',
    uploaded_by: 'p-helper-ahmad',
    created_at: new Date(Date.now() - 40 * 60000).toISOString(),
  },
  {
    id: 'ph-2',
    order_id: 'ord-104',
    type: 'before',
    image_url: 'https://images.unsplash.com/photo-1617788138017-80ad40651399?w=800&auto=format&fit=crop&q=80',
    uploaded_by: 'p-helper-deni',
    created_at: new Date(Date.now() - 230 * 60000).toISOString(),
  },
  {
    id: 'ph-3',
    order_id: 'ord-104',
    type: 'after',
    image_url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&auto=format&fit=crop&q=80',
    uploaded_by: 'p-helper-deni',
    created_at: new Date(Date.now() - 25 * 60000).toISOString(),
  },
];

/**
 * Initializes database with default data if empty
 */
export const initLocalDatabase = async (): Promise<void> => {
  try {
    const profileCount = await db.profiles.count();
    if (profileCount === 0) {
      await db.profiles.bulkAdd(SEED_PROFILES);
      await db.services.bulkAdd(SEED_SERVICES);
      await db.expense_categories.bulkAdd(SEED_EXPENSE_CATEGORIES);
      await db.rewards.bulkAdd(SEED_REWARDS);
      await db.customers.bulkAdd(SEED_CUSTOMERS);
      await db.vehicles.bulkAdd(SEED_VEHICLES);
      await db.orders.bulkAdd(SEED_ORDERS);
      await db.payments.bulkAdd(SEED_PAYMENTS);
      await db.expenses.bulkAdd(SEED_EXPENSES);
      await db.employee_bonuses.bulkAdd(SEED_BONUSES);
      await db.vehicle_photos.bulkAdd(SEED_PHOTOS);

      // Seed initial user settings
      const defaultSettings: UserSettings[] = SEED_PROFILES.map((p) => ({
        id: `set-${p.id}`,
        user_id: p.id,
        theme: 'dark',
        notifications_enabled: true,
        sound_enabled: true,
        language: 'id',
        updated_at: new Date().toISOString(),
      }));
      await db.user_settings.bulkAdd(defaultSettings);

      await db.app_settings.put({
        key: 'last_init_date',
        value: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }
  } catch (err) {
    console.error('Database initialization error:', err);
  }
};
