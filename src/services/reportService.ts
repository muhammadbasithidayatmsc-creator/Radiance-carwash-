import { db, initLocalDatabase } from '../lib/db';
import { DashboardStats } from '../types';

export class ReportService {
  static async getDashboardStats(): Promise<DashboardStats> {
    await initLocalDatabase();
    const todayStr = new Date().toISOString().split('T')[0];
    const thisMonthStr = todayStr.substring(0, 7);

    const [orders, expenses, bonuses] = await Promise.all([
      db.orders.toArray(),
      db.expenses.toArray(),
      db.employee_bonuses.toArray(),
    ]);

    const todayOrders = orders.filter((o) => o.created_at.startsWith(todayStr));
    const todayCompleted = todayOrders.filter((o) => o.status === 'selesai' || o.status === 'diambil_customer');
    const todayInProgress = orders.filter(
      (o) => o.status !== 'selesai' && o.status !== 'diambil_customer' && o.status !== 'dibatalkan'
    );

    const todayRevenue = todayOrders.reduce((sum, o) => sum + (o.paid_amount || 0), 0);
    const todayExpenses = expenses
      .filter((e) => e.expense_date === todayStr)
      .reduce((sum, e) => sum + (e.amount || 0), 0);
    const todayBonus = bonuses
      .filter((b) => b.bonus_date === todayStr)
      .reduce((sum, b) => sum + (b.amount || 0), 0);

    const monthOrders = orders.filter((o) => o.created_at.startsWith(thisMonthStr));
    const monthRevenue = monthOrders.reduce((sum, o) => sum + (o.paid_amount || 0), 0);
    const monthExpenses = expenses
      .filter((e) => e.expense_date.startsWith(thisMonthStr))
      .reduce((sum, e) => sum + (e.amount || 0), 0);
    const monthBonus = bonuses
      .filter((b) => b.bonus_date.startsWith(thisMonthStr))
      .reduce((sum, b) => sum + (b.amount || 0), 0);

    return {
      todayOrdersCount: todayOrders.length,
      inProgressCount: todayInProgress.length,
      completedTodayCount: todayCompleted.length,
      todayRevenue,
      todayExpenses,
      todayBonus,
      monthRevenue,
      monthExpenses,
      monthBonus,
      netProfit: monthRevenue - monthExpenses,
    };
  }
}
