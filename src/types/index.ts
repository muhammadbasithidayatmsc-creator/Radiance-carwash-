export type UserRole =
  | 'super_admin'
  | 'admin_operasional'
  | 'admin_keuangan'
  | 'kasir'
  | 'helper';

export type OrderStatus =
  | 'menunggu'
  | 'kendaraan_masuk'
  | 'before_photo'
  | 'persiapan'
  | 'cuci'
  | 'bilas'
  | 'vacuum'
  | 'finishing'
  | 'after_photo'
  | 'quality_check'
  | 'selesai'
  | 'diambil_customer'
  | 'dibatalkan';

export type PaymentMethod = 'cash' | 'transfer' | 'qris' | 'debit' | 'ewallet';
export type PaymentStatus = 'lunas' | 'dp' | 'belum_bayar';

export interface Profile {
  id: string;
  name: string;
  phone: string;
  email?: string;
  username?: string;
  address?: string;
  bio?: string;
  role: UserRole;
  avatar_url?: string;
  password_hash?: string;
  pin_hash?: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  id: string;
  user_id: string;
  theme: 'dark' | 'dim' | 'contrast';
  notifications_enabled: boolean;
  sound_enabled: boolean;
  language: 'id' | 'en';
  updated_at: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  points: number;
  total_visits: number;
  total_spending: number;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
  vehicles?: Vehicle[];
}

export interface Vehicle {
  id: string;
  customer_id: string;
  plate_number: string;
  brand: string;
  model: string;
  vehicle_type: string; // Mobil, SUV, Sedan, MPV, Motor, etc.
  color?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  customer?: any;
}

export const BUSINESS_INFO = {
  name: 'Radiance Carwash & Autodetailing',
  owner: 'Kevin',
  phone: '0821-7118-8865',
  whatsapp: '0821-7118-8865',
  instagram: '@radiancedetailingplg',
  address: 'Simpang Flyover Sekip, Jl. Sosial No. 66 / Jln Yayasan 1 Lemabang, Palembang',
  tagline: 'Your Ride Our Pride – Mobil Bersih, Nyaman, & Terawat',
};

export const SERVICE_CATEGORIES = [
  'PAKET CUCIAN MOBIL',
  'PAKET SALON MOBIL & INTERIOR',
  'PAKET POLES BODY',
  'PAKET UNDERCARRIAGE & ANTI KARAT',
  'PAKET NANO COATING LAMINATING',
] as const;

export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number] | string;

export interface ServiceStage {
  key: string;
  label: string;
  order: number;
}

export interface Service {
  id: string;
  name: string;
  category: ServiceCategory;
  price: number;
  description: string;
  category_note?: string;
  bonus_helper: number;
  helper_bonus?: number; // fallback alias
  duration_minutes?: number;
  duration_days?: string;
  durability?: string;
  insurance?: string;
  benefits?: string[];
  pickup_delivery_included?: boolean;
  points: number;
  stages?: string[] | ServiceStage[];
  status: 'active' | 'inactive';
  sort_order?: number;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  service_id: string;
  service_name: string;
  service_category?: string;
  service_price: number;
  service_description?: string;
  quantity: number;
  subtotal: number;
  helper_bonus?: number;
  benefits?: string[];
}

export interface Order {
  id: string;
  invoice_number: string;
  customer_id: string;
  vehicle_id: string;
  service_id: string;
  items?: OrderItem[];
  cashier_id?: string;
  helper_id?: string;
  status: OrderStatus;
  progress_percentage: number;
  subtotal: number;
  discount: number;
  total: number;
  paid_amount: number;
  remaining_amount: number;
  payment_status: PaymentStatus;
  notes?: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;

  // Joined relations
  customer?: Customer;
  vehicle?: Vehicle;
  service?: Service;
  cashier?: Profile;
  helper?: Profile;
  payments?: Payment[];
  photos?: VehiclePhoto[];
  progress_logs?: OrderProgress[];
  bonus?: EmployeeBonus;
}

export interface OrderProgress {
  id: string;
  order_id: string;
  status: OrderStatus;
  percentage: number;
  note?: string;
  updated_by?: string;
  created_at: string;
  updater?: Profile;
}

export interface VehiclePhoto {
  id: string;
  order_id: string;
  image_url: string;
  photo_url?: string;
  type?: 'before' | 'after' | 'process';
  stage?: 'before' | 'process' | 'after';
  notes?: string;
  uploaded_by?: string;
  created_at: string;
  uploader?: Profile;
}

export interface Payment {
  id: string;
  order_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  paid_at: string;
  created_by?: string;
  notes?: string;
  creator?: Profile;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  status: 'active' | 'inactive';
  created_at: string;
}

export interface Expense {
  id: string;
  category_id?: string;
  title?: string;
  description: string;
  amount: number;
  expense_date: string;
  proof_url?: string;
  receipt_url?: string;
  created_by?: string;
  notes?: string;
  created_at: string;
  category?: ExpenseCategory;
  creator?: Profile;
}

export interface EmployeeBonus {
  id: string;
  employee_id: string;
  order_id: string;
  amount: number;
  status: 'pending' | 'paid' | 'cancelled';
  bonus_date: string;
  created_at: string;
  employee?: Profile;
  order?: Order;
}

export interface Reward {
  id: string;
  name: string;
  description: string;
  points_required?: number;
  points_cost?: number;
  stock?: number;
  is_active?: boolean;
  status: 'active' | 'inactive';
  created_at: string;
}

export interface PointTransaction {
  id: string;
  customer_id: string;
  order_id?: string;
  points: number;
  transaction_type: 'earned' | 'redeemed' | 'adjustment';
  description: string;
  created_at: string;
}

export interface ImportHistoryItem {
  id: string;
  file_name: string;
  total_rows: number;
  new_records: number;
  updated_records: number;
  duplicate_records: number;
  error_records: number;
  imported_by?: string;
  imported_by_name?: string;
  created_at: string;
  status: 'success' | 'partial' | 'failed';
  notes?: string;
}

export type TargetCustomerField =
  | 'name'
  | 'phone'
  | 'email'
  | 'address'
  | 'plate_number'
  | 'brand'
  | 'model'
  | 'vehicle_type'
  | 'color'
  | 'points'
  | 'notes'
  | 'ignore';

export interface ExcelColumnMapping {
  excelColumn: string;
  targetField: TargetCustomerField;
  sampleValue?: string;
}

export interface ExcelTemplateConfig {
  templateName: string;
  sheetName?: string;
  headers: string[];
  mappings: Record<string, TargetCustomerField>;
  updated_at: string;
  saved_by?: string;
}

export interface CustomerImportRow {
  rowNumber: number;
  rawRow: any;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  plate_number?: string;
  brand?: string;
  model?: string;
  vehicle_type?: string;
  color?: string;
  points?: number;
  notes?: string;
  isValid: boolean;
  validationStatus: 'valid' | 'warning' | 'error';
  actionType: 'insert' | 'update' | 'skip';
  existingCustomerId?: string;
  existingCustomerName?: string;
  isDuplicateInFile?: boolean;
  duplicateOccurrence?: number;
  errorMessages: string[];
  warningMessages: string[];
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'order' | 'progress' | 'payment' | 'bonus' | 'info';
  is_read: boolean;
  created_at: string;
}

export interface DashboardStats {
  todayOrdersCount: number;
  inProgressCount: number;
  completedTodayCount: number;
  todayRevenue: number;
  todayBonus: number;
  todayExpenses: number;
  monthRevenue: number;
  monthExpenses: number;
  monthBonus: number;
  netProfit: number;
}
