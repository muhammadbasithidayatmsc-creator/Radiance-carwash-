import { db, initLocalDatabase } from '../lib/db';
import { UserSettings } from '../types';

export class UserSettingsService {
  static async getSettingsByUserId(userId: string): Promise<UserSettings> {
    await initLocalDatabase();
    let settings = await db.user_settings.where('user_id').equals(userId).first();

    if (!settings) {
      settings = {
        id: `set-${userId}`,
        user_id: userId,
        theme: 'dark',
        notifications_enabled: true,
        sound_enabled: true,
        language: 'id',
        updated_at: new Date().toISOString(),
      };
      await db.user_settings.put(settings);
    }

    return settings;
  }

  static async saveSettings(
    userId: string,
    updates: Partial<Omit<UserSettings, 'id' | 'user_id'>>
  ): Promise<UserSettings> {
    await initLocalDatabase();
    const current = await this.getSettingsByUserId(userId);
    const updated: UserSettings = {
      ...current,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    await db.user_settings.put(updated);
    return updated;
  }
}
