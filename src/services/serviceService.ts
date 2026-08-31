import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { db, initLocalDatabase, SEED_SERVICES } from '../lib/db';
import { Service, ServiceCategory, BUSINESS_INFO } from '../types';
import { formatRupiah } from '../utils/format';

export interface ServiceImportPreviewItem {
  id?: string;
  name: string;
  category: string;
  price: number;
  bonus_helper: number;
  duration_minutes?: number;
  duration_days?: string;
  durability?: string;
  insurance?: string;
  benefits?: string[];
  pickup_delivery_included?: boolean;
  points?: number;
  description?: string;
  category_note?: string;
  status: 'active' | 'inactive';
  isValid: boolean;
  errors: string[];
}

export interface ServiceImportResult {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  items: ServiceImportPreviewItem[];
}

export class ServiceService {
  /**
   * Get all services with optional search, category, and status filtering
   */
  static async getServices(filters?: {
    category?: string;
    status?: 'all' | 'active' | 'inactive';
    search?: string;
  }): Promise<Service[]> {
    await initLocalDatabase();
    let list = await db.services.toArray();

    // Sort order based on sort_order or created_at
    list.sort((a, b) => (a.sort_order || 999) - (b.sort_order || 999));

    if (filters) {
      if (filters.status && filters.status !== 'all') {
        list = list.filter((s) => s.status === filters.status);
      }
      if (filters.category && filters.category !== 'all') {
        list = list.filter((s) => s.category.toLowerCase() === filters.category!.toLowerCase());
      }
      if (filters.search && filters.search.trim()) {
        const query = filters.search.toLowerCase().trim();
        list = list.filter(
          (s) =>
            s.name.toLowerCase().includes(query) ||
            s.description?.toLowerCase().includes(query) ||
            s.category.toLowerCase().includes(query) ||
            s.benefits?.some((b) => b.toLowerCase().includes(query))
        );
      }
    }

    return list;
  }

  /**
   * Get single service by ID
   */
  static async getServiceById(id: string): Promise<Service | undefined> {
    await initLocalDatabase();
    return await db.services.get(id);
  }

  /**
   * Create or update a service
   */
  static async saveService(service: Partial<Service> & { name: string; price: number }): Promise<Service> {
    await initLocalDatabase();
    const existing = service.id ? await db.services.get(service.id) : undefined;
    const now = new Date().toISOString();

    const bonus =
      service.bonus_helper !== undefined
        ? Number(service.bonus_helper)
        : service.helper_bonus !== undefined
        ? Number(service.helper_bonus)
        : 10000;

    const record: Service = {
      id: service.id || `srv-${Date.now()}`,
      name: service.name.trim(),
      category: (service.category || 'PAKET CUCIAN MOBIL') as ServiceCategory,
      category_note: service.category_note,
      price: Number(service.price) || 0,
      description: service.description || '',
      bonus_helper: bonus,
      helper_bonus: bonus,
      duration_minutes: service.duration_minutes !== undefined ? Number(service.duration_minutes) : 45,
      duration_days: service.duration_days,
      durability: service.durability,
      insurance: service.insurance,
      benefits: Array.isArray(service.benefits) ? service.benefits : [],
      pickup_delivery_included: Boolean(service.pickup_delivery_included),
      points: service.points !== undefined ? Number(service.points) : Math.max(5, Math.floor((service.price || 0) / 10000)),
      stages: service.stages || [
        { key: 'kendaraan_masuk', label: 'Kendaraan Masuk', order: 1 },
        { key: 'pengerjaan', label: 'Proses Pengerjaan', order: 2 },
        { key: 'qc', label: 'Quality Control', order: 3 },
        { key: 'selesai', label: 'Selesai', order: 4 },
      ],
      status: service.status || 'active',
      sort_order: service.sort_order !== undefined ? Number(service.sort_order) : existing?.sort_order || 99,
      created_at: existing?.created_at || service.created_at || now,
      updated_at: now,
    };

    await db.services.put(record);
    return record;
  }

  /**
   * Toggle active/inactive status
   */
  static async toggleServiceStatus(id: string, explicitStatus?: 'active' | 'inactive'): Promise<Service> {
    await initLocalDatabase();
    const existing = await db.services.get(id);
    if (!existing) throw new Error('Layanan tidak ditemukan');

    const nextStatus = explicitStatus || (existing.status === 'active' ? 'inactive' : 'active');
    const updated: Service = {
      ...existing,
      status: nextStatus,
      updated_at: new Date().toISOString(),
    };
    await db.services.put(updated);
    return updated;
  }

  /**
   * Delete or archive service. If used in past orders, soft delete to inactive to maintain audit history.
   */
  static async deleteService(id: string): Promise<{ success: boolean; softDeleted: boolean; message: string }> {
    await initLocalDatabase();
    const existing = await db.services.get(id);
    if (!existing) throw new Error('Layanan tidak ditemukan');

    // Check if this service is used in any transactions
    const ordersWithService = await db.orders.where('service_id').equals(id).count();
    const allOrders = await db.orders.toArray();
    const ordersWithItem = allOrders.filter((o) => o.items?.some((i) => i.service_id === id)).length;

    if (ordersWithService > 0 || ordersWithItem > 0) {
      // Soft delete: de-activate
      await db.services.update(id, {
        status: 'inactive',
        updated_at: new Date().toISOString(),
      });
      return {
        success: true,
        softDeleted: true,
        message: `Layanan "${existing.name}" telah dinonaktifkan (diarsipkan) karena memiliki riwayat transaksi order.`,
      };
    } else {
      // Hard delete
      await db.services.delete(id);
      return {
        success: true,
        softDeleted: false,
        message: `Layanan "${existing.name}" berhasil dihapus secara permanen.`,
      };
    }
  }

  /**
   * Reset services to the 22 official defaults
   */
  static async resetToDefaultServices(): Promise<void> {
    await initLocalDatabase();
    for (const s of SEED_SERVICES) {
      await db.services.put(s);
    }
  }

  /**
   * Export Master Layanan to Excel (.xlsx)
   */
  static async exportToExcel(): Promise<void> {
    await initLocalDatabase();
    const services = await db.services.toArray();
    services.sort((a, b) => (a.sort_order || 999) - (b.sort_order || 999));

    const rows = services.map((s, idx) => ({
      No: idx + 1,
      ID: s.id,
      Kategori: s.category,
      'Nama Layanan': s.name,
      'Harga (Rp)': s.price,
      'Bonus Helper (Rp)': s.bonus_helper || s.helper_bonus || 0,
      'Durasi (Menit)': s.duration_minutes || '-',
      'Durasi Hari': s.duration_days || '-',
      'Ketahanan / Durability': s.durability || '-',
      'Garansi / Asuransi': s.insurance || '-',
      'Gratis Antar Jemput': s.pickup_delivery_included ? 'YA' : 'TIDAK',
      'Poin Pelanggan': s.points || 0,
      Status: s.status === 'active' ? 'AKTIF' : 'NONAKTIF',
      Deskripsi: s.description || '',
      'Catatan Kategori': s.category_note || '',
      'Benefit / Fasilitas Termasuk': (s.benefits || []).join(', '),
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Master Layanan');

    // Auto-fit column widths
    const max_width = rows.reduce((w, r) => Math.max(w, (r['Nama Layanan'] || '').length), 10);
    worksheet['!cols'] = [
      { wch: 5 },  // No
      { wch: 15 }, // ID
      { wch: 28 }, // Kategori
      { wch: Math.max(max_width, 24) }, // Nama
      { wch: 14 }, // Harga
      { wch: 16 }, // Bonus Helper
      { wch: 14 }, // Durasi Menit
      { wch: 14 }, // Durasi Hari
      { wch: 20 }, // Durability
      { wch: 20 }, // Insurance
      { wch: 18 }, // Antar Jemput
      { wch: 14 }, // Poin
      { wch: 12 }, // Status
      { wch: 40 }, // Deskripsi
      { wch: 30 }, // Catatan Kategori
      { wch: 40 }, // Benefits
    ];

    const today = new Date().toISOString().split('T')[0];
    const fileName = `Radiance_Master_Layanan_${today}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  }

  /**
   * Parse & Preview Excel File before importing
   */
  static async parseExcelForImport(file: File): Promise<ServiceImportResult> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

          const items: ServiceImportPreviewItem[] = [];

          for (const row of rawRows) {
            const errors: string[] = [];

            // Extract fields with lenient column name fallbacks
            const name = String(row['Nama Layanan'] || row['Nama'] || row['name'] || '').trim();
            const category = String(
              row['Kategori'] || row['Category'] || row['category'] || 'PAKET CUCIAN MOBIL'
            ).trim();
            const price = Number(
              String(row['Harga (Rp)'] || row['Harga'] || row['price'] || 0).replace(/[^\d.-]/g, '')
            );
            const bonus_helper = Number(
              String(
                row['Bonus Helper (Rp)'] || row['Bonus Helper'] || row['bonus_helper'] || row['helper_bonus'] || 0
              ).replace(/[^\d.-]/g, '')
            );
            const duration_minutes = Number(
              String(row['Durasi (Menit)'] || row['duration_minutes'] || 45).replace(/[^\d.-]/g, '')
            );
            const duration_days = String(row['Durasi Hari'] || row['duration_days'] || '').trim() || undefined;
            const durability = String(row['Ketahanan / Durability'] || row['durability'] || '').trim() || undefined;
            const insurance = String(row['Garansi / Asuransi'] || row['insurance'] || '').trim() || undefined;
            const pickupStr = String(row['Gratis Antar Jemput'] || row['pickup_delivery_included'] || '').toUpperCase();
            const pickup_delivery_included = pickupStr.includes('YA') || pickupStr === 'TRUE' || pickupStr === '1';
            const points = Number(String(row['Poin Pelanggan'] || row['points'] || 0).replace(/[^\d.-]/g, ''));
            const statusStr = String(row['Status'] || row['status'] || 'active').toLowerCase();
            const status: 'active' | 'inactive' = statusStr.includes('non') || statusStr === 'inactive' ? 'inactive' : 'active';
            const description = String(row['Deskripsi'] || row['description'] || '').trim();
            const category_note = String(row['Catatan Kategori'] || row['category_note'] || '').trim() || undefined;

            const rawBenefits = String(row['Benefit / Fasilitas Termasuk'] || row['benefits'] || '').trim();
            const benefits = rawBenefits
              ? rawBenefits.split(/[,;\n]/).map((b) => b.trim()).filter(Boolean)
              : undefined;

            // Validations
            if (!name) {
              errors.push('Nama layanan wajib diisi');
            }
            if (isNaN(price) || price <= 0) {
              errors.push('Harga harus berupa angka lebih besar dari 0');
            }
            if (isNaN(bonus_helper) || bonus_helper < 0) {
              errors.push('Bonus helper tidak boleh negatif');
            }

            items.push({
              id: row['ID'] || row['id'] || undefined,
              name,
              category,
              price: price || 0,
              bonus_helper: bonus_helper || 0,
              duration_minutes: duration_minutes || 45,
              duration_days,
              durability,
              insurance,
              benefits,
              pickup_delivery_included,
              points: points || Math.max(5, Math.floor((price || 0) / 10000)),
              description,
              category_note,
              status,
              isValid: errors.length === 0,
              errors,
            });
          }

          const validRows = items.filter((i) => i.isValid).length;
          const invalidRows = items.filter((i) => !i.isValid).length;

          resolve({
            totalRows: items.length,
            validRows,
            invalidRows,
            items,
          });
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = (e) => reject(e);
      reader.readAsArrayBuffer(file);
    });
  }

  /**
   * Commit verified imported services to database
   */
  static async commitImportServices(items: ServiceImportPreviewItem[]): Promise<number> {
    await initLocalDatabase();
    let savedCount = 0;

    for (const item of items) {
      if (!item.isValid) continue;

      await this.saveService({
        id: item.id,
        name: item.name,
        category: item.category,
        price: item.price,
        bonus_helper: item.bonus_helper,
        helper_bonus: item.bonus_helper,
        duration_minutes: item.duration_minutes,
        duration_days: item.duration_days,
        durability: item.durability,
        insurance: item.insurance,
        benefits: item.benefits,
        pickup_delivery_included: item.pickup_delivery_included,
        points: item.points,
        description: item.description,
        category_note: item.category_note,
        status: item.status,
      });
      savedCount++;
    }

    return savedCount;
  }

  /**
   * Generate & Download Official Pricelist PDF
   */
  static async exportPricelistToPdf(): Promise<void> {
    await initLocalDatabase();
    const services = await db.services.toArray();
    const activeServices = services.filter((s) => s.status === 'active');
    activeServices.sort((a, b) => (a.sort_order || 999) - (b.sort_order || 999));

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const primaryColor: [number, number, number] = [249, 115, 22]; // Orange
    const darkBg: [number, number, number] = [18, 18, 18];
    const textDark: [number, number, number] = [30, 30, 30];

    // Header Banner
    doc.setFillColor(...darkBg);
    doc.rect(0, 0, 210, 46, 'F');

    doc.setFillColor(...primaryColor);
    doc.rect(0, 46, 210, 2.5, 'F');

    // Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(255, 255, 255);
    doc.text('RADIANCE', 15, 18);

    doc.setFontSize(10);
    doc.setTextColor(...primaryColor);
    doc.text('CARWASH & AUTODETAILING', 15, 24);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(200, 200, 200);
    doc.text(`Official Pricelist & Catalog Services`, 15, 32);
    doc.text(
      `Owner: ${BUSINESS_INFO.owner} | WA: ${BUSINESS_INFO.whatsapp} | ${BUSINESS_INFO.instagram}`,
      15,
      38
    );

    // Right header info
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255);
    doc.text('DAFTAR HARGA & PAKET', 195, 20, { align: 'right' });

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(200, 200, 200);
    doc.text(`Update: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}`, 195, 28, {
      align: 'right',
    });
    doc.text('Simpang Flyover Sekip / Lemabang, Palembang', 195, 36, { align: 'right' });

    // Group services by category
    const categories = [
      'PAKET CUCIAN MOBIL',
      'PAKET SALON MOBIL & INTERIOR',
      'PAKET POLES BODY',
      'PAKET UNDERCARRIAGE & ANTI KARAT',
      'PAKET NANO COATING LAMINATING',
    ];

    let startY = 54;

    for (const cat of categories) {
      const catServices = activeServices.filter((s) => (s.category || '').toUpperCase() === (cat || '').toUpperCase());
      if (catServices.length === 0) continue;

      const categoryNote = catServices[0]?.category_note || '';

      // Category Header Table
      const tableData = catServices.map((s) => {
        let details = s.description || '';
        if (s.benefits && s.benefits.length > 0) {
          details += `\n• Termasuk: ${s.benefits.join(', ')}`;
        }
        if (s.durability) details += ` | Ketahanan: ${s.durability}`;
        if (s.insurance) details += ` | Garansi: ${s.insurance}`;
        if (s.duration_days) details += ` | Estimasi: ${s.duration_days}`;
        else if (s.duration_minutes) details += ` | Durasi: ~${s.duration_minutes} mnt`;

        return [s.name, details, formatRupiah(s.price)];
      });

      autoTable(doc, {
        startY,
        margin: { left: 15, right: 15 },
        head: [
          [
            {
              content: `${cat} ${categoryNote ? `— (${categoryNote})` : ''}`,
              colSpan: 3,
              styles: {
                fillColor: [30, 30, 30],
                textColor: [249, 115, 22],
                fontStyle: 'bold',
                fontSize: 9.5,
              },
            },
          ],
          ['Nama Layanan', 'Detail & Fasilitas Termasuk', 'Tarif / Harga'],
        ],
        body: tableData,
        headStyles: {
          fillColor: [240, 240, 240],
          textColor: [40, 40, 40],
          fontSize: 8.5,
          fontStyle: 'bold',
        },
        bodyStyles: {
          fontSize: 8,
          textColor: [40, 40, 40],
          cellPadding: 2.5,
        },
        columnStyles: {
          0: { cellWidth: 50, fontStyle: 'bold' },
          1: { cellWidth: 95 },
          2: { cellWidth: 35, halign: 'right', fontStyle: 'bold', textColor: [234, 88, 12] },
        },
        alternateRowStyles: {
          fillColor: [250, 250, 250],
        },
      });

      // @ts-ignore
      startY = doc.lastAutoTable.finalY + 6;

      // Handle page break buffer if needed
      if (startY > 260) {
        doc.addPage();
        startY = 20;
      }
    }

    // Footer note
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(7.5);
      doc.setTextColor(130, 130, 130);
      doc.text(
        `Radiance Carwash & Autodetailing — "${BUSINESS_INFO.tagline}" | Halaman ${i} dari ${totalPages}`,
        105,
        290,
        { align: 'center' }
      );
    }

    const today = new Date().toISOString().split('T')[0];
    doc.save(`Radiance_Pricelist_${today}.pdf`);
  }
}
