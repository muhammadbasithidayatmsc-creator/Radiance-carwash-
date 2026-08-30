import { db, initLocalDatabase } from '../lib/db';
import { EmployeeBonus, Profile, Order } from '../types';

export class BonusService {
  static async getBonuses(filters?: {
    employeeId?: string;
    status?: 'pending' | 'paid' | 'cancelled' | 'all';
    startDate?: string;
    endDate?: string;
  }): Promise<EmployeeBonus[]> {
    await initLocalDatabase();
    const bonuses = await db.employee_bonuses.toArray();
    const profiles = await db.profiles.toArray();
    const orders = await db.orders.toArray();

    const profileMap = new Map(profiles.map((p) => [p.id, p]));
    const orderMap = new Map(orders.map((o) => [o.id, o]));

    let list: EmployeeBonus[] = bonuses.map((b) => ({
      ...b,
      employee: profileMap.get(b.employee_id),
      order: orderMap.get(b.order_id),
    }));

    if (filters) {
      if (filters.employeeId) {
        list = list.filter((b) => b.employee_id === filters.employeeId);
      }
      if (filters.status && filters.status !== 'all') {
        list = list.filter((b) => b.status === filters.status);
      }
      if (filters.startDate) {
        list = list.filter((b) => b.bonus_date >= filters.startDate!);
      }
      if (filters.endDate) {
        list = list.filter((b) => b.bonus_date <= filters.endDate!);
      }
    }

    return list.sort((a, b) => new Date(b.bonus_date).getTime() - new Date(a.bonus_date).getTime());
  }

  static async updateBonusStatus(id: string, status: 'pending' | 'paid' | 'cancelled'): Promise<void> {
    await initLocalDatabase();
    await db.employee_bonuses.update(id, { status });
  }

  static async batchPayBonuses(bonusIds: string[]): Promise<void> {
    await initLocalDatabase();
    await db.transaction('rw', db.employee_bonuses, async () => {
      for (const id of bonusIds) {
        await db.employee_bonuses.update(id, { status: 'paid' });
      }
    });
  }
}
