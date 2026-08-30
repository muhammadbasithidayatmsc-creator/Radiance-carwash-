import { db, initLocalDatabase } from '../lib/db';
import { Profile, UserRole } from '../types';

export class AuthService {
  static async getAllProfiles(): Promise<Profile[]> {
    await initLocalDatabase();
    return await db.profiles.toArray();
  }

  static async getHelpers(): Promise<Profile[]> {
    await initLocalDatabase();
    return await db.profiles.where('role').equals('helper').toArray();
  }

  static async getProfileById(id: string): Promise<Profile | undefined> {
    await initLocalDatabase();
    return await db.profiles.get(id);
  }

  static async getProfileByPhone(phone: string): Promise<Profile | undefined> {
    await initLocalDatabase();
    const clean = phone.replace(/\D/g, '');
    const profiles = await db.profiles.toArray();
    return profiles.find((p) => {
      const pClean = p.phone.replace(/\D/g, '');
      return p.phone === phone || pClean === clean;
    });
  }

  static async saveProfile(
    profile: Partial<Profile> & { name: string; phone: string; role: UserRole }
  ): Promise<Profile> {
    await initLocalDatabase();
    const id = profile.id || `p-${Date.now()}`;
    const existing = await db.profiles.get(id);
    const now = new Date().toISOString();
    const record: Profile = {
      id,
      name: profile.name.trim(),
      phone: profile.phone.trim(),
      role: profile.role,
      email: profile.email || `${profile.phone}@radiance.local`,
      avatar_url: profile.avatar_url,
      status: profile.status || 'active',
      created_at: existing?.created_at || profile.created_at || now,
      updated_at: now,
    };
    await db.profiles.put(record);
    return record;
  }

  static async deleteProfile(id: string): Promise<boolean> {
    await initLocalDatabase();
    await db.profiles.delete(id);
    return true;
  }
}
