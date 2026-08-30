-- ============================================================================
-- RADIANCE CARWASH & AUTODETAILING - SUPABASE POSTGRESQL SCHEMA MIGRATION
-- Owner: Kevin | WhatsApp: 081274208301
-- ============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. ENUMS & DOMAINS
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM (
        'super_admin',
        'admin_operasional',
        'admin_keuangan',
        'kasir',
        'helper',
        'customer'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE order_status AS ENUM (
        'menunggu',
        'kendaraan_masuk',
        'before_photo',
        'persiapan',
        'cuci',
        'bilas',
        'vacuum',
        'finishing',
        'after_photo',
        'quality_check',
        'selesai',
        'diambil_customer',
        'dibatalkan'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_method_enum AS ENUM (
        'cash',
        'transfer',
        'qris',
        'debit',
        'ewallet'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_status_enum AS ENUM (
        'lunas',
        'dp',
        'belum_bayar'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. PROFILES TABLE (Linked with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT UNIQUE,
    role user_role NOT NULL DEFAULT 'customer',
    avatar_url TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. CUSTOMERS TABLE
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    email TEXT,
    address TEXT,
    points INTEGER NOT NULL DEFAULT 0,
    total_visits INTEGER NOT NULL DEFAULT 0,
    total_spending NUMERIC(14,2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. VEHICLES TABLE
CREATE TABLE IF NOT EXISTS public.vehicles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
    plate_number TEXT NOT NULL,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    vehicle_type TEXT NOT NULL DEFAULT 'Mobil',
    color TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. SERVICES TABLE
CREATE TABLE IF NOT EXISTS public.services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    price NUMERIC(12,2) NOT NULL,
    points INTEGER NOT NULL DEFAULT 10,
    stages JSONB NOT NULL DEFAULT '["Kendaraan Masuk", "Before Photo", "Persiapan", "Cuci", "Bilas", "Vacuum", "Finishing", "After Photo", "Quality Check", "Selesai"]'::jsonb,
    helper_bonus NUMERIC(12,2) NOT NULL DEFAULT 5000,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_number TEXT NOT NULL UNIQUE,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
    vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
    service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE RESTRICT,
    cashier_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    helper_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    status order_status NOT NULL DEFAULT 'menunggu',
    progress_percentage INTEGER NOT NULL DEFAULT 0,
    subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
    discount NUMERIC(12,2) NOT NULL DEFAULT 0,
    total NUMERIC(12,2) NOT NULL DEFAULT 0,
    paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    remaining_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    payment_status payment_status_enum NOT NULL DEFAULT 'belum_bayar',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    completed_at TIMESTAMPTZ
);

-- 8. ORDER_PROGRESS TABLE
CREATE TABLE IF NOT EXISTS public.order_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    status order_status NOT NULL,
    percentage INTEGER NOT NULL,
    note TEXT,
    updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. VEHICLE_PHOTOS TABLE
CREATE TABLE IF NOT EXISTS public.vehicle_photos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('before', 'after')),
    image_url TEXT NOT NULL,
    uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. PAYMENTS TABLE
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    amount NUMERIC(12,2) NOT NULL,
    payment_method payment_method_enum NOT NULL DEFAULT 'cash',
    payment_status payment_status_enum NOT NULL DEFAULT 'lunas',
    paid_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    notes TEXT
);

-- 11. EXPENSE_CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS public.expense_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. EXPENSES TABLE
CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id UUID REFERENCES public.expense_categories(id) ON DELETE SET NULL,
    description TEXT NOT NULL,
    amount NUMERIC(12,2) NOT NULL,
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    proof_url TEXT,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 13. EMPLOYEE_BONUSES TABLE
CREATE TABLE IF NOT EXISTS public.employee_bonuses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    amount NUMERIC(12,2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled')),
    bonus_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 14. REWARDS TABLE
CREATE TABLE IF NOT EXISTS public.rewards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    points_required INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 15. POINT_TRANSACTIONS TABLE
CREATE TABLE IF NOT EXISTS public.point_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    points INTEGER NOT NULL,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('earned', 'redeemed', 'adjustment')),
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 16. NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'info',
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers(phone);
CREATE INDEX IF NOT EXISTS idx_vehicles_plate ON public.vehicles(plate_number);
CREATE INDEX IF NOT EXISTS idx_vehicles_customer ON public.vehicles(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_helper ON public.orders(helper_id);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON public.expenses(expense_date);

-- ============================================================================
-- STORAGE BUCKETS (vehicle-photos & expense-proofs)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES 
    ('vehicle-photos', 'vehicle-photos', true),
    ('expense-proofs', 'expense-proofs', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Storage Policies
CREATE POLICY "Public vehicle photos access" ON storage.objects
    FOR SELECT USING (bucket_id = 'vehicle-photos');

CREATE POLICY "Authenticated users can upload vehicle photos" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'vehicle-photos');

CREATE POLICY "Public expense proofs access" ON storage.objects
    FOR SELECT USING (bucket_id = 'expense-proofs');

CREATE POLICY "Staff can upload expense proofs" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'expense-proofs');

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_bonuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.point_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Helper functions to get current user role
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS user_role AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Profiles Policies
CREATE POLICY "Users can view all profiles" ON public.profiles
    FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Super admin has full control on profiles" ON public.profiles
    FOR ALL USING (public.get_current_user_role() = 'super_admin');

-- Customers Policies
CREATE POLICY "Staff can view all customers" ON public.customers
    FOR SELECT USING (
        public.get_current_user_role() IN ('super_admin', 'admin_operasional', 'admin_keuangan', 'kasir', 'helper')
        OR phone = (SELECT phone FROM public.profiles WHERE id = auth.uid())
    );

CREATE POLICY "Staff can insert/update customers" ON public.customers
    FOR ALL USING (
        public.get_current_user_role() IN ('super_admin', 'admin_operasional', 'admin_keuangan', 'kasir')
    );

-- Vehicles Policies
CREATE POLICY "View vehicles policy" ON public.vehicles
    FOR SELECT USING (
        public.get_current_user_role() IN ('super_admin', 'admin_operasional', 'admin_keuangan', 'kasir', 'helper')
        OR customer_id IN (
            SELECT c.id FROM public.customers c 
            JOIN public.profiles p ON p.phone = c.phone 
            WHERE p.id = auth.uid()
        )
    );

CREATE POLICY "Staff can manage vehicles" ON public.vehicles
    FOR ALL USING (
        public.get_current_user_role() IN ('super_admin', 'admin_operasional', 'admin_keuangan', 'kasir')
    );

-- Services & Rewards (Public read, Admin write)
CREATE POLICY "Anyone can view active services" ON public.services
    FOR SELECT USING (true);

CREATE POLICY "Admins can manage services" ON public.services
    FOR ALL USING (public.get_current_user_role() IN ('super_admin', 'admin_operasional'));

CREATE POLICY "Anyone can view rewards" ON public.rewards
    FOR SELECT USING (true);

CREATE POLICY "Admins can manage rewards" ON public.rewards
    FOR ALL USING (public.get_current_user_role() IN ('super_admin', 'admin_operasional', 'admin_keuangan'));

-- Orders Policies
CREATE POLICY "Staff and owners can view orders" ON public.orders
    FOR SELECT USING (
        public.get_current_user_role() IN ('super_admin', 'admin_operasional', 'admin_keuangan', 'kasir')
        OR (public.get_current_user_role() = 'helper' AND helper_id = auth.uid())
        OR customer_id IN (
            SELECT c.id FROM public.customers c 
            JOIN public.profiles p ON p.phone = c.phone 
            WHERE p.id = auth.uid()
        )
    );

CREATE POLICY "Cashier and Admins can insert/update orders" ON public.orders
    FOR ALL USING (
        public.get_current_user_role() IN ('super_admin', 'admin_operasional', 'admin_keuangan', 'kasir')
        OR (public.get_current_user_role() = 'helper' AND helper_id = auth.uid())
    );

-- Order Progress & Vehicle Photos
CREATE POLICY "Order progress viewable by related users" ON public.order_progress
    FOR SELECT USING (true);

CREATE POLICY "Staff can insert order progress" ON public.order_progress
    FOR INSERT WITH CHECK (
        public.get_current_user_role() IN ('super_admin', 'admin_operasional', 'kasir', 'helper')
    );

CREATE POLICY "Vehicle photos viewable by related users" ON public.vehicle_photos
    FOR SELECT USING (true);

CREATE POLICY "Helpers and Admins can insert vehicle photos" ON public.vehicle_photos
    FOR INSERT WITH CHECK (
        public.get_current_user_role() IN ('super_admin', 'admin_operasional', 'helper')
    );

-- Payments Policies
CREATE POLICY "Payments viewable by staff" ON public.payments
    FOR SELECT USING (
        public.get_current_user_role() IN ('super_admin', 'admin_keuangan', 'kasir')
    );

CREATE POLICY "Cashier and Finance can insert payments" ON public.payments
    FOR INSERT WITH CHECK (
        public.get_current_user_role() IN ('super_admin', 'admin_keuangan', 'kasir')
    );

-- Expenses Policies
CREATE POLICY "Expenses viewable by finance & super admin" ON public.expenses
    FOR SELECT USING (public.get_current_user_role() IN ('super_admin', 'admin_keuangan'));

CREATE POLICY "Finance & super admin can manage expenses" ON public.expenses
    FOR ALL USING (public.get_current_user_role() IN ('super_admin', 'admin_keuangan'));

CREATE POLICY "Expense categories viewable by finance" ON public.expense_categories
    FOR SELECT USING (true);

CREATE POLICY "Finance can manage expense categories" ON public.expense_categories
    FOR ALL USING (public.get_current_user_role() IN ('super_admin', 'admin_keuangan'));

-- Bonuses Policies
CREATE POLICY "Bonuses viewable by owner or finance" ON public.employee_bonuses
    FOR SELECT USING (
        public.get_current_user_role() IN ('super_admin', 'admin_keuangan', 'admin_operasional')
        OR employee_id = auth.uid()
    );

CREATE POLICY "Finance & Admins can manage bonuses" ON public.employee_bonuses
    FOR ALL USING (public.get_current_user_role() IN ('super_admin', 'admin_keuangan', 'admin_operasional'));

-- Point Transactions
CREATE POLICY "Points viewable by staff or customer" ON public.point_transactions
    FOR SELECT USING (true);

CREATE POLICY "Staff can manage point transactions" ON public.point_transactions
    FOR ALL USING (public.get_current_user_role() IN ('super_admin', 'kasir', 'admin_keuangan'));

-- Notifications
CREATE POLICY "Users can manage own notifications" ON public.notifications
    FOR ALL USING (user_id = auth.uid());

-- ============================================================================
-- SEED DATA
-- ============================================================================

-- Services Seed Data
INSERT INTO public.services (id, name, description, price, points, helper_bonus, stages)
VALUES
    ('a1111111-1111-1111-1111-111111111111', 'Cuci Reguler', 'Pencucian bodi luar bertekanan tinggi, sampo busa snow wash, semir ban & lap microfiber kering.', 40000, 10, 5000, '["Kendaraan Masuk", "Before Photo", "Cuci Snow Wash", "Bilas & Lap Kering", "Semir Ban", "Selesai"]'::jsonb),
    ('a2222222-2222-2222-2222-222222222222', 'Cuci Premium', 'Cuci bodi snow wash, vacuum interior menyeluruh, pembersihan karpet & dashboard dressing, semir ban premium.', 75000, 20, 10000, '["Kendaraan Masuk", "Before Photo", "Cuci Snow Wash", "Bilas", "Vacuum Interior", "Dashboard & Glass Dressing", "After Photo", "Quality Check", "Selesai"]'::jsonb),
    ('a3333333-3333-3333-3333-333333333333', 'Detailing Mobil', 'Full detailing bodi, dekontaminasi cat, claying, poles 2-step menghilangkan swirl mark, engine bay dressing & interior deep cleaning.', 350000, 60, 30000, '["Kendaraan Masuk", "Before Photo", "Degreasing & Engine Bay", "Claying & Decontamination", "Poles Step 1 (Cutting)", "Poles Step 2 (Finishing)", "Interior Deep Clean", "After Photo", "Quality Check", "Selesai"]'::jsonb),
    ('a4444444-4444-4444-4444-444444444444', 'Salon Mobil', 'Paket restorasi lengkap cat, pelapisan nano ceramic coating, pembersihan jamur kaca, pelindung jok kulit & interior anti-bakteri.', 550000, 100, 50000, '["Kendaraan Masuk", "Before Photo", "Claying Cat", "Pembersihan Jamur Kaca", "Poles Paint Correction 3-Step", "Nano Ceramic Coating", "Interior Fogging Anti-Bakteri", "After Photo", "Final Inspection", "Selesai"]'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Expense Categories Seed Data
INSERT INTO public.expense_categories (name)
VALUES
    ('Operasional'),
    ('Chemical'),
    ('Listrik'),
    ('Air'),
    ('Maintenance'),
    ('Peralatan'),
    ('Gaji'),
    ('Bonus'),
    ('Lainnya')
ON CONFLICT (name) DO NOTHING;

-- Rewards Seed Data
INSERT INTO public.rewards (name, description, points_required)
VALUES
    ('Gratis Cuci Reguler', 'Voucher 1x Cuci Reguler bodi luar gratis untuk mobil kesayangan Anda.', 100),
    ('Gratis Cuci Premium + Vacuum', 'Voucher Cuci Premium lengkap interior vacuum & semir ban.', 180),
    ('Diskon Detailing Rp 100.000', 'Potongan langsung Rp 100.000 untuk paket Detailing Mobil.', 250),
    ('Gratis Jamur Kaca Treatment', 'Pembersihan kaca depan mobil dari jamur & water spot membandel.', 300),
    ('Radiance Member Card Exclusive', 'Merchandise eksklusif & diskon 15% setiap kunjungan.', 500)
ON CONFLICT DO NOTHING;
