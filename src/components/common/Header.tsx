import React, { useState } from 'react';
import {
  Car,
  Bell,
  HardDrive,
  ChevronDown,
  LogOut,
  User,
  Shield,
  Layers,
  Sparkles,
  Settings,
  X,
  CheckCircle2,
} from 'lucide-react';
import { useAuth, ROLE_LABELS } from '../../contexts/AuthContext';
import { UserRole } from '../../types';
import { ConfigModal } from './ConfigModal';
import { useToast } from '../../contexts/ToastContext';

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ currentPath, onNavigate }) => {
  const { user, role, logout, availableProfiles, switchUser, loginAsRole } = useAuth();
  const { info } = useToast();
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const notifications = [
    { id: '1', title: 'Toyota Innova (B 1234 XYZ)', desc: 'Tahapan Finishing & Semir Ban', time: '5m lalu' },
    { id: '2', title: 'Order Selesai', desc: 'Hyundai Ioniq 5 (B 8888 RAD) telah lunas & siap diambil.', time: '20m lalu' },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#0F0F0F]/90 backdrop-blur-md border-b border-stone-800/80 px-4 lg:px-8 py-3 flex items-center justify-between">
        {/* Left: Brand */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (role === 'customer') onNavigate('/customer');
              else if (role === 'helper') onNavigate('/helper');
              else if (role === 'kasir') onNavigate('/kasir');
              else if (role === 'admin_operasional') onNavigate('/operasional');
              else if (role === 'admin_keuangan') onNavigate('/keuangan');
              else onNavigate('/admin');
            }}
            className="flex items-center gap-2.5 group text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-lg shadow-orange-500/20 group-hover:scale-105 transition-transform">
              <Car className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base tracking-tight text-white group-hover:text-orange-400 transition-colors">
                  RADIANCE
                </span>
                <span className="text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-400 border border-orange-500/30 font-bold">
                  PRO
                </span>
              </div>
              <p className="text-[10px] font-semibold tracking-wider text-stone-400 uppercase -mt-0.5">
                CARWASH & DETAILING
              </p>
            </div>
          </button>
        </div>

        {/* Center / Right: Quick Role Switcher Pill & Indicators */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* IndexedDB Database & Backup Management Pill */}
          <button
            onClick={() => setIsConfigOpen(true)}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-stone-900 border border-stone-800 hover:border-orange-500/50 text-xs transition-colors"
            title="Database Local & Backup Management"
          >
            <HardDrive className="w-3.5 h-3.5 text-orange-400" />
            <span className="text-stone-300 text-[11px] font-medium">
              IndexedDB Local
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
          </button>

          {/* Quick Role Switcher (Crucial for testing all 6 roles seamlessly) */}
          <div className="relative">
            <button
              onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#1A1A1A] border border-stone-800 hover:border-orange-500/40 text-xs font-semibold transition-all shadow-sm"
            >
              <Shield className="w-3.5 h-3.5 text-orange-400" />
              <div className="text-left hidden xs:block">
                <span className="text-[10px] text-stone-400 block uppercase leading-none">Role Aktif</span>
                <span className="text-white text-xs font-bold leading-tight">
                  {role ? ROLE_LABELS[role] : 'Pilih Role'}
                </span>
              </div>
              <span className="text-white xs:hidden text-xs font-bold">
                {role ? ROLE_LABELS[role].split('/')[0] : 'Role'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
            </button>

            {isRoleDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-[#181818] border border-stone-800 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="px-3 py-2 border-b border-stone-800 text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                  Ganti Akun & Role Cepat
                </div>
                <div className="space-y-1 py-1 max-h-72 overflow-y-auto">
                  {(
                    [
                      'super_admin',
                      'admin_operasional',
                      'admin_keuangan',
                      'kasir',
                      'helper',
                      'customer',
                    ] as UserRole[]
                  ).map((r) => {
                    const profileForRole = availableProfiles.find((p) => p.role === r);
                    const isCurrent = role === r;
                    return (
                      <button
                        key={r}
                        onClick={() => {
                          loginAsRole(r);
                          setIsRoleDropdownOpen(false);
                          if (r === 'super_admin') onNavigate('/admin');
                          else if (r === 'admin_operasional') onNavigate('/operasional');
                          else if (r === 'admin_keuangan') onNavigate('/keuangan');
                          else if (r === 'kasir') onNavigate('/kasir');
                          else if (r === 'helper') onNavigate('/helper');
                          else if (r === 'customer') onNavigate('/customer');
                          info(`Beralih ke role: ${ROLE_LABELS[r]}`);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors ${
                          isCurrent
                            ? 'bg-orange-500/15 text-orange-400 font-bold border border-orange-500/30'
                            : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                        }`}
                      >
                        <div className="text-left">
                          <p className="font-semibold">{ROLE_LABELS[r]}</p>
                          <p className="text-[10px] text-stone-400">{profileForRole?.name || 'Akun Demo'}</p>
                        </div>
                        {isCurrent && <CheckCircle2 className="w-4 h-4 text-orange-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Notification Bell */}
          <div className="relative">
            <button
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="relative p-2 rounded-xl bg-[#1A1A1A] border border-stone-800 text-stone-300 hover:text-white hover:border-orange-500/40 transition-colors"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-orange-500 animate-ping" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-orange-500" />
            </button>

            {isNotifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-[#181818] border border-stone-800 rounded-2xl shadow-2xl p-3 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center justify-between pb-2 border-b border-stone-800">
                  <span className="text-xs font-bold text-white uppercase tracking-wider">Notifikasi Live</span>
                  <span className="text-[10px] text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded-full font-bold">
                    2 Baru
                  </span>
                </div>
                <div className="space-y-2 py-2">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className="p-2.5 rounded-xl bg-stone-900/90 border border-stone-800 text-xs hover:border-orange-500/30 transition-colors"
                    >
                      <p className="font-bold text-white">{n.title}</p>
                      <p className="text-stone-400 text-[11px] mt-0.5">{n.desc}</p>
                      <span className="text-[10px] text-stone-400 mt-1 block">{n.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User Profile Avatar / Logout */}
          <div className="flex items-center gap-2 pl-1 border-l border-stone-800">
            <button
              onClick={() => onNavigate('/profile')}
              className="flex items-center gap-2 p-1 rounded-xl hover:bg-stone-800/80 transition-colors"
              title={user?.name || 'Profil'}
            >
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.name}
                  className="w-8 h-8 rounded-lg object-cover border border-stone-700"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-stone-800 flex items-center justify-center text-xs font-bold text-orange-400">
                  {user?.name?.substring(0, 2).toUpperCase() || 'U'}
                </div>
              )}
            </button>
            <button
              onClick={() => logout()}
              className="p-2 rounded-xl text-stone-400 hover:text-rose-400 hover:bg-rose-950/20 transition-colors"
              title="Keluar / Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Database Config Modal */}
      <ConfigModal isOpen={isConfigOpen} onClose={() => setIsConfigOpen(false)} />
    </>
  );
};
