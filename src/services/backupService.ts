import * as XLSX from 'xlsx';
import { db, initLocalDatabase, SEED_PROFILES, SEED_SERVICES, SEED_EXPENSE_CATEGORIES, SEED_REWARDS, SEED_CUSTOMERS, SEED_VEHICLES } from '../lib/db';
import { formatDate } from '../utils/format';
import { ROLE_LABELS } from '../contexts/AuthContext';
import { UserSettings } from '../types';

export interface DatabaseStats {
  profilesCount: number;
  customersCount: number;
  vehiclesCount: number;
  servicesCount: number;
  ordersCount: number;
  paymentsCount: number;
  expensesCount: number;
  bonusesCount: number;
  rewardsCount: number;
  photosCount: number;
  lastBackupDate?: string;
}

export interface BackupDataPayload {
  version: number;
  appName: string;
  exportedAt: string;
  tables: {
    profiles: any[];
    user_settings: any[];
    customers: any[];
    vehicles: any[];
    services: any[];
    orders: any[];
    order_progress: any[];
    vehicle_photos: any[];
    payments: any[];
    expense_categories: any[];
    expenses: any[];
    employee_bonuses: any[];
    rewards: any[];
    point_transactions: any[];
    notifications: any[];
    import_history: any[];
    app_settings: any[];
  };
}

export class BackupService {
  /**
   * Returns current count of all records in Dexie
   */
  static async getDatabaseStats(): Promise<DatabaseStats> {
    await initLocalDatabase();
    const lastBackupSetting = await db.app_settings.get('last_backup_date');

    const [
      profilesCount,
      customersCount,
      vehiclesCount,
      servicesCount,
      ordersCount,
      paymentsCount,
      expensesCount,
      bonusesCount,
      rewardsCount,
      photosCount,
    ] = await Promise.all([
      db.profiles.count(),
      db.customers.count(),
      db.vehicles.count(),
      db.services.count(),
      db.orders.count(),
      db.payments.count(),
      db.expenses.count(),
      db.employee_bonuses.count(),
      db.rewards.count(),
      db.vehicle_photos.count(),
    ]);

    return {
      profilesCount,
      customersCount,
      vehiclesCount,
      servicesCount,
      ordersCount,
      paymentsCount,
      expensesCount,
      bonusesCount,
      rewardsCount,
      photosCount,
      lastBackupDate: lastBackupSetting?.value,
    };
  }

  /**
   * Generates and downloads a complete JSON backup file of all IndexedDB tables.
   * NOTE: For local security, credentials (password_hash / pin_hash) are strictly stripped.
   */
  static async exportFullJsonBackup(): Promise<BackupDataPayload> {
    await initLocalDatabase();
    const now = new Date().toISOString();
    const dateStr = now.replace(/[:.]/g, '-');

    const [
      profiles,
      user_settings,
      customers,
      vehicles,
      services,
      orders,
      order_progress,
      vehicle_photos,
      payments,
      expense_categories,
      expenses,
      employee_bonuses,
      rewards,
      point_transactions,
      notifications,
      import_history,
      app_settings,
    ] = await Promise.all([
      db.profiles.toArray(),
      db.user_settings.toArray(),
      db.customers.toArray(),
      db.vehicles.toArray(),
      db.services.toArray(),
      db.orders.toArray(),
      db.order_progress.toArray(),
      db.vehicle_photos.toArray(),
      db.payments.toArray(),
      db.expense_categories.toArray(),
      db.expenses.toArray(),
      db.employee_bonuses.toArray(),
      db.rewards.toArray(),
      db.point_transactions.toArray(),
      db.notifications.toArray(),
      db.import_history.toArray(),
      db.app_settings.toArray(),
    ]);

    // Sanitize sensitive credentials from profiles backup
    const sanitizedProfiles = profiles.map((p) => {
      const { password_hash, pin_hash, ...safeProfile } = p;
      return safeProfile;
    });

    const backupPayload: BackupDataPayload = {
      version: 1,
      appName: 'RADIANCE CARWASH & AUTODETAILING',
      exportedAt: now,
      tables: {
        profiles: sanitizedProfiles,
        user_settings,
        customers,
        vehicles,
        services,
        orders,
        order_progress,
        vehicle_photos,
        payments,
        expense_categories,
        expenses,
        employee_bonuses,
        rewards,
        point_transactions,
        notifications,
        import_history,
        app_settings,
      },
    };

    // Save last backup timestamp
    await db.app_settings.put({
      key: 'last_backup_date',
      value: now,
      updated_at: now,
    });

    // Trigger browser download
    const blob = new Blob([JSON.stringify(backupPayload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Radiance_Full_Backup_${dateStr}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    return backupPayload;
  }

  /**
   * Parses and validates a JSON backup file before restoring
   */
  static async validateJsonBackup(
    file: File
  ): Promise<{ isValid: boolean; payload?: BackupDataPayload; summary?: Record<string, number>; error?: string }> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          const parsed = JSON.parse(content) as BackupDataPayload;

          if (!parsed.tables || typeof parsed.tables !== 'object') {
            resolve({ isValid: false, error: 'Format file backup tidak valid: struktur tabel tidak ditemukan.' });
            return;
          }

          const summary: Record<string, number> = {};
          let totalRecords = 0;

          Object.keys(parsed.tables).forEach((tableName) => {
            const arr = (parsed.tables as any)[tableName];
            if (Array.isArray(arr)) {
              summary[tableName] = arr.length;
              totalRecords += arr.length;
            }
          });

          if (totalRecords === 0) {
            resolve({ isValid: false, error: 'File backup kosong atau tidak berisi data yang dapat dipulihkan.' });
            return;
          }

          resolve({ isValid: true, payload: parsed, summary });
        } catch (err: any) {
          resolve({ isValid: false, error: `Gagal membaca file JSON: ${err.message}` });
        }
      };
      reader.onerror = () => resolve({ isValid: false, error: 'Gagal membaca file backup.' });
      reader.readAsText(file);
    });
  }

  /**
   * Restores all tables from validated backup payload
   */
  static async restoreFullJsonBackup(payload: BackupDataPayload): Promise<{ success: boolean; message: string }> {
    await initLocalDatabase();

    const t = payload.tables;

    await db.transaction(
      'rw',
      [
        db.profiles,
        db.user_settings,
        db.customers,
        db.vehicles,
        db.services,
        db.orders,
        db.order_progress,
        db.vehicle_photos,
        db.payments,
        db.expense_categories,
        db.expenses,
        db.employee_bonuses,
        db.rewards,
        db.point_transactions,
        db.notifications,
        db.import_history,
        db.app_settings,
      ],
      async () => {
        // Clear all tables first
        await Promise.all([
          db.profiles.clear(),
          db.user_settings.clear(),
          db.customers.clear(),
          db.vehicles.clear(),
          db.services.clear(),
          db.orders.clear(),
          db.order_progress.clear(),
          db.vehicle_photos.clear(),
          db.payments.clear(),
          db.expense_categories.clear(),
          db.expenses.clear(),
          db.employee_bonuses.clear(),
          db.rewards.clear(),
          db.point_transactions.clear(),
          db.notifications.clear(),
          db.import_history.clear(),
          db.app_settings.clear(),
        ]);

        // Bulk insert restored data
        if (t.profiles?.length) await db.profiles.bulkAdd(t.profiles);
        if (t.user_settings?.length) await db.user_settings.bulkAdd(t.user_settings);
        if (t.customers?.length) await db.customers.bulkAdd(t.customers);
        if (t.vehicles?.length) await db.vehicles.bulkAdd(t.vehicles);
        if (t.services?.length) await db.services.bulkAdd(t.services);
        if (t.orders?.length) await db.orders.bulkAdd(t.orders);
        if (t.order_progress?.length) await db.order_progress.bulkAdd(t.order_progress);
        if (t.vehicle_photos?.length) await db.vehicle_photos.bulkAdd(t.vehicle_photos);
        if (t.payments?.length) await db.payments.bulkAdd(t.payments);
        if (t.expense_categories?.length) await db.expense_categories.bulkAdd(t.expense_categories);
        if (t.expenses?.length) await db.expenses.bulkAdd(t.expenses);
        if (t.employee_bonuses?.length) await db.employee_bonuses.bulkAdd(t.employee_bonuses);
        if (t.rewards?.length) await db.rewards.bulkAdd(t.rewards);
        if (t.point_transactions?.length) await db.point_transactions.bulkAdd(t.point_transactions);
        if (t.notifications?.length) await db.notifications.bulkAdd(t.notifications);
        if (t.import_history?.length) await db.import_history.bulkAdd(t.import_history);
        if (t.app_settings?.length) await db.app_settings.bulkAdd(t.app_settings);

        await db.app_settings.put({
          key: 'last_restore_date',
          value: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }
    );

    return {
      success: true,
      message: 'Database berhasil dipulihkan secara penuh (Full Restore).',
    };
  }

  /**
   * Resets all tables to clean initial seed data or empty
   */
  static async resetDatabaseToFactory(resetToSeed = true): Promise<void> {
    await db.transaction(
      'rw',
      [
        db.profiles,
        db.user_settings,
        db.customers,
        db.vehicles,
        db.services,
        db.orders,
        db.order_progress,
        db.vehicle_photos,
        db.payments,
        db.expense_categories,
        db.expenses,
        db.employee_bonuses,
        db.rewards,
        db.point_transactions,
        db.notifications,
        db.import_history,
        db.app_settings,
      ],
      async () => {
        await Promise.all([
          db.profiles.clear(),
          db.user_settings.clear(),
          db.customers.clear(),
          db.vehicles.clear(),
          db.services.clear(),
          db.orders.clear(),
          db.order_progress.clear(),
          db.vehicle_photos.clear(),
          db.payments.clear(),
          db.expense_categories.clear(),
          db.expenses.clear(),
          db.employee_bonuses.clear(),
          db.rewards.clear(),
          db.point_transactions.clear(),
          db.notifications.clear(),
          db.import_history.clear(),
          db.app_settings.clear(),
        ]);

        if (resetToSeed) {
          await db.profiles.bulkAdd(SEED_PROFILES);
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
          await db.services.bulkAdd(SEED_SERVICES);
          await db.expense_categories.bulkAdd(SEED_EXPENSE_CATEGORIES);
          await db.rewards.bulkAdd(SEED_REWARDS);
          await db.customers.bulkAdd(SEED_CUSTOMERS);
          await db.vehicles.bulkAdd(SEED_VEHICLES);
        }
      }
    );
  }

  /**
   * Exports an all-in-one multi-sheet Excel file containing all tables
   * NOTE: User credentials (passwords, PINs, hashes) are strictly omitted.
   */
  static async exportComprehensiveExcelBackup(): Promise<void> {
    await initLocalDatabase();
    const wb = XLSX.utils.book_new();
    const dateStr = new Date().toISOString().split('T')[0];

    const [profiles, customers, vehicles, orders, payments, expenses, bonuses, services] = await Promise.all([
      db.profiles.toArray(),
      db.customers.toArray(),
      db.vehicles.toArray(),
      db.orders.toArray(),
      db.payments.toArray(),
      db.expenses.toArray(),
      db.employee_bonuses.toArray(),
      db.services.toArray(),
    ]);

    // 1. Sheet User Sistem (No passwords/PINs)
    const userSheetData = profiles.map((p) => ({
      'ID User': p.id,
      'Nama Lengkap': p.name,
      'Role': ROLE_LABELS[p.role] || p.role,
      'Nomor WhatsApp': p.phone,
      'Email': p.email || '-',
      'Username': p.username || '-',
      'Alamat': p.address || '-',
      'Bio / Catatan': p.bio || '-',
      'Status': p.status === 'active' ? 'Aktif' : 'Nonaktif',
      'Tanggal Dibuat': formatDate(p.created_at),
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(userSheetData), 'User Sistem');

    // 2. Sheet Pelanggan
    const customerSheetData = customers.map((c) => ({
      'ID': c.id,
      'Nama Pelanggan': c.name,
      'Nomor WhatsApp': c.phone,
      'Email': c.email || '-',
      'Alamat': c.address || '-',
      'Poin': c.points,
      'Total Kunjungan': c.total_visits,
      'Total Pengeluaran (Rp)': c.total_spending,
      'Status': c.status,
      'Tanggal Terdaftar': formatDate(c.created_at),
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(customerSheetData), 'Pelanggan');

    // 3. Sheet Kendaraan
    const vehicleSheetData = vehicles.map((v) => ({
      'ID': v.id,
      'Customer ID': v.customer_id,
      'Plat Nomor': v.plate_number,
      'Merk': v.brand,
      'Model': v.model,
      'Kategori': v.vehicle_type,
      'Warna': v.color || '-',
      'Catatan': v.notes || '-',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(vehicleSheetData), 'Kendaraan');

    // 4. Sheet Orders
    const orderSheetData = orders.map((o) => ({
      'No Invoice': o.invoice_number,
      'Customer ID': o.customer_id,
      'Vehicle ID': o.vehicle_id,
      'Service ID': o.service_id,
      'Status': o.status,
      'Total (Rp)': o.total,
      'Dibayar (Rp)': o.paid_amount,
      'Status Bayar': o.payment_status,
      'Tanggal': formatDate(o.created_at),
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(orderSheetData), 'Orders');

    // 5. Sheet Payments
    const paymentSheetData = payments.map((p) => ({
      'ID': p.id,
      'Order ID': p.order_id,
      'Nominal (Rp)': p.amount,
      'Metode': p.payment_method,
      'Status': p.payment_status,
      'Tanggal': formatDate(p.paid_at),
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(paymentSheetData), 'Pembayaran');

    // 6. Sheet Expenses
    const expenseSheetData = expenses.map((e) => ({
      'ID': e.id,
      'Kategori ID': e.category_id,
      'Judul / Deskripsi': e.title || e.description,
      'Nominal (Rp)': e.amount,
      'Tanggal': formatDate(e.expense_date),
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(expenseSheetData), 'Pengeluaran');

    // 7. Sheet Bonuses
    const bonusSheetData = bonuses.map((b) => ({
      'ID': b.id,
      'Employee ID': b.employee_id,
      'Order ID': b.order_id,
      'Nominal (Rp)': b.amount,
      'Status': b.status,
      'Tanggal': formatDate(b.bonus_date),
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(bonusSheetData), 'Bonus');

    // 8. Sheet Services
    const serviceSheetData = services.map((s) => ({
      'ID': s.id,
      'Nama Layanan': s.name,
      'Harga (Rp)': s.price,
      'Bonus Helper (Rp)': s.helper_bonus,
      'Poin': s.points,
      'Status': s.status,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(serviceSheetData), 'Layanan');

    XLSX.writeFile(wb, `Radiance_Complete_Data_Backup_${dateStr}.xlsx`);
  }
}
