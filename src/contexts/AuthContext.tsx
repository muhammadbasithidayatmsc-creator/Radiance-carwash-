import React, { createContext, useContext, useState, useEffect } from 'react';
import { Profile, UserRole } from '../types';
import { RadianceDataService } from '../services/dataService';
import { verifySecret } from '../utils/crypto';

interface AuthContextType {
  user: Profile | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, secret?: string) => Promise<{ success: boolean; message?: string }>;
  loginAsRole: (role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  switchUser: (profileId: string) => Promise<void>;
  updateActiveUser: (updatedProfile: Profile) => void;
  availableProfiles: Profile[];
  refreshProfiles: () => Promise<Profile[]>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const ROLE_DEFAULT_PATHS: Record<UserRole, string> = {
  super_admin: '/admin',
  admin_operasional: '/operasional',
  admin_keuangan: '/keuangan',
  kasir: '/kasir',
  helper: '/helper',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin / Owner',
  admin_operasional: 'Admin Operasional',
  admin_keuangan: 'Admin Keuangan',
  kasir: 'Kasir',
  helper: 'Helper / Tukang Cuci',
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<Profile | null>(null);
  const [availableProfiles, setAvailableProfiles] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshProfiles = async () => {
    try {
      const profiles = await RadianceDataService.getProfiles();
      // Only staff roles are allowed
      const validProfiles = profiles.filter((p) => p.role !== ('customer' as any));
      setAvailableProfiles(validProfiles);
      return validProfiles;
    } catch {
      return [];
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      setIsLoading(true);
      try {
        const profiles = await refreshProfiles();

        // Check saved profile in local storage
        const savedProfileId = localStorage.getItem('radiance_active_user_id');
        if (savedProfileId) {
          const found = profiles.find((p) => p.id === savedProfileId);
          if (found && found.status === 'active') {
            setUser(found);
            setIsLoading(false);
            return;
          }
        }

        // Default to Super Admin (Kevin) for convenient first launch experience
        const defaultOwner = profiles.find((p) => p.role === 'super_admin') || profiles[0] || null;
        if (defaultOwner) {
          setUser(defaultOwner);
          localStorage.setItem('radiance_active_user_id', defaultOwner.id);
        }
      } catch (err) {
        console.error('Failed to initialize auth', err);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (identifier: string, secret?: string): Promise<{ success: boolean; message?: string }> => {
    setIsLoading(true);
    try {
      const cleanPhone = identifier.replace(/\D/g, '');
      const cleanLower = identifier.trim().toLowerCase();
      const profiles = await refreshProfiles();

      // Find staff user by phone, username, or email
      const matched = profiles.find((p) => {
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

      if (!matched) {
        setIsLoading(false);
        return {
          success: false,
          message: 'Akun staf tidak ditemukan. Pelanggan tidak memiliki akses login ke sistem operasional.',
        };
      }

      if (matched.status === 'inactive') {
        setIsLoading(false);
        return {
          success: false,
          message: 'Akun Anda sedang dinonaktifkan oleh Administrator. Hubungi Super Admin.',
        };
      }

      // If secret (password or PIN) is provided, verify it if hashed secret exists
      if (secret) {
        const hasStoredSecret = matched.password_hash || matched.pin_hash;
        if (hasStoredSecret) {
          const passOk = matched.password_hash ? await verifySecret(secret, matched.password_hash) : false;
          const pinOk = matched.pin_hash ? await verifySecret(secret, matched.pin_hash) : false;

          if (!passOk && !pinOk) {
            setIsLoading(false);
            return {
              success: false,
              message: 'Password atau PIN yang Anda masukkan salah.',
            };
          }
        }
      }

      setUser(matched);
      localStorage.setItem('radiance_active_user_id', matched.id);
      setIsLoading(false);
      return { success: true };
    } catch (e: any) {
      setIsLoading(false);
      return { success: false, message: e.message || 'Gagal login.' };
    }
  };

  const loginAsRole = async (role: UserRole) => {
    setIsLoading(true);
    const profiles = await refreshProfiles();
    const target = profiles.find((p) => p.role === role && p.status === 'active') || profiles.find((p) => p.role === role);
    if (target) {
      setUser(target);
      localStorage.setItem('radiance_active_user_id', target.id);
    }
    setIsLoading(false);
  };

  const switchUser = async (profileId: string) => {
    const profiles = await refreshProfiles();
    const target = profiles.find((p) => p.id === profileId);
    if (target) {
      setUser(target);
      localStorage.setItem('radiance_active_user_id', target.id);
    }
  };

  const updateActiveUser = (updatedProfile: Profile) => {
    setUser(updatedProfile);
    localStorage.setItem('radiance_active_user_id', updatedProfile.id);
    setAvailableProfiles((prev) =>
      prev.map((p) => (p.id === updatedProfile.id ? updatedProfile : p))
    );
  };

  const logout = async () => {
    setUser(null);
    localStorage.removeItem('radiance_active_user_id');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        isAuthenticated: !!user,
        isLoading,
        login,
        loginAsRole,
        logout,
        switchUser,
        updateActiveUser,
        availableProfiles,
        refreshProfiles,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
