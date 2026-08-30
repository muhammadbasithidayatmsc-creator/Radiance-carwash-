import React from 'react';
import {
  LayoutDashboard,
  Car,
  PlusCircle,
  Users,
  DollarSign,
  Gift,
  Wrench,
  UserCheck,
  FileSpreadsheet,
  Clock,
  Camera,
  Award,
  Sparkles,
  Database,
  Layers,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface SidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentPath, onNavigate }) => {
  const { role } = useAuth();

  // Navigation config per role
  const getNavItems = () => {
    switch (role) {
      case 'super_admin':
        return [
          { label: 'Overview Dashboard', path: '/admin', icon: LayoutDashboard },
          { label: 'Antrean Operasional', path: '/operasional', icon: Clock },
          { label: 'Kasir (Order Baru)', path: '/kasir/new', icon: PlusCircle },
          { label: 'Keuangan & Laporan', path: '/keuangan', icon: DollarSign },
          { label: 'Data Pelanggan', path: '/customers', icon: Users },
          { label: 'Katalog Layanan', path: '/services', icon: Wrench },
          { label: 'Manajemen User / Tim', path: '/users', icon: UserCheck },
          { label: 'Loyalty & Reward', path: '/rewards', icon: Gift },
        ];
      case 'admin_operasional':
        return [
          { label: 'Antrean & QC', path: '/operasional', icon: Clock },
          { label: 'Order Baru (Kasir)', path: '/kasir/new', icon: PlusCircle },
          { label: 'Tim Helper', path: '/operasional?tab=helpers', icon: UserCheck },
          { label: 'Data Pelanggan', path: '/customers', icon: Users },
          { label: 'Katalog Layanan', path: '/services', icon: Wrench },
        ];
      case 'admin_keuangan':
        return [
          { label: 'Dashboard Keuangan', path: '/keuangan', icon: DollarSign },
          { label: 'Pengeluaran (Expense)', path: '/keuangan?tab=expenses', icon: FileSpreadsheet },
          { label: 'Bonus Helper', path: '/keuangan?tab=bonuses', icon: Award },
          { label: 'Laporan & Export Excel', path: '/keuangan?tab=reports', icon: FileSpreadsheet },
          { label: 'Data Pelanggan', path: '/customers', icon: Users },
        ];
      case 'kasir':
        return [
          { label: 'Antrean Cucian', path: '/kasir', icon: Clock },
          { label: 'Buat Order Baru', path: '/kasir/new', icon: PlusCircle },
          { label: 'Cari & Input Pelanggan', path: '/customers', icon: Users },
          { label: 'Katalog Layanan', path: '/services', icon: Wrench },
        ];
      case 'helper':
        return [
          { label: 'Order Saya', path: '/helper', icon: Car },
          { label: 'Foto Before / After', path: '/helper', icon: Camera },
          { label: 'Bonus Saya', path: '/helper?tab=bonuses', icon: Award },
        ];
      case 'customer':
        return [
          { label: 'Tracking Cucian Live', path: '/customer', icon: Clock },
          { label: 'Riwayat Transaksi', path: '/customer?tab=history', icon: FileSpreadsheet },
          { label: 'Poin & Tukar Reward', path: '/customer?tab=rewards', icon: Gift },
          { label: 'Profil Saya', path: '/profile', icon: Users },
        ];
      default:
        return [];
    }
  };

  const navItems = getNavItems();

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-[#111111] border-r border-stone-800/80 min-h-[calc(100vh-61px)] p-4 shrink-0 justify-between">
      <div className="space-y-6">
        <div className="px-3">
          <p className="text-[11px] font-bold text-stone-400 uppercase tracking-widest">
            Menu Navigasi
          </p>
        </div>

        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPath === item.path || currentPath.startsWith(item.path.split('?')[0]);
            return (
              <button
                key={item.label}
                onClick={() => onNavigate(item.path)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left ${
                  isActive
                    ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20 font-bold'
                    : 'text-stone-400 hover:text-white hover:bg-stone-800/70'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-stone-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Info Card */}
      <div className="bg-[#181818] border border-stone-800/90 rounded-2xl p-3.5 text-xs text-stone-400 space-y-1">
        <div className="flex items-center gap-1.5 text-orange-400 font-bold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Radiance Autocare</span>
        </div>
        <p className="text-[11px] text-stone-400 leading-snug">
          Workshop Carwash & Detailing modern dengan pelacakan presisi.
        </p>
        <p className="text-[10px] text-stone-400 font-mono pt-1">
          WA Owner: 081274208301
        </p>
      </div>
    </aside>
  );
};
