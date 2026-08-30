import React, { useState } from 'react';
import { User, Phone, Mail, Shield, LogOut, Database, RefreshCw, Key, Sparkles } from 'lucide-react';
import { useAuth, ROLE_LABELS } from '../../contexts/AuthContext';
import { ConfigModal } from '../../components/common/ConfigModal';
import { isSupabaseConfigured } from '../../lib/supabase';
import { useToast } from '../../contexts/ToastContext';

export const ProfilePage: React.FC = () => {
  const { user, role, logout } = useAuth();
  const { success } = useToast();
  const [isConfigOpen, setIsConfigOpen] = useState(false);

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="pb-2 border-b border-stone-800">
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Profil & Pengaturan Akun
        </h1>
        <p className="text-xs sm:text-sm text-stone-400 mt-1">
          Informasi identitas akun dan konfigurasi koneksi database.
        </p>
      </div>

      {/* User Card */}
      <div className="bg-[#181818] border border-stone-800 rounded-3xl p-6 space-y-6 shadow-2xl">
        <div className="flex items-center gap-4">
          {user?.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user.name}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-orange-500/50"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-orange-500/20 text-orange-400 font-black text-xl flex items-center justify-center border border-orange-500/30">
              {user?.name?.substring(0, 2).toUpperCase() || 'U'}
            </div>
          )}

          <div>
            <h2 className="text-xl font-bold text-white">{user?.name || 'Pengguna Radiance'}</h2>
            <span className="inline-block mt-1 text-xs font-bold px-3 py-1 rounded-full bg-orange-500/15 text-orange-400 border border-orange-500/30">
              {role ? ROLE_LABELS[role] : 'Customer'}
            </span>
          </div>
        </div>

        <div className="space-y-3 pt-4 border-t border-stone-800 text-xs">
          <div className="flex justify-between items-center py-2 border-b border-stone-800/60">
            <span className="text-stone-400">Nomor WhatsApp:</span>
            <span className="font-mono text-white font-bold">{user?.phone || '081274208301'}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-stone-800/60">
            <span className="text-stone-400">Email:</span>
            <span className="text-white font-medium">{user?.email || '-'}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-stone-800/60">
            <span className="text-stone-400">Database Engine:</span>
            <span className="text-orange-400 font-semibold">
              {isSupabaseConfigured ? 'Supabase PostgreSQL Cloud' : 'Standalone Local / Offline Demo'}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => setIsConfigOpen(true)}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-[#121212] hover:bg-stone-800 text-stone-200 border border-stone-700 rounded-2xl text-xs font-bold transition-colors"
          >
            <Database className="w-4 h-4 text-orange-400" />
            Pengaturan Supabase
          </button>
          <button
            onClick={() => logout()}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 rounded-2xl text-xs font-bold transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Keluar / Logout
          </button>
        </div>
      </div>

      {/* Workshop Brand Footnote */}
      <div className="bg-[#121212] border border-stone-800/80 rounded-3xl p-5 text-center text-xs text-stone-400 space-y-1">
        <p className="font-bold text-white">RADIANCE CARWASH & AUTODETAILING</p>
        <p>Owner: Kevin · WhatsApp: 081274208301</p>
        <p className="text-[11px] text-stone-400 mt-2">
          Sistem manajemen operasional carwash & autodetailing production-ready untuk Vercel & Supabase.
        </p>
      </div>

      <ConfigModal isOpen={isConfigOpen} onClose={() => setIsConfigOpen(false)} />
    </div>
  );
};
