import React, { createContext, useContext, useState, useEffect } from 'react';
import { Profile, UserRole } from '../types';
import { RadianceDataService } from '../services/dataService';

interface AuthContextType {
  user: Profile | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, password?: string) => Promise<{ success: boolean; message?: string }>;
  loginAsRole: (role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  switchUser: (profileId: string) => Promise<void>;
  availableProfiles: Profile[];
  refreshProfiles: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const ROLE_DEFAULT_PATHS: Record<UserRole, string> = {
  super_admin: '/admin',
  admin_operasional: '/operasional',
  admin_keuangan: '/keuangan',
  kasir: '/kasir',
  helper: '/helper',
  customer: '/customer',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin / Owner',
  admin_operasional: 'Admin Operasional',
  admin_keuangan: 'Admin Keuangan',
  kasir: 'Kasir',
  helper: 'Helper / Tukang Cuci',
  customer: 'Customer',
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<Profile | null>(null);
  const [availableProfiles, setAvailableProfiles] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshProfiles = async () => {
    try {
      const profiles = await RadianceDataService.getProfiles();
      setAvailableProfiles(profiles);
      return profiles;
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
          if (found) {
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

  const login = async (identifier: string, _password?: string): Promise<{ success: boolean; message?: string }> => {
    setIsLoading(true);
    try {
      const cleaned = identifier.replace(/\D/g, '');
      const profiles = await refreshProfiles();

      // Find by phone or exact match
      const matched = profiles.find((p) => {
        const pClean = p.phone.replace(/\D/g, '');
        return (
          p.phone === identifier ||
          pClean === cleaned ||
          p.name.toLowerCase() === identifier.toLowerCase()
        );
      });

      if (matched) {
        setUser(matched);
        localStorage.setItem('radiance_active_user_id', matched.id);
        setIsLoading(false);
        return { success: true };
      }

      // Check if it matches customer phone
      const cust = await RadianceDataService.findCustomerByPhone(identifier);
      if (cust) {
        // Create or find customer profile
        const custProfile: Profile = {
          id: `p-${cust.id}`,
          name: cust.name,
          phone: cust.phone,
          role: 'customer',
          status: 'active',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        await RadianceDataService.saveProfile(custProfile);
        setUser(custProfile);
        localStorage.setItem('radiance_active_user_id', custProfile.id);
        setIsLoading(false);
        return { success: true };
      }

      setIsLoading(false);
      return { success: false, message: 'Nomor telepon atau akun tidak ditemukan.' };
    } catch (e: any) {
      setIsLoading(false);
      return { success: false, message: e.message || 'Gagal login.' };
    }
  };

  const loginAsRole = async (role: UserRole) => {
    setIsLoading(true);
    const profiles = await refreshProfiles();
    const target = profiles.find((p) => p.role === role);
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
