import React from 'react';
import {
  Clock,
  PlusCircle,
  Users,
  User,
  Car,
  Award,
  Gift,
  FileSpreadsheet,
  LayoutDashboard,
  DollarSign,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface BottomNavProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentPath, onNavigate }) => {
  const { role } = useAuth();

  const getMobileItems = () => {
    switch (role) {
      case 'kasir':
        return [
          { label: 'Antrean', path: '/kasir', icon: Clock },
          { label: 'Order Baru', path: '/kasir/new', icon: PlusCircle, isPrimary: true },
          { label: 'Customer', path: '/customers', icon: Users },
          { label: 'Profil', path: '/profile', icon: User },
        ];
      case 'helper':
        return [
          { label: 'Home', path: '/helper', icon: LayoutDashboard },
          { label: 'Order Saya', path: '/helper', icon: Car, isPrimary: true },
          { label: 'Bonus', path: '/helper?tab=bonuses', icon: Award },
          { label: 'Profil', path: '/profile', icon: User },
        ];
      case 'customer':
        return [
          { label: 'Beranda', path: '/customer', icon: LayoutDashboard },
          { label: 'Cucian', path: '/customer?tab=active', icon: Clock, isPrimary: true },
          { label: 'Riwayat', path: '/customer?tab=history', icon: FileSpreadsheet },
          { label: 'Reward', path: '/customer?tab=rewards', icon: Gift },
          { label: 'Profil', path: '/profile', icon: User },
        ];
      case 'admin_operasional':
        return [
          { label: 'Antrean', path: '/operasional', icon: Clock },
          { label: 'Order Baru', path: '/kasir/new', icon: PlusCircle, isPrimary: true },
          { label: 'Helper', path: '/operasional?tab=helpers', icon: Users },
          { label: 'Pelanggan', path: '/customers', icon: Users },
        ];
      case 'admin_keuangan':
        return [
          { label: 'Keuangan', path: '/keuangan', icon: DollarSign },
          { label: 'Pengeluaran', path: '/keuangan?tab=expenses', icon: FileSpreadsheet, isPrimary: true },
          { label: 'Bonus', path: '/keuangan?tab=bonuses', icon: Award },
          { label: 'Laporan', path: '/keuangan?tab=reports', icon: FileSpreadsheet },
        ];
      case 'super_admin':
      default:
        return [
          { label: 'Dashboard', path: '/admin', icon: LayoutDashboard },
          { label: 'Antrean', path: '/operasional', icon: Clock },
          { label: 'Order Baru', path: '/kasir/new', icon: PlusCircle, isPrimary: true },
          { label: 'Keuangan', path: '/keuangan', icon: DollarSign },
          { label: 'Pelanggan', path: '/customers', icon: Users },
        ];
    }
  };

  const items = getMobileItems();

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#121212]/95 backdrop-blur-xl border-t border-stone-800/90 px-2 py-1.5 flex items-center justify-around">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = currentPath === item.path || (item.path !== '/' && currentPath.startsWith(item.path.split('?')[0]));

        if (item.isPrimary) {
          return (
            <button
              key={item.label}
              onClick={() => onNavigate(item.path)}
              className="flex flex-col items-center justify-center -mt-5"
            >
              <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-orange-600 to-amber-500 text-white flex items-center justify-center shadow-lg shadow-orange-500/40 active:scale-95 transition-transform border-2 border-[#121212]">
                <Icon className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-bold text-orange-400 mt-1">
                {item.label}
              </span>
            </button>
          );
        }

        return (
          <button
            key={item.label}
            onClick={() => onNavigate(item.path)}
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-colors ${
              isActive ? 'text-orange-400 font-bold' : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-medium mt-0.5 whitespace-nowrap">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
