import { db, initLocalDatabase } from '../lib/db';
import { Reward, PointTransaction, Customer } from '../types';

export class RewardService {
  static async getRewards(): Promise<Reward[]> {
    await initLocalDatabase();
    return await db.rewards.toArray();
  }

  static async saveReward(
    reward: Partial<Reward> & {
      name: string;
      points_required?: number;
      points_cost?: number;
    }
  ): Promise<Reward> {
    await initLocalDatabase();
    const pointsCost = reward.points_cost !== undefined ? Number(reward.points_cost) : Number(reward.points_required || 0);
    const record: Reward = {
      id: reward.id || `r-${Date.now()}`,
      name: reward.name.trim(),
      description: reward.description || '',
      points_required: pointsCost,
      points_cost: pointsCost,
      stock: reward.stock !== undefined ? Number(reward.stock) : 100,
      is_active: reward.is_active !== undefined ? reward.is_active : reward.status ? reward.status === 'active' : true,
      status: reward.status || 'active',
      created_at: reward.created_at || new Date().toISOString(),
    };
    await db.rewards.put(record);
    return record;
  }

  static async deleteReward(id: string): Promise<boolean> {
    await initLocalDatabase();
    await db.rewards.delete(id);
    return true;
  }

  static async getPointTransactions(customerId?: string): Promise<PointTransaction[]> {
    await initLocalDatabase();
    if (customerId) {
      return await db.point_transactions
        .where('customer_id')
        .equals(customerId)
        .reverse()
        .sortBy('created_at');
    }
    return await db.point_transactions.orderBy('created_at').reverse().toArray();
  }

  static async redeemReward(
    customerId: string,
    rewardId: string
  ): Promise<{ success: boolean; message: string; remainingPoints?: number }> {
    await initLocalDatabase();
    const now = new Date().toISOString();
    const customer = await db.customers.get(customerId);
    const reward = await db.rewards.get(rewardId);

    if (!customer) return { success: false, message: 'Pelanggan tidak ditemukan' };
    if (!reward) return { success: false, message: 'Reward tidak ditemukan' };

    const pointsCost = reward.points_required || reward.points_cost || 0;
    if (customer.points < pointsCost) {
      return {
        success: false,
        message: `Poin tidak mencukupi. Butuh ${pointsCost} poin, saldo Anda: ${customer.points} poin.`,
      };
    }

    const newPoints = customer.points - pointsCost;

    await db.transaction('rw', [db.customers, db.point_transactions] as any, async () => {
      await (db.customers as any).update(customerId, {
        points: newPoints,
        updated_at: now,
      });

      await db.point_transactions.put({
        id: `pt-${Date.now()}`,
        customer_id: customerId,
        points: -pointsCost,
        transaction_type: 'redeemed',
        description: `Penukaran reward: ${reward.name}`,
        created_at: now,
      });
    });

    return {
      success: true,
      message: `Berhasil menukarkan "${reward.name}"! Sisa saldo poin: ${newPoints}`,
      remainingPoints: newPoints,
    };
  }
}
