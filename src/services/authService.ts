import { db, initLocalDatabase } from '../lib/db';
import { Profile, UserRole } from '../types';
import { hashSecret, verifySecret } from '../utils/crypto';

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

  static async getProfileByPhoneOrUsername(identifier: string): Promise<Profile | undefined> {
    await initLocalDatabase();
    const cleanPhone = identifier.replace(/\D/g, '');
    const cleanLower = identifier.trim().toLowerCase();
    const profiles = await db.profiles.toArray();

    return profiles.find((p) => {
      const pClean = p.phone.replace(/\D/g, '');
      const pUsername = p.username?.toLowerCase();
      const pEmail = p.email?.toLowerCase();
      const pName = p.name.toLowerCase();

      return (
        (cleanPhone && pClean === cleanPhone) ||
        p.phone === identifier ||
        (pUsername && pUsername === cleanLower) ||
        (pEmail && pEmail === cleanLower) ||
        pName === cleanLower
      );
    });
  }

  /**
   * Updates current user's profile information.
   * Note: Role CANNOT be changed through self-profile update.
   */
  static async updateMyProfile(
    userId: string,
    updates: {
      name: string;
      phone: string;
      email?: string;
      username?: string;
      address?: string;
      bio?: string;
      avatar_url?: string;
    }
  ): Promise<Profile> {
    await initLocalDatabase();
    const existing = await db.profiles.get(userId);
    if (!existing) {
      throw new Error('User profile tidak ditemukan di IndexedDB');
    }

    const now = new Date().toISOString();
    const updatedRecord: Profile = {
      ...existing,
      name: updates.name.trim(),
      phone: updates.phone.trim(),
      email: updates.email?.trim() || existing.email,
      username: updates.username?.trim().toLowerCase() || existing.username,
      address: updates.address !== undefined ? updates.address.trim() : existing.address,
      bio: updates.bio !== undefined ? updates.bio.trim() : existing.bio,
      avatar_url: updates.avatar_url !== undefined ? updates.avatar_url : existing.avatar_url,
      updated_at: now,
    };

    await db.profiles.put(updatedRecord);
    return updatedRecord;
  }

  /**
   * Updates password or PIN with verification of old password/PIN
   */
  static async changePasswordOrPin(
    userId: string,
    oldSecret: string,
    newSecret: string,
    type: 'password' | 'pin' = 'password'
  ): Promise<{ success: boolean; message: string }> {
    await initLocalDatabase();
    const existing = await db.profiles.get(userId);
    if (!existing) {
      return { success: false, message: 'User tidak ditemukan' };
    }

    const currentHash = type === 'password' ? existing.password_hash : existing.pin_hash;
    
    // If a hash already exists, verify old secret
    if (currentHash) {
      const isValid = await verifySecret(oldSecret, currentHash);
      if (!isValid) {
        return {
          success: false,
          message: `${type === 'password' ? 'Password' : 'PIN'} lama yang Anda masukkan salah.`,
        };
      }
    }

    const newHash = await hashSecret(newSecret);
    const now = new Date().toISOString();

    if (type === 'password') {
      existing.password_hash = newHash;
    } else {
      existing.pin_hash = newHash;
    }
    existing.updated_at = now;

    await db.profiles.put(existing);
    return {
      success: true,
      message: `${type === 'password' ? 'Password' : 'PIN'} berhasil diperbarui.`,
    };
  }

  /**
   * Super Admin resets password/PIN for any user without old secret verification
   */
  static async adminResetSecret(
    userId: string,
    newSecret: string,
    type: 'password' | 'pin' = 'password'
  ): Promise<{ success: boolean; message: string }> {
    await initLocalDatabase();
    const existing = await db.profiles.get(userId);
    if (!existing) {
      return { success: false, message: 'User tidak ditemukan' };
    }

    const newHash = await hashSecret(newSecret);
    const now = new Date().toISOString();

    if (type === 'password') {
      existing.password_hash = newHash;
    } else {
      existing.pin_hash = newHash;
    }
    existing.updated_at = now;

    await db.profiles.put(existing);
    return {
      success: true,
      message: `${type === 'password' ? 'Password' : 'PIN'} untuk ${existing.name} berhasil di-reset.`,
    };
  }

  /**
   * Super Admin creates a new staff user profile
   */
  static async createProfile(profile: {
    name: string;
    phone: string;
    email?: string;
    username?: string;
    role: UserRole;
    address?: string;
    bio?: string;
    initialPassword?: string;
  }): Promise<Profile> {
    await initLocalDatabase();
    const id = `p-${profile.role}-${Date.now()}`;
    const now = new Date().toISOString();

    let password_hash: string | undefined;
    if (profile.initialPassword) {
      password_hash = await hashSecret(profile.initialPassword);
    }

    const record: Profile = {
      id,
      name: profile.name.trim(),
      phone: profile.phone.trim(),
      email: profile.email?.trim() || `${profile.phone.replace(/\D/g, '')}@radiance.local`,
      username: profile.username?.trim().toLowerCase() || `user_${profile.phone.slice(-4)}`,
      address: profile.address?.trim() || '',
      bio: profile.bio?.trim() || '',
      role: profile.role,
      status: 'active',
      password_hash,
      created_at: now,
      updated_at: now,
    };

    await db.profiles.put(record);

    // Also initialize default user settings
    await db.user_settings.put({
      id: `set-${record.id}`,
      user_id: record.id,
      theme: 'dark',
      notifications_enabled: true,
      sound_enabled: true,
      language: 'id',
      updated_at: now,
    });

    return record;
  }

  /**
   * Super Admin edits an existing user's details and role
   */
  static async updateProfileByAdmin(
    id: string,
    updates: Partial<Profile>
  ): Promise<Profile> {
    await initLocalDatabase();
    const existing = await db.profiles.get(id);
    if (!existing) {
      throw new Error('User profile tidak ditemukan');
    }

    const now = new Date().toISOString();
    const record: Profile = {
      ...existing,
      ...updates,
      updated_at: now,
    };

    await db.profiles.put(record);
    return record;
  }

  static async toggleUserStatus(id: string, status: 'active' | 'inactive'): Promise<Profile> {
    await initLocalDatabase();
    const existing = await db.profiles.get(id);
    if (!existing) {
      throw new Error('User profile tidak ditemukan');
    }

    existing.status = status;
    existing.updated_at = new Date().toISOString();
    await db.profiles.put(existing);
    return existing;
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
      username: profile.username || existing?.username,
      address: profile.address || existing?.address,
      bio: profile.bio || existing?.bio,
      avatar_url: profile.avatar_url || existing?.avatar_url,
      password_hash: profile.password_hash || existing?.password_hash,
      pin_hash: profile.pin_hash || existing?.pin_hash,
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
    await db.user_settings.where('user_id').equals(id).delete();
    return true;
  }
}
