import { db, initLocalDatabase } from '../lib/db';
import { Expense, ExpenseCategory } from '../types';
import { compressImage } from '../utils/image';

export class ExpenseService {
  static async getCategories(): Promise<ExpenseCategory[]> {
    await initLocalDatabase();
    return await db.expense_categories.toArray();
  }

  static async saveCategory(category: Partial<ExpenseCategory> & { name: string }): Promise<ExpenseCategory> {
    await initLocalDatabase();
    const record: ExpenseCategory = {
      id: category.id || `c-${Date.now()}`,
      name: category.name.trim(),
      status: category.status || 'active',
      created_at: category.created_at || new Date().toISOString(),
    };
    await db.expense_categories.put(record);
    return record;
  }

  static async deleteCategory(id: string): Promise<boolean> {
    await initLocalDatabase();
    await db.expense_categories.delete(id);
    return true;
  }

  static async getExpenses(filters?: {
    categoryId?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
  }): Promise<Expense[]> {
    await initLocalDatabase();
    const expenses = await db.expenses.toArray();
    const categories = await db.expense_categories.toArray();
    const profiles = await db.profiles.toArray();

    const categoryMap = new Map(categories.map((c) => [c.id, c]));
    const profileMap = new Map(profiles.map((p) => [p.id, p]));

    let list: Expense[] = expenses.map((e) => ({
      ...e,
      category: e.category_id ? categoryMap.get(e.category_id) : undefined,
      creator: e.created_by ? profileMap.get(e.created_by) : undefined,
    }));

    if (filters) {
      if (filters.categoryId && filters.categoryId !== 'all') {
        list = list.filter((e) => e.category_id === filters.categoryId);
      }
      if (filters.startDate) {
        list = list.filter((e) => e.expense_date >= filters.startDate!);
      }
      if (filters.endDate) {
        list = list.filter((e) => e.expense_date <= filters.endDate!);
      }
      if (filters.search) {
        const q = filters.search.toLowerCase().trim();
        list = list.filter(
          (e) =>
            (e.title || '').toLowerCase().includes(q) ||
            (e.description || '').toLowerCase().includes(q) ||
            (e.notes || '').toLowerCase().includes(q) ||
            (e.category?.name || '').toLowerCase().includes(q)
        );
      }
    }

    return list.sort((a, b) => new Date(b.expense_date).getTime() - new Date(a.expense_date).getTime());
  }

  static async saveExpense(
    input: Partial<Expense> & { description: string; amount: number; expense_date: string },
    proofFileOrBase64?: File | string
  ): Promise<Expense> {
    await initLocalDatabase();
    const now = new Date().toISOString();
    let proofUrl = input.proof_url || input.receipt_url;

    if (proofFileOrBase64) {
      proofUrl = await compressImage(proofFileOrBase64);
    }

    const record: Expense = {
      id: input.id || `exp-${Date.now()}`,
      category_id: input.category_id,
      title: input.title?.trim() || input.description.trim(),
      description: input.description.trim(),
      amount: Number(input.amount),
      expense_date: input.expense_date,
      proof_url: proofUrl,
      receipt_url: proofUrl,
      notes: input.notes?.trim() || undefined,
      created_by: input.created_by,
      created_at: input.created_at || now,
    };

    await db.expenses.put(record);
    return record;
  }

  static async deleteExpense(id: string): Promise<boolean> {
    await initLocalDatabase();
    await db.expenses.delete(id);
    return true;
  }
}
