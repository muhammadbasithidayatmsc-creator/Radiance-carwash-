import { db, initLocalDatabase } from '../lib/db';
import { Payment, PaymentMethod, PaymentStatus, Order } from '../types';

export class PaymentService {
  static async getPayments(orderId?: string): Promise<Payment[]> {
    await initLocalDatabase();
    if (orderId) {
      return await db.payments.where('order_id').equals(orderId).toArray();
    }
    return await db.payments.toArray();
  }

  static async recordPayment(
    inputOrOrderId:
      | {
          order_id: string;
          amount: number;
          payment_method?: PaymentMethod;
          notes?: string;
          created_by?: string;
        }
      | string,
    paramAmount?: number,
    paramMethod?: PaymentMethod,
    paramCreatedBy?: string,
    paramNotes?: string
  ): Promise<{ payment: Payment; order: Order }> {
    await initLocalDatabase();
    const now = new Date().toISOString();

    let orderId: string;
    let amount: number;
    let paymentMethod: PaymentMethod = 'cash';
    let createdBy: string | undefined;
    let notes: string | undefined;

    if (typeof inputOrOrderId === 'string') {
      orderId = inputOrOrderId;
      amount = Number(paramAmount || 0);
      paymentMethod = paramMethod || 'cash';
      createdBy = paramCreatedBy;
      notes = paramNotes;
    } else {
      orderId = inputOrOrderId.order_id;
      amount = Number(inputOrOrderId.amount || 0);
      paymentMethod = inputOrOrderId.payment_method || 'cash';
      createdBy = inputOrOrderId.created_by;
      notes = inputOrOrderId.notes;
    }

    const order = await db.orders.get(orderId);
    if (!order) throw new Error('Order tidak ditemukan');

    const newPaidAmount = (order.paid_amount || 0) + amount;
    const newRemaining = Math.max(0, order.total - newPaidAmount);

    let paymentStatus: PaymentStatus = 'belum_bayar';
    if (newPaidAmount >= order.total) {
      paymentStatus = 'lunas';
    } else if (newPaidAmount > 0) {
      paymentStatus = 'dp';
    }

    const paymentRecord: Payment = {
      id: `pay-${Date.now()}`,
      order_id: orderId,
      amount,
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      paid_at: now,
      created_by: createdBy,
      notes,
    };

    await db.transaction('rw', [db.payments, db.orders] as any, async () => {
      await db.payments.put(paymentRecord);
      await db.orders.update(orderId, {
        paid_amount: newPaidAmount,
        remaining_amount: newRemaining,
        payment_status: paymentStatus,
        updated_at: now,
      });
    });

    const updatedOrder = (await db.orders.get(orderId))!;
    return {
      payment: paymentRecord,
      order: updatedOrder,
    };
  }
}
