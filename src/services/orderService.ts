import { db, initLocalDatabase } from '../lib/db';
import {
  Order,
  OrderItem,
  OrderStatus,
  OrderProgress,
  VehiclePhoto,
  Payment,
  PaymentMethod,
  PaymentStatus,
  Service,
  Customer,
  Vehicle,
  Profile,
} from '../types';
import { generateInvoiceNumber, getProgressPercentage } from '../utils/format';
import { compressImage } from '../utils/image';
import { CustomerService } from './customerService';

export interface CreateOrderPayload {
  customer_id?: string;
  vehicle_id?: string;
  service_id?: string;
  serviceId?: string;
  items?: OrderItem[];
  cashier_id?: string;
  cashierId?: string;
  helper_id?: string;
  helperId?: string;
  notes?: string;
  discount?: number;
  subtotal?: number;
  total?: number;
  paidAmount?: number;
  paymentMethod?: PaymentMethod;
  initial_payment?: {
    amount: number;
    method: PaymentMethod;
  };
  // Atomic Customer/Vehicle fields if creating on the fly
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  plateNumber?: string;
  brand?: string;
  model?: string;
  vehicleType?: string;
  color?: string;
}

export class OrderService {
  // Service Catalog
  static async getServices(): Promise<Service[]> {
    await initLocalDatabase();
    return await db.services.toArray();
  }

  static async getServiceById(id: string): Promise<Service | undefined> {
    await initLocalDatabase();
    return await db.services.get(id);
  }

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
      description: service.description || '',
      category: service.category || 'carwash',
      price: Number(service.price),
      duration_minutes: service.duration_minutes ? Number(service.duration_minutes) : 45,
      points: service.points !== undefined ? Number(service.points) : 10,
      helper_bonus: bonus,
      bonus_helper: bonus,
      status: service.status || 'active',
      created_at: existing?.created_at || service.created_at || now,
      updated_at: now,
    };
    await db.services.put(record);
    return record;
  }

  static async deleteService(id: string): Promise<boolean> {
    await initLocalDatabase();
    await db.services.delete(id);
    return true;
  }

  // Orders Management
  static async getOrders(filters?: {
    status?: OrderStatus | 'all' | 'active' | 'completed';
    customerId?: string;
    helperId?: string;
    date?: string;
    search?: string;
  }): Promise<Order[]> {
    await initLocalDatabase();
    const orders = await db.orders.toArray();
    const customers = await db.customers.toArray();
    const vehicles = await db.vehicles.toArray();
    const services = await db.services.toArray();
    const profiles = await db.profiles.toArray();
    const allProgress = await db.order_progress.toArray();
    const allPhotos = await db.vehicle_photos.toArray();
    const allPayments = await db.payments.toArray();

    const customerMap = new Map(customers.map((c) => [c.id, c]));
    const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));
    const serviceMap = new Map(services.map((s) => [s.id, s]));
    const profileMap = new Map(profiles.map((p) => [p.id, p]));

    let populatedOrders: Order[] = orders.map((o) => {
      const cust = customerMap.get(o.customer_id);
      const veh = vehicleMap.get(o.vehicle_id);
      const srv = serviceMap.get(o.service_id);
      const cashier = o.cashier_id ? profileMap.get(o.cashier_id) : undefined;
      const helper = o.helper_id ? profileMap.get(o.helper_id) : undefined;
      const progress = allProgress.filter((p) => p.order_id === o.id).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      const photos = allPhotos.filter((p) => p.order_id === o.id);
      const payments = allPayments.filter((p) => p.order_id === o.id);

      return {
        ...o,
        customer: cust,
        vehicle: veh,
        service: srv,
        cashier,
        helper,
        progress,
        photos,
        payments,
      };
    });

    if (filters) {
      if (filters.status && filters.status !== 'all') {
        if (filters.status === 'active') {
          populatedOrders = populatedOrders.filter(
            (o) => o.status !== 'selesai' && o.status !== 'diambil_customer' && o.status !== 'dibatalkan'
          );
        } else if (filters.status === 'completed') {
          populatedOrders = populatedOrders.filter((o) => o.status === 'selesai' || o.status === 'diambil_customer');
        } else {
          populatedOrders = populatedOrders.filter((o) => o.status === filters.status);
        }
      }

      if (filters.customerId) {
        populatedOrders = populatedOrders.filter((o) => o.customer_id === filters.customerId);
      }

      if (filters.helperId) {
        populatedOrders = populatedOrders.filter((o) => o.helper_id === filters.helperId);
      }

      if (filters.date) {
        populatedOrders = populatedOrders.filter((o) => o.created_at.startsWith(filters.date!));
      }

      if (filters.search) {
        const q = filters.search.toLowerCase().trim();
        populatedOrders = populatedOrders.filter((o) => {
          const inv = (o.invoice_number || '').toLowerCase();
          const custName = (o.customer?.name || '').toLowerCase();
          const custPhone = (o.customer?.phone || '').toLowerCase();
          const plate = (o.vehicle?.plate_number || '').toLowerCase();
          const car = `${o.vehicle?.brand || ''} ${o.vehicle?.model || ''}`.toLowerCase();
          const serviceName = (o.service?.name || '').toLowerCase();
          const helperName = (o.helper?.name || '').toLowerCase();
          return (
            inv.includes(q) ||
            custName.includes(q) ||
            custPhone.includes(q) ||
            plate.includes(q) ||
            car.includes(q) ||
            serviceName.includes(q) ||
            helperName.includes(q)
          );
        });
      }
    }

    return populatedOrders.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  static async getOrderById(id: string): Promise<Order | undefined> {
    const orders = await this.getOrders();
    return orders.find((o) => o.id === id);
  }

  static async getOrderByInvoice(invoiceNumber: string): Promise<Order | undefined> {
    const orders = await this.getOrders();
    return orders.find(
      (o) => (o.invoice_number || '').toLowerCase() === invoiceNumber.toLowerCase().trim()
    );
  }

  static async createOrder(orderInput: CreateOrderPayload): Promise<Order> {
    await initLocalDatabase();
    const now = new Date().toISOString();

    let primaryServiceId = orderInput.service_id || orderInput.serviceId;
    let service = primaryServiceId ? await db.services.get(primaryServiceId) : undefined;

    let items: OrderItem[] = orderInput.items || [];

    if (items.length > 0) {
      if (!primaryServiceId) {
        primaryServiceId = items[0].service_id;
      }
      if (!service) {
        service = await db.services.get(primaryServiceId);
      }
    } else if (service) {
      items = [
        {
          id: `item-${Date.now()}`,
          service_id: service.id,
          service_name: service.name,
          service_category: service.category,
          service_price: service.price,
          service_description: service.description,
          quantity: 1,
          subtotal: service.price,
          helper_bonus: service.bonus_helper || service.helper_bonus || 0,
          benefits: service.benefits,
        },
      ];
    } else {
      throw new Error('Layanan tidak ditemukan');
    }

    // Compute subtotal, points, helper bonus
    const calculatedSubtotal = items.reduce((acc, it) => acc + (it.subtotal || it.service_price * (it.quantity || 1)), 0);
    const calculatedBonus = items.reduce((acc, it) => acc + (it.helper_bonus || 0) * (it.quantity || 1), 0);
    const calculatedPoints = Math.max(10, Math.floor(calculatedSubtotal / 10000));

    // 1. Resolve or Create Customer
    let customerId = orderInput.customer_id;
    if (!customerId && orderInput.customerPhone) {
      const existingCust = await CustomerService.findCustomerByPhone(orderInput.customerPhone);
      if (existingCust) {
        customerId = existingCust.id;
      } else {
        const newCust = await CustomerService.saveCustomer({
          name: orderInput.customerName || 'Customer',
          phone: orderInput.customerPhone,
          address: orderInput.customerAddress,
        });
        customerId = newCust.id;
      }
    } else if (!customerId) {
      const newCust = await CustomerService.saveCustomer({
        name: orderInput.customerName || 'Walk-In Customer',
        phone: orderInput.customerPhone || `081${Date.now().toString().substring(5)}`,
      });
      customerId = newCust.id;
    }

    // 2. Resolve or Create Vehicle
    let vehicleId = orderInput.vehicle_id;
    if (!vehicleId && orderInput.plateNumber && customerId) {
      const vehicles = await db.vehicles.where('customer_id').equals(customerId).toArray();
      const existingVeh = vehicles.find(
        (v) => v.plate_number.toUpperCase() === orderInput.plateNumber!.toUpperCase().trim()
      );
      if (existingVeh) {
        vehicleId = existingVeh.id;
      } else {
        const newVeh = await CustomerService.addVehicle({
          customer_id: customerId,
          plate_number: orderInput.plateNumber,
          brand: orderInput.brand || 'Mobil',
          model: orderInput.model || '-',
          vehicle_type: orderInput.vehicleType || 'Mobil',
          color: orderInput.color,
        });
        vehicleId = newVeh.id;
      }
    }

    const totalOrdersCount = await db.orders.count();
    const invoiceNumber = generateInvoiceNumber(totalOrdersCount + 1);
    const orderId = `ord-${Date.now()}`;

    const subtotal = orderInput.subtotal !== undefined ? orderInput.subtotal : calculatedSubtotal;
    const discount = orderInput.discount || 0;
    const total = orderInput.total !== undefined ? orderInput.total : Math.max(0, subtotal - discount);

    let paidAmount = 0;
    let paymentMethod: PaymentMethod = orderInput.paymentMethod || 'cash';

    if (orderInput.paidAmount !== undefined && orderInput.paidAmount > 0) {
      paidAmount = orderInput.paidAmount;
    } else if (orderInput.initial_payment && orderInput.initial_payment.amount > 0) {
      paidAmount = orderInput.initial_payment.amount;
      paymentMethod = orderInput.initial_payment.method;
    }

    let paymentStatus: PaymentStatus = 'belum_bayar';
    if (paidAmount >= total) {
      paymentStatus = 'lunas';
    } else if (paidAmount > 0) {
      paymentStatus = 'dp';
    }

    const remainingAmount = Math.max(0, total - paidAmount);
    const cashierId = orderInput.cashier_id || orderInput.cashierId;
    const helperId = orderInput.helper_id || orderInput.helperId;

    const orderRecord: Order = {
      id: orderId,
      invoice_number: invoiceNumber,
      customer_id: customerId!,
      vehicle_id: vehicleId || '',
      service_id: primaryServiceId!,
      items: items,
      cashier_id: cashierId,
      helper_id: helperId,
      status: 'kendaraan_masuk',
      progress_percentage: getProgressPercentage('kendaraan_masuk'),
      subtotal,
      discount,
      total,
      paid_amount: paidAmount,
      remaining_amount: remainingAmount,
      payment_status: paymentStatus,
      notes: orderInput.notes,
      created_at: now,
      updated_at: now,
    };

    await db.transaction(
      'rw',
      [db.orders, db.order_progress, db.payments, db.customers, db.employee_bonuses] as any,
      async () => {
        await db.orders.put(orderRecord);

        // Initial Progress Log
        await db.order_progress.put({
          id: `prog-${Date.now()}-1`,
          order_id: orderId,
          status: 'kendaraan_masuk',
          percentage: getProgressPercentage('kendaraan_masuk'),
          note: 'Kendaraan diterima oleh kasir & masuk antrean.',
          updated_by: cashierId,
          created_at: now,
        });

        // Payment record if any
        if (paidAmount > 0) {
          await db.payments.put({
            id: `pay-${Date.now()}`,
            order_id: orderId,
            amount: paidAmount,
            payment_method: paymentMethod,
            payment_status: paymentStatus,
            paid_at: now,
            created_by: cashierId,
          });
        }

        // Update customer total visits & spending
        const customer = await db.customers.get(customerId!);
        if (customer) {
          await (db.customers as any).update(customerId!, {
            total_visits: (customer.total_visits || 0) + 1,
            total_spending: (customer.total_spending || 0) + total,
            points: (customer.points || 0) + calculatedPoints,
            updated_at: now,
          });
        }

        // Create initial bonus entry if helper is assigned
        if (helperId && calculatedBonus > 0) {
          await db.employee_bonuses.put({
            id: `bon-${Date.now()}`,
            employee_id: helperId,
            order_id: orderId,
            amount: calculatedBonus,
            status: 'pending',
            bonus_date: now.split('T')[0],
            created_at: now,
          });
        }
      }
    );

    return (await this.getOrderById(orderId))!;
  }

  static async updateOrderStatus(
    orderId: string,
    newStatus: OrderStatus,
    updatedBy?: string,
    note?: string
  ): Promise<Order> {
    await initLocalDatabase();
    const now = new Date().toISOString();
    const order = await db.orders.get(orderId);
    if (!order) throw new Error('Order tidak ditemukan');

    const progressPercentage = getProgressPercentage(newStatus);
    const isCompleted = newStatus === 'selesai' || newStatus === 'diambil_customer';

    await db.transaction('rw', [db.orders, db.order_progress, db.employee_bonuses] as any, async () => {
      await db.orders.update(orderId, {
        status: newStatus,
        progress_percentage: progressPercentage,
        updated_at: now,
        completed_at: isCompleted ? (order.completed_at || now) : order.completed_at,
      });

      await db.order_progress.put({
        id: `prog-${Date.now()}`,
        order_id: orderId,
        status: newStatus,
        percentage: progressPercentage,
        note: note || `Status diperbarui ke: ${newStatus}`,
        updated_by: updatedBy,
        created_at: now,
      });
    });

    return (await this.getOrderById(orderId))!;
  }

  static async assignHelper(orderId: string, helperId: string): Promise<Order> {
    await initLocalDatabase();
    const now = new Date().toISOString();
    const order = await db.orders.get(orderId);
    if (!order) throw new Error('Order tidak ditemukan');

    const service = await db.services.get(order.service_id);

    await db.transaction('rw', [db.orders, db.employee_bonuses] as any, async () => {
      await db.orders.update(orderId, {
        helper_id: helperId,
        updated_at: now,
      });

      if (service && service.helper_bonus > 0) {
        const existingBonus = await db.employee_bonuses.where('order_id').equals(orderId).first();
        if (existingBonus) {
          await db.employee_bonuses.update(existingBonus.id, {
            employee_id: helperId,
            amount: service.helper_bonus,
          });
        } else {
          await db.employee_bonuses.put({
            id: `bon-${Date.now()}`,
            employee_id: helperId,
            order_id: orderId,
            amount: service.helper_bonus,
            status: 'pending',
            bonus_date: now.split('T')[0],
            created_at: now,
          });
        }
      }
    });

    return (await this.getOrderById(orderId))!;
  }

  static async addVehiclePhoto(
    orderId: string,
    stage: 'before' | 'process' | 'after',
    photoFileOrBase64: File | string,
    uploadedBy?: string,
    notes?: string
  ): Promise<VehiclePhoto> {
    await initLocalDatabase();
    const now = new Date().toISOString();
    const base64Data = await compressImage(photoFileOrBase64);

    const record: VehiclePhoto = {
      id: `pht-${Date.now()}`,
      order_id: orderId,
      image_url: base64Data,
      photo_url: base64Data,
      type: stage === 'process' ? 'before' : stage,
      stage,
      uploaded_by: uploadedBy,
      notes,
      created_at: now,
    };

    await db.vehicle_photos.put(record);
    return record;
  }

  static async deleteVehiclePhoto(id: string): Promise<boolean> {
    await initLocalDatabase();
    await db.vehicle_photos.delete(id);
    return true;
  }
}
