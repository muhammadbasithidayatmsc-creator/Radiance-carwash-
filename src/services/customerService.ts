import { db, initLocalDatabase } from '../lib/db';
import { Customer, Vehicle, CustomerImportRow, ImportHistoryItem } from '../types';
import { normalizePhoneNumber } from '../utils/excel';

export class CustomerService {
  static async getCustomers(query?: string): Promise<Customer[]> {
    await initLocalDatabase();
    let customers = await db.customers.toArray();
    const vehicles = await db.vehicles.toArray();

    // Map vehicles to customer
    const customerVehiclesMap = new Map<string, Vehicle[]>();
    vehicles.forEach((v) => {
      const list = customerVehiclesMap.get(v.customer_id) || [];
      list.push(v);
      customerVehiclesMap.set(v.customer_id, list);
    });

    customers = customers.map((c) => ({
      ...c,
      vehicles: customerVehiclesMap.get(c.id) || [],
    }));

    if (query) {
      const q = query.toLowerCase().trim();
      customers = customers.filter((c) => {
        const phone = (c.phone || '').toLowerCase();
        const name = (c.name || '').toLowerCase();
        const email = (c.email || '').toLowerCase();
        const plates = (c.vehicles || []).map((v) => v.plate_number.toLowerCase()).join(' ');
        const models = (c.vehicles || []).map((v) => `${v.brand} ${v.model}`.toLowerCase()).join(' ');
        return (
          phone.includes(q) ||
          name.includes(q) ||
          email.includes(q) ||
          plates.includes(q) ||
          models.includes(q)
        );
      });
    }

    // Sort by updated_at or created_at descending
    return customers.sort((a, b) => new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime());
  }

  static async getCustomerById(id: string): Promise<Customer | undefined> {
    await initLocalDatabase();
    const customer = await db.customers.get(id);
    if (!customer) return undefined;
    const vehicles = await db.vehicles.where('customer_id').equals(id).toArray();
    return {
      ...customer,
      vehicles,
    };
  }

  static async findCustomerByPhone(phone: string): Promise<Customer | undefined> {
    await initLocalDatabase();
    const normalized = normalizePhoneNumber(phone);
    const customers = await this.getCustomers();
    return customers.find((c) => {
      const cNorm = normalizePhoneNumber(c.phone);
      return (
        c.phone === phone ||
        (normalized && cNorm === normalized) ||
        c.phone.replace(/\D/g, '') === phone.replace(/\D/g, '')
      );
    });
  }

  static async saveCustomer(
    customerData: Partial<Customer> & { name: string; phone: string },
    vehiclesData?: Partial<Vehicle>[]
  ): Promise<Customer> {
    await initLocalDatabase();
    const now = new Date().toISOString();
    const normalizedPhone = normalizePhoneNumber(customerData.phone) || customerData.phone;
    const customerId = customerData.id || `c-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const existing = customerData.id ? await db.customers.get(customerData.id) : await this.findCustomerByPhone(customerData.phone);

    const record: Customer = {
      id: existing?.id || customerId,
      name: customerData.name.trim(),
      phone: normalizedPhone,
      email: customerData.email?.trim() || undefined,
      address: customerData.address?.trim() || undefined,
      points: customerData.points !== undefined ? Number(customerData.points) : (existing?.points || 0),
      total_visits: customerData.total_visits !== undefined ? Number(customerData.total_visits) : (existing?.total_visits || 0),
      total_spending: customerData.total_spending !== undefined ? Number(customerData.total_spending) : (existing?.total_spending || 0),
      status: customerData.status || existing?.status || 'active',
      created_at: existing?.created_at || customerData.created_at || now,
      updated_at: now,
    };

    await db.customers.put(record);

    // Save vehicles if provided
    if (vehiclesData && vehiclesData.length > 0) {
      for (const v of vehiclesData) {
        if (v.plate_number) {
          const vehId = v.id || `v-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
          const existingVeh = v.id ? await db.vehicles.get(v.id) : undefined;
          const vehicleRecord: Vehicle = {
            id: existingVeh?.id || vehId,
            customer_id: record.id,
            plate_number: v.plate_number.toUpperCase().trim(),
            brand: (v.brand || 'Mobil').trim(),
            model: (v.model || '-').trim(),
            vehicle_type: (v.vehicle_type || 'Mobil').trim(),
            color: v.color?.trim() || undefined,
            notes: v.notes?.trim() || undefined,
            created_at: existingVeh?.created_at || v.created_at || now,
            updated_at: now,
          };
          await db.vehicles.put(vehicleRecord);
        }
      }
    }

    return (await this.getCustomerById(record.id))!;
  }

  static async deleteCustomer(id: string): Promise<boolean> {
    await initLocalDatabase();
    await db.transaction('rw', [db.customers, db.vehicles] as any, async () => {
      await db.vehicles.where('customer_id').equals(id).delete();
      await db.customers.delete(id);
    });
    return true;
  }

  static async addVehicle(vehicle: Partial<Vehicle> & { customer_id: string; plate_number: string }): Promise<Vehicle> {
    await initLocalDatabase();
    const now = new Date().toISOString();
    const record: Vehicle = {
      id: vehicle.id || `v-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      customer_id: vehicle.customer_id,
      plate_number: vehicle.plate_number.toUpperCase().trim(),
      brand: (vehicle.brand || 'Mobil').trim(),
      model: (vehicle.model || '-').trim(),
      vehicle_type: (vehicle.vehicle_type || 'Mobil').trim(),
      color: vehicle.color?.trim() || undefined,
      notes: vehicle.notes?.trim() || undefined,
      created_at: vehicle.created_at || now,
      updated_at: now,
    };
    await db.vehicles.put(record);
    return record;
  }

  static async updateVehicle(vehicle: Vehicle): Promise<Vehicle> {
    await initLocalDatabase();
    const now = new Date().toISOString();
    const record: Vehicle = {
      ...vehicle,
      plate_number: vehicle.plate_number.toUpperCase().trim(),
      updated_at: now,
    };
    await db.vehicles.put(record);
    return record;
  }

  static async deleteVehicle(id: string): Promise<boolean> {
    await initLocalDatabase();
    await db.vehicles.delete(id);
    return true;
  }

  static async getAllVehicles(): Promise<Vehicle[]> {
    await initLocalDatabase();
    return await db.vehicles.toArray();
  }

  /**
   * Import batch with atomic transaction and rollback guarantee
   */
  static async importCustomersBatch(
    param1: string | CustomerImportRow[],
    param2: CustomerImportRow[] | string,
    param3?: any,
    param4?: any
  ): Promise<{
    success: boolean;
    successCount: number;
    insertedCount: number;
    updatedCount: number;
    skippedCount: number;
    errorCount: number;
    historyItem?: ImportHistoryItem;
  }> {
    await initLocalDatabase();
    const now = new Date().toISOString();

    let fileName = 'Import_Data.xlsx';
    let processedRows: CustomerImportRow[] = [];
    let importedBy: string | undefined;
    let importedByName: string | undefined;
    let progressCallback: ((processed: number, total: number, percent: number) => void) | undefined;

    if (typeof param1 === 'string') {
      fileName = param1;
      processedRows = param2 as CustomerImportRow[];
      if (typeof param3 === 'object') {
        importedBy = param3?.id;
        importedByName = param3?.name;
      } else if (typeof param3 === 'string') {
        importedBy = param3;
      }
      if (typeof param4 === 'function') {
        progressCallback = param4;
      } else if (typeof param4 === 'string') {
        importedByName = param4;
      }
    } else {
      processedRows = param1 as CustomerImportRow[];
      fileName = typeof param2 === 'string' ? param2 : 'Import_Data.xlsx';
      importedBy = typeof param3 === 'string' ? param3 : param3?.id;
      importedByName = typeof param4 === 'string' ? param4 : param3?.name;
    }

    let insertedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;

    await db.transaction('rw', [db.customers, db.vehicles, db.import_history] as any, async () => {
      const total = processedRows.length;
      for (let i = 0; i < total; i++) {
        const row = processedRows[i];
        if (!row.isValid || row.actionType === 'skip') {
          if (!row.isValid) errorCount++;
          else skippedCount++;
          continue;
        }

        const normalizedPhone = normalizePhoneNumber(row.phone) || row.phone;

        // Check if customer exists by id or phone
        let existing: Customer | undefined = undefined;
        if (row.existingCustomerId) {
          existing = await db.customers.get(row.existingCustomerId);
        }
        if (!existing && normalizedPhone) {
          existing = (await db.customers.toArray()).find(
            (c) => normalizePhoneNumber(c.phone) === normalizedPhone
          );
        }

        const customerId = existing?.id || `c-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const customerRecord: Customer = {
          id: customerId,
          name: row.name.trim(),
          phone: normalizedPhone,
          email: row.email?.trim() || existing?.email || undefined,
          address: row.address?.trim() || existing?.address || undefined,
          points: row.points !== undefined ? Number(row.points) : (existing?.points || 0),
          total_visits: existing?.total_visits || 0,
          total_spending: existing?.total_spending || 0,
          status: existing?.status || 'active',
          created_at: existing?.created_at || now,
          updated_at: now,
        };

        await db.customers.put(customerRecord);

        if (existing) {
          updatedCount++;
        } else {
          insertedCount++;
        }

        // Add Vehicle if plate_number exists
        if (row.plate_number && row.plate_number.trim() !== '') {
          const plate = row.plate_number.toUpperCase().trim();
          const existingVeh = (await db.vehicles.where('customer_id').equals(customerId).toArray()).find(
            (v) => v.plate_number === plate
          );

          const vehicleRecord: Vehicle = {
            id: existingVeh?.id || `v-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
            customer_id: customerId,
            plate_number: plate,
            brand: (row.brand || existingVeh?.brand || 'Mobil').trim(),
            model: (row.model || existingVeh?.model || '-').trim(),
            vehicle_type: (row.vehicle_type || existingVeh?.vehicle_type || 'Mobil').trim(),
            color: row.color?.trim() || existingVeh?.color || undefined,
            notes: row.notes?.trim() || existingVeh?.notes || undefined,
            created_at: existingVeh?.created_at || now,
            updated_at: now,
          };
          await db.vehicles.put(vehicleRecord);
        }

        if (progressCallback && (i % 50 === 0 || i === total - 1)) {
          progressCallback(i + 1, total, Math.round(((i + 1) / total) * 100));
        }
      }

      // Record Import History
      const historyItem: ImportHistoryItem = {
        id: `imp-${Date.now()}`,
        file_name: fileName,
        total_rows: processedRows.length,
        new_records: insertedCount,
        updated_records: updatedCount,
        duplicate_records: processedRows.filter((r) => r.isDuplicateInFile).length,
        error_records: errorCount,
        imported_by: importedBy,
        imported_by_name: importedByName || 'Admin',
        created_at: now,
        status: errorCount === 0 ? 'success' : insertedCount > 0 ? 'partial' : 'failed',
      };

      await db.import_history.put(historyItem);
    });

    const historyItems = await db.import_history.orderBy('created_at').reverse().toArray();

    return {
      success: true,
      successCount: insertedCount + updatedCount,
      insertedCount,
      updatedCount,
      skippedCount,
      errorCount,
      historyItem: historyItems[0],
    };
  }

  static async getImportHistory(): Promise<ImportHistoryItem[]> {
    await initLocalDatabase();
    return await db.import_history.orderBy('created_at').reverse().toArray();
  }

  static async clearImportHistory(): Promise<void> {
    await initLocalDatabase();
    await db.import_history.clear();
  }
}
