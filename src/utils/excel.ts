import * as XLSX from 'xlsx';
import {
  Customer,
  Order,
  Payment,
  Expense,
  EmployeeBonus,
  TargetCustomerField,
  ExcelColumnMapping,
  ExcelTemplateConfig,
  CustomerImportRow,
} from '../types';
import { formatDate, formatRupiah } from './format';

const TEMPLATE_STORAGE_KEY = 'radiance_excel_customer_template';

// Default target field descriptions and labels
export const TARGET_FIELD_DEFINITIONS: {
  field: TargetCustomerField;
  label: string;
  required: boolean;
  description: string;
}[] = [
  { field: 'phone', label: 'Nomor Telepon / WhatsApp', required: true, description: 'Kunci unik identifikasi (Unique Key)' },
  { field: 'name', label: 'Nama Pelanggan', required: true, description: 'Nama lengkap pelanggan' },
  { field: 'plate_number', label: 'Plat Nomor Kendaraan', required: false, description: 'Contoh: B 1234 XYZ' },
  { field: 'model', label: 'Model / Tipe Mobil', required: false, description: 'Contoh: Innova, Fortuner, CR-V, Avanza' },
  { field: 'brand', label: 'Merk / Brand Mobil', required: false, description: 'Contoh: Toyota, Honda, Mitsubishi' },
  { field: 'vehicle_type', label: 'Kategori Kendaraan', required: false, description: 'Contoh: MPV, SUV, Sedan, Motor' },
  { field: 'color', label: 'Warna Kendaraan', required: false, description: 'Contoh: Hitam Metalik, Putih, Abu' },
  { field: 'address', label: 'Alamat / Domisili', required: false, description: 'Alamat tempat tinggal / kota' },
  { field: 'email', label: 'Email', required: false, description: 'Alamat email aktif pelanggan' },
  { field: 'points', label: 'Poin Loyalitas', required: false, description: 'Saldo poin awal / tambahan' },
  { field: 'notes', label: 'Catatan Khusus', required: false, description: 'Preferensi cuci / catatan teknis' },
  { field: 'ignore', label: '— Lewati / Jangan Import —', required: false, description: 'Kolom diabaikan' },
];

/**
 * Normalizes phone numbers to standard 62xxx format
 */
export const normalizePhoneNumber = (raw: string | number): string => {
  if (!raw) return '';
  let str = String(raw).trim().replace(/[^\d+]/g, '');
  if (str.startsWith('+')) str = str.substring(1);
  if (str.startsWith('0')) str = '62' + str.substring(1);
  else if (!str.startsWith('62') && str.length >= 8) str = '62' + str;
  return str;
};

/**
 * Auto-detect target database field from Excel header name
 */
export const detectFieldFromHeader = (headerName: string): TargetCustomerField => {
  const h = headerName.trim().toLowerCase();

  // Phone / WhatsApp variations (Highest Priority for Unique Key)
  if (
    /^(no\s*hp|nomor\s*hp|no\.?\s*hp|nomor\s*telepon|no\s*telepon|no\.?\s*telp|nomor\s*telp|whatsapp|no\s*wa|nomor\s*wa|phone|handphone|telp|hp|contact|kontak)$/i.test(h) ||
    h.includes('whatsapp') ||
    h.includes('wa') ||
    h.includes('telepon') ||
    h.includes('phone') ||
    (h.includes('nomor') && (h.includes('hp') || h.includes('telp')))
  ) {
    return 'phone';
  }

  // Name variations
  if (
    /^(nama|nama\s*customer|customer|nama\s*pelanggan|pelanggan|client|name|nama\s*pemilik|pemilik)$/i.test(h) ||
    (h.includes('nama') && !h.includes('mobil') && !h.includes('barang')) ||
    h.includes('customer') ||
    h.includes('pelanggan')
  ) {
    return 'name';
  }

  // Plate number variations
  if (
    /^(plat|plat\s*nomor|no\s*polisi|no\.?\s*polisi|nomor\s*polisi|nopol|no\s*plat|license\s*plate|plate|plat\s*no)$/i.test(h) ||
    h.includes('plat') ||
    h.includes('nopol') ||
    h.includes('polisi')
  ) {
    return 'plate_number';
  }

  // Model variations
  if (
    /^(model|tipe\s*mobil|tipe\s*kendaraan|jenis\s*mobil|mobil|kendaraan|vehicle|car\s*model|tipe)$/i.test(h) ||
    h.includes('model') ||
    (h.includes('tipe') && !h.includes('bayar'))
  ) {
    return 'model';
  }

  // Brand variations
  if (
    /^(brand|merk|merek|make|pabrikan)$/i.test(h) ||
    h.includes('brand') ||
    h.includes('merk') ||
    h.includes('merek')
  ) {
    return 'brand';
  }

  // Vehicle Type variations
  if (/^(jenis\s*kendaraan|kategori\s*kendaraan|vehicle\s*type|golongan)$/i.test(h)) {
    return 'vehicle_type';
  }

  // Color variations
  if (/^(warna|color|warna\s*mobil|warna\s*kendaraan)$/i.test(h) || h.includes('warna') || h.includes('color')) {
    return 'color';
  }

  // Address variations
  if (
    /^(alamat|address|kota|domisili|lokasi|city)$/i.test(h) ||
    h.includes('alamat') ||
    h.includes('address') ||
    h.includes('domisili')
  ) {
    return 'address';
  }

  // Email variations
  if (/^(email|e-mail|mail|surel)$/i.test(h) || h.includes('email') || h.includes('mail')) {
    return 'email';
  }

  // Points variations
  if (/^(poin|point|points|loyalitas|saldo\s*poin)$/i.test(h) || h.includes('poin') || h.includes('point')) {
    return 'points';
  }

  // Notes variations
  if (/^(catatan|keterangan|notes|note|keterangan\s*khusus)$/i.test(h) || h.includes('catatan') || h.includes('keterangan')) {
    return 'notes';
  }

  return 'ignore';
};

/**
 * Step 1: Read raw Excel file structure (sheet names, headers, total rows, preview samples)
 */
export const readExcelStructure = async (
  file: File
): Promise<{
  fileName: string;
  sheetNames: string[];
  selectedSheet: string;
  headers: string[];
  totalRows: number;
  sampleRows: any[][];
  rawRows: any[][];
  columnMappings: ExcelColumnMapping[];
}> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });

        if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
          throw new Error('File Excel tidak memiliki lembar kerja (worksheet).');
        }

        const sheetNames = workbook.SheetNames;
        const selectedSheet = sheetNames[0];
        const worksheet = workbook.Sheets[selectedSheet];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

        if (jsonData.length === 0) {
          throw new Error('Lembar kerja Excel kosong.');
        }

        // Find header row (first non-empty row)
        let headerRowIdx = 0;
        for (let i = 0; i < Math.min(10, jsonData.length); i++) {
          const row = jsonData[i];
          if (row && row.some((c) => c !== undefined && c !== null && String(c).trim() !== '')) {
            headerRowIdx = i;
            break;
          }
        }

        const rawHeaders = jsonData[headerRowIdx] || [];
        const headers = rawHeaders.map((h, i) => (h !== undefined && h !== null ? String(h).trim() : `Kolom_${i + 1}`));
        const rawRows = jsonData.slice(headerRowIdx + 1);

        // Check if saved template exists for matching
        const savedTemplate = getCustomerExcelTemplate();

        const columnMappings: ExcelColumnMapping[] = headers.map((hdr, idx) => {
          let detectedField: TargetCustomerField = 'ignore';

          // First check saved template
          if (savedTemplate && savedTemplate.mappings && savedTemplate.mappings[hdr]) {
            detectedField = savedTemplate.mappings[hdr];
          } else {
            detectedField = detectFieldFromHeader(hdr);
          }

          // Pick sample value from first non-empty row
          let sampleValue = '';
          for (const row of rawRows) {
            if (row && row[idx] !== undefined && row[idx] !== null && String(row[idx]).trim() !== '') {
              sampleValue = String(row[idx]).trim();
              break;
            }
          }

          return {
            excelColumn: hdr,
            targetField: detectedField,
            sampleValue,
          };
        });

        resolve({
          fileName: file.name,
          sheetNames,
          selectedSheet,
          headers,
          totalRows: rawRows.length,
          sampleRows: rawRows.slice(0, 5),
          rawRows,
          columnMappings,
        });
      } catch (err: any) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file Excel'));
    reader.readAsArrayBuffer(file);
  });
};

/**
 * Step 2 & 3: Validate and process raw rows into structured CustomerImportRow items
 */
export const validateAndProcessImportRows = (
  headers: string[],
  rawRows: any[][],
  columnMappings: ExcelColumnMapping[],
  existingCustomers: Customer[],
  duplicateStrategy: 'use_last' | 'use_first' = 'use_last'
): {
  totalRows: number;
  validRowsCount: number;
  warningRowsCount: number;
  errorRowsCount: number;
  newCustomersCount: number;
  updatedCustomersCount: number;
  duplicateInFileCount: number;
  processedRows: CustomerImportRow[];
} => {
  // Build header-to-field lookup map
  const fieldToColIdx: Partial<Record<TargetCustomerField, number>> = {};
  columnMappings.forEach((m) => {
    const colIdx = headers.indexOf(m.excelColumn);
    if (colIdx !== -1 && m.targetField !== 'ignore') {
      fieldToColIdx[m.targetField] = colIdx;
    }
  });

  // Track occurrences of phone numbers in this file
  const phoneOccurrences = new Map<string, number[]>(); // phone -> row indices
  const preParsedRows: {
    rowNumber: number;
    rawRow: any;
    name: string;
    phone: string;
    normalizedPhone: string;
    email?: string;
    address?: string;
    plate_number?: string;
    brand?: string;
    model?: string;
    vehicle_type?: string;
    color?: string;
    points?: number;
    notes?: string;
    errors: string[];
    warnings: string[];
  }[] = [];

  rawRows.forEach((row, idx) => {
    // Skip completely empty rows
    if (!row || row.every((c) => c === undefined || c === null || String(c).trim() === '')) {
      return;
    }

    const rowNumber = idx + 2; // 1-based + 1 for header row
    const errors: string[] = [];
    const warnings: string[] = [];

    const getVal = (f: TargetCustomerField): string => {
      const cIdx = fieldToColIdx[f];
      if (cIdx === undefined || !row[cIdx]) return '';
      return String(row[cIdx]).trim();
    };

    const name = getVal('name');
    const rawPhone = getVal('phone');
    const normalizedPhone = normalizePhoneNumber(rawPhone);
    const email = getVal('email') || undefined;
    const address = getVal('address') || undefined;
    const plate_number = getVal('plate_number') ? getVal('plate_number').toUpperCase() : undefined;
    const brand = getVal('brand') || undefined;
    const model = getVal('model') || undefined;
    const vehicle_type = getVal('vehicle_type') || undefined;
    const color = getVal('color') || undefined;
    const notes = getVal('notes') || undefined;

    let points: number | undefined = undefined;
    const rawPoints = getVal('points');
    if (rawPoints && !isNaN(Number(rawPoints))) {
      points = Number(rawPoints);
    }

    // Validations
    if (!fieldToColIdx['phone'] && fieldToColIdx['phone'] !== 0) {
      errors.push('Kolom Nomor WhatsApp/HP belum dipetakan (Wajib)');
    }
    if (!fieldToColIdx['name'] && fieldToColIdx['name'] !== 0) {
      errors.push('Kolom Nama Pelanggan belum dipetakan (Wajib)');
    }

    if (!rawPhone) {
      errors.push('Nomor WhatsApp/HP kosong');
    } else if (normalizedPhone.length < 8) {
      errors.push(`Nomor WhatsApp/HP tidak valid ("${rawPhone}")`);
    }

    if (!name) {
      errors.push('Nama pelanggan kosong');
    } else if (name.length < 2) {
      warnings.push('Nama pelanggan sangat pendek');
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      warnings.push(`Format email tidak standar: ${email}`);
    }

    if (normalizedPhone) {
      const list = phoneOccurrences.get(normalizedPhone) || [];
      list.push(preParsedRows.length);
      phoneOccurrences.set(normalizedPhone, list);
    }

    preParsedRows.push({
      rowNumber,
      rawRow: row,
      name,
      phone: rawPhone,
      normalizedPhone,
      email,
      address,
      plate_number,
      brand,
      model,
      vehicle_type,
      color,
      points,
      notes,
      errors,
      warnings,
    });
  });

  // Fast existing customer map by normalized phone
  const existingByPhone = new Map<string, Customer>();
  existingCustomers.forEach((c) => {
    const norm = normalizePhoneNumber(c.phone);
    if (norm) existingByPhone.set(norm, c);
  });

  let validCount = 0;
  let warningCount = 0;
  let errorCount = 0;
  let newCount = 0;
  let updateCount = 0;
  let duplicateCount = 0;

  const processedRows: CustomerImportRow[] = preParsedRows.map((item, itemIdx) => {
    const errors = [...item.errors];
    const warnings = [...item.warnings];

    // Check duplicate in file
    let isDuplicateInFile = false;
    let duplicateOccurrence = 1;
    let shouldSkip = false;

    if (item.normalizedPhone) {
      const indices = phoneOccurrences.get(item.normalizedPhone) || [];
      if (indices.length > 1) {
        isDuplicateInFile = true;
        duplicateCount++;
        duplicateOccurrence = indices.indexOf(itemIdx) + 1;
        warnings.push(`Duplikat di file Excel (${indices.length} baris dengan nomor ini)`);

        if (duplicateStrategy === 'use_last' && itemIdx !== indices[indices.length - 1]) {
          shouldSkip = true;
          warnings.push('Dilewati: Menggunakan baris terakhir dari duplikat');
        } else if (duplicateStrategy === 'use_first' && itemIdx !== indices[0]) {
          shouldSkip = true;
          warnings.push('Dilewati: Menggunakan baris pertama dari duplikat');
        }
      }
    }

    const isExisting = Boolean(item.normalizedPhone && existingByPhone.has(item.normalizedPhone));
    const matchedCustomer = item.normalizedPhone ? existingByPhone.get(item.normalizedPhone) : undefined;

    let actionType: 'insert' | 'update' | 'skip' = 'insert';
    if (shouldSkip) {
      actionType = 'skip';
    } else if (errors.length > 0) {
      actionType = 'skip';
    } else if (isExisting) {
      actionType = 'update';
      updateCount++;
    } else {
      actionType = 'insert';
      newCount++;
    }

    let validationStatus: 'valid' | 'warning' | 'error' = 'valid';
    if (errors.length > 0) {
      validationStatus = 'error';
      errorCount++;
    } else if (warnings.length > 0) {
      validationStatus = 'warning';
      warningCount++;
    } else {
      validCount++;
    }

    return {
      rowNumber: item.rowNumber,
      rawRow: item.rawRow,
      name: item.name,
      phone: item.normalizedPhone || item.phone,
      email: item.email,
      address: item.address,
      plate_number: item.plate_number,
      brand: item.brand,
      model: item.model,
      vehicle_type: item.vehicle_type,
      color: item.color,
      points: item.points,
      notes: item.notes,
      isValid: errors.length === 0,
      validationStatus,
      actionType,
      existingCustomerId: matchedCustomer?.id,
      existingCustomerName: matchedCustomer?.name,
      isDuplicateInFile,
      duplicateOccurrence,
      errorMessages: errors,
      warningMessages: warnings,
    };
  });

  return {
    totalRows: processedRows.length,
    validRowsCount: validCount,
    warningRowsCount: warningCount,
    errorRowsCount: errorCount,
    newCustomersCount: newCount,
    updatedCustomersCount: updateCount,
    duplicateInFileCount: duplicateCount,
    processedRows,
  };
};

/**
 * Template Management Helpers
 */
export const saveCustomerExcelTemplate = (config: ExcelTemplateConfig) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(TEMPLATE_STORAGE_KEY, JSON.stringify(config));
  }
};

export const getCustomerExcelTemplate = (): ExcelTemplateConfig | null => {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(TEMPLATE_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const resetCustomerExcelTemplate = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(TEMPLATE_STORAGE_KEY);
  }
};

/**
 * Downloads a clean Official Excel Template with sample data
 */
export const downloadOfficialTemplateSample = () => {
  const wb = XLSX.utils.book_new();

  const savedTemplate = getCustomerExcelTemplate();
  let headers: string[] = [];

  if (savedTemplate && savedTemplate.headers && savedTemplate.headers.length > 0) {
    headers = savedTemplate.headers;
  } else {
    headers = [
      'Nama Pelanggan',
      'Nomor WhatsApp',
      'Plat Nomor',
      'Merk Mobil',
      'Model Mobil',
      'Kategori Kendaraan',
      'Warna',
      'Alamat',
      'Email',
      'Poin Loyalitas',
      'Catatan',
    ];
  }

  const sampleRows = [
    [
      'Budi Santoso',
      '081234567890',
      'B 1234 XYZ',
      'Toyota',
      'Innova Zenix',
      'MPV',
      'Hitam Metalik',
      'Jakarta Barat',
      'budi.santoso@gmail.com',
      100,
      'Pelanggan VIP, suka semir ban doff',
    ],
    [
      'Siti Nurhaliza',
      '081987654321',
      'B 5678 GHI',
      'Honda',
      'CR-V Turbo',
      'SUV',
      'Putih Pearl',
      'Jakarta Selatan',
      'siti.nur@gmail.com',
      50,
      'Minta vacuum ekstra di karpet bagasi',
    ],
    [
      'Kevin Chandra',
      '081274208301',
      'B 9999 RAD',
      'Mercedes-Benz',
      'C300 AMG',
      'Sedan',
      'Obsidian Black',
      'Jakarta Pusat',
      'kevin@radiance.id',
      250,
      'Owner Radiance Carwash',
    ],
  ];

  const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);

  // Set column widths
  ws['!cols'] = headers.map(() => ({ wch: 22 }));

  XLSX.utils.book_append_sheet(wb, ws, 'Template Pelanggan');
  XLSX.writeFile(wb, 'Radiance_Template_Resmi_Data_Pelanggan.xlsx');
};

/**
 * Export customers to Excel following official template structure
 */
export const exportCustomersToExcel = (customers: Customer[]) => {
  const wb = XLSX.utils.book_new();
  const dateStr = new Date().toISOString().split('T')[0];
  const savedTemplate = getCustomerExcelTemplate();

  let exportData: any[] = [];

  if (savedTemplate && savedTemplate.headers && savedTemplate.headers.length > 0) {
    // Map using saved template headers
    exportData = customers.map((c) => {
      const rowObj: Record<string, any> = {};
      const primaryVeh = c.vehicles && c.vehicles.length > 0 ? c.vehicles[0] : undefined;

      savedTemplate.headers.forEach((hdr) => {
        const field = savedTemplate.mappings[hdr];
        switch (field) {
          case 'name':
            rowObj[hdr] = c.name;
            break;
          case 'phone':
            rowObj[hdr] = c.phone;
            break;
          case 'email':
            rowObj[hdr] = c.email || '';
            break;
          case 'address':
            rowObj[hdr] = c.address || '';
            break;
          case 'plate_number':
            rowObj[hdr] = (c.vehicles || []).map((v) => v.plate_number).join(', ') || '';
            break;
          case 'brand':
            rowObj[hdr] = primaryVeh?.brand || '';
            break;
          case 'model':
            rowObj[hdr] = (c.vehicles || []).map((v) => v.model).join(', ') || '';
            break;
          case 'vehicle_type':
            rowObj[hdr] = primaryVeh?.vehicle_type || '';
            break;
          case 'color':
            rowObj[hdr] = primaryVeh?.color || '';
            break;
          case 'points':
            rowObj[hdr] = c.points;
            break;
          case 'notes':
            rowObj[hdr] = primaryVeh?.notes || '';
            break;
          default:
            rowObj[hdr] = '';
        }
      });
      return rowObj;
    });
  } else {
    // Standard comprehensive export format
    exportData = customers.map((c) => ({
      'Nama Pelanggan': c.name,
      'Nomor WhatsApp': c.phone,
      'Email': c.email || '-',
      'Alamat / Domisili': c.address || '-',
      'Plat Nomor Kendaraan': (c.vehicles || []).map((v) => v.plate_number).join(', ') || '-',
      'Model Kendaraan': (c.vehicles || []).map((v) => `${v.brand || ''} ${v.model || ''}`.trim()).join(', ') || '-',
      'Poin Loyalitas': c.points,
      'Total Kunjungan': c.total_visits,
      'Total Transaksi (Rp)': c.total_spending,
      'Status Akun': c.status,
      'Terdaftar Sejak': formatDate(c.created_at),
    }));
  }

  const ws = XLSX.utils.json_to_sheet(exportData);
  XLSX.utils.book_append_sheet(wb, ws, 'Data Pelanggan');
  XLSX.writeFile(wb, `Radiance_Data_Pelanggan_${dateStr}.xlsx`);
};

/**
 * Financial & Order Excel exports
 */
export const exportFinancialReportToExcel = (
  ordersOrParams: any,
  maybeExpenses?: Expense[],
  maybeBonuses?: EmployeeBonus[]
) => {
  const wb = XLSX.utils.book_new();
  const dateStr = new Date().toISOString().split('T')[0];

  let orders: Order[] = [];
  let expenses: Expense[] = [];
  let bonuses: EmployeeBonus[] = [];

  if (Array.isArray(ordersOrParams)) {
    orders = ordersOrParams;
    expenses = maybeExpenses || [];
    bonuses = maybeBonuses || [];
  } else if (ordersOrParams && typeof ordersOrParams === 'object') {
    orders = ordersOrParams.orders || [];
    expenses = ordersOrParams.expenses || [];
    bonuses = ordersOrParams.bonuses || [];
  }

  const totalIncome = orders.reduce((sum, o) => sum + (o.paid_amount || 0), 0);
  const totalExp = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const totalBon = bonuses.reduce((sum, b) => sum + (b.amount || 0), 0);
  const netProfit = totalIncome - totalExp;

  const summaryData = [
    ['LAPORAN KEUANGAN & OPERASIONAL RADIANCE CARWASH & AUTODETAILING'],
    ['Owner: Kevin | WhatsApp: 081274208301'],
    ['Tanggal Export:', new Date().toLocaleString('id-ID')],
    [],
    ['METRIK UTAMA', 'NILAI (RP / JUMLAH)'],
    ['Total Transaksi Cucian / Order', orders.length],
    ['Total Pendapatan Kotor (Revenue)', totalIncome],
    ['Total Pengeluaran Operasional', totalExp],
    ['Total Pembagian Bonus Helper', totalBon],
    ['Laba Bersih (Net Profit)', netProfit],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan Keuangan');

  const ordersData = orders.map((o) => ({
    'No Invoice': o.invoice_number,
    'Tanggal Masuk': formatDate(o.created_at),
    'Nama Pelanggan': o.customer?.name || '-',
    'Nomor WhatsApp': o.customer?.phone || '-',
    'Plat Nomor': o.vehicle?.plate_number || '-',
    'Kendaraan': `${o.vehicle?.brand || ''} ${o.vehicle?.model || ''}`.trim(),
    'Layanan': o.service?.name || '-',
    'Helper / Tukang Cuci': o.helper?.name || 'Belum ditugaskan',
    'Status Pengerjaan': (o.status || '').toUpperCase(),
    'Subtotal (Rp)': o.subtotal,
    'Diskon (Rp)': o.discount,
    'Total Bayar (Rp)': o.total,
    'Sudah Dibayar (Rp)': o.paid_amount,
    'Sisa Tagihan (Rp)': o.remaining_amount,
    'Status Pembayaran': (o.payment_status || '').toUpperCase(),
  }));
  const wsOrders = XLSX.utils.json_to_sheet(ordersData);
  XLSX.utils.book_append_sheet(wb, wsOrders, 'Data Order Cucian');

  const expensesData = expenses.map((e) => ({
    'Tanggal Pengeluaran': formatDate(e.expense_date),
    'Kategori': e.category?.name || 'Operasional',
    'Deskripsi Pengeluaran': e.title || e.description,
    'Nominal (Rp)': e.amount,
    'Catatan': e.notes || '-',
  }));
  const wsExpenses = XLSX.utils.json_to_sheet(expensesData);
  XLSX.utils.book_append_sheet(wb, wsExpenses, 'Pengeluaran');

  const bonusesData = bonuses.map((b) => ({
    'Tanggal Bonus': formatDate(b.bonus_date),
    'Nama Helper': b.employee?.name || 'Helper',
    'Nominal Bonus (Rp)': b.amount,
    'Status Pembayaran': (b.status || '').toUpperCase(),
  }));
  const wsBonuses = XLSX.utils.json_to_sheet(bonusesData);
  XLSX.utils.book_append_sheet(wb, wsBonuses, 'Bonus Helper');

  XLSX.writeFile(wb, `Radiance_Laporan_Keuangan_${dateStr}.xlsx`);
};

export const exportOrdersToExcel = (orders: Order[]) => {
  const wb = XLSX.utils.book_new();
  const dateStr = new Date().toISOString().split('T')[0];

  const ordersData = orders.map((o) => ({
    'No Invoice': o.invoice_number,
    'Tanggal Masuk': formatDate(o.created_at),
    'Nama Pelanggan': o.customer?.name || '-',
    'Nomor WhatsApp': o.customer?.phone || '-',
    'Plat Nomor': o.vehicle?.plate_number || '-',
    'Kendaraan': `${o.vehicle?.brand || ''} ${o.vehicle?.model || ''}`.trim(),
    'Layanan': o.service?.name || '-',
    'Helper / Tukang Cuci': o.helper?.name || 'Belum ditugaskan',
    'Status Pengerjaan': (o.status || '').toUpperCase(),
    'Total Bayar (Rp)': o.total,
    'Sudah Dibayar (Rp)': o.paid_amount,
    'Status Pembayaran': (o.payment_status || '').toUpperCase(),
  }));

  const wsOrders = XLSX.utils.json_to_sheet(ordersData);
  XLSX.utils.book_append_sheet(wb, wsOrders, 'Data Order');
  XLSX.writeFile(wb, `Radiance_Orders_${dateStr}.xlsx`);
};
