import React, { useState } from 'react';
import {
  Car,
  ArrowRight,
  Shield,
  Sparkles,
  Phone,
  Lock,
  Database,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { useAuth, ROLE_LABELS } from '../../contexts/AuthContext';
import { UserRole } from '../../types';
import { useToast } from '../../contexts/ToastContext';
import { ConfigModal } from '../../components/common/ConfigModal';
import { isSupabaseConfigured } from '../../lib/supabase';

interface LoginPageProps {
  onLoginSuccess: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const { login, loginAsRole, availableProfiles } = useAuth();
  const { success, error } = useToast();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier) {
      error('Harap masukkan nomor telepon atau email');
      return;
    }

    setIsLoading(true);
    const res = await login(identifier, password);
    setIsLoading(false);

    if (res.success) {
      success('Selamat datang di RADIANCE Carwash & Autodetailing!');
      onLoginSuccess();
    } else {
      error(res.message || 'Login gagal. Periksa nomor telepon atau akun Anda.');
    }
  };

  const handleQuickRole = async (role: UserRole) => {
    setIsLoading(true);
    await loginAsRole(role);
    setIsLoading(false);
    success(`Masuk sebagai ${ROLE_LABELS[role]}`);
    onLoginSuccess();
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-slate-100 flex flex-col justify-between relative overflow-hidden">
      {/* Automotive Ambient Glow Accents */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-orange-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Bar */}
      <div className="p-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-lg shadow-orange-500/25">
            <Car className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-base font-black tracking-tight text-white leading-none">
              RADIANCE
            </h1>
            <p className="text-[10px] font-bold tracking-widest text-orange-400 uppercase mt-0.5">
              CARWASH & AUTODETAILING
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsConfigOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#1A1A1A] border border-stone-800 hover:border-orange-500/40 text-xs font-semibold text-stone-300 transition-colors"
        >
          <Database className="w-3.5 h-3.5 text-orange-400" />
          <span className="hidden sm:inline">
            {isSupabaseConfigured ? 'Supabase Connected' : 'Demo Mode'}
          </span>
          <span
            className={`w-2 h-2 rounded-full ${
              isSupabaseConfigured ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          />
        </button>
      </div>

      {/* Center Auth Container */}
      <div className="flex-1 flex items-center justify-center p-4 z-10">
        <div className="w-full max-w-md space-y-6">
          {/* Headline */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Sistem Operasional Terintegrasi
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Cuci & Detailing Mobil dengan Tracking Presisi
            </h2>
            <p className="text-xs sm:text-sm text-stone-400 max-w-sm mx-auto">
              Pantau progres, kelola operasional, dan tingkatkan loyalitas pelanggan.
            </p>
          </div>

          {/* Form Card */}
          <div className="bg-[#1B1B1B] border border-stone-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Nomor Telepon / Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <Phone className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    placeholder="Contoh: 081274208301 atau 081234567890"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white placeholder-stone-400 text-sm focus:outline-none focus:border-orange-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type="password"
                    placeholder="Masukkan password akun"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white placeholder-stone-400 text-sm focus:outline-none focus:border-orange-500 transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 bg-orange-500 hover:bg-orange-600 active:scale-[0.98] text-white font-extrabold rounded-2xl text-sm transition-all shadow-xl shadow-orange-500/25 flex items-center justify-center gap-2 group"
              >
                {isLoading ? (
                  <span>Memproses Masuk...</span>
                ) : (
                  <>
                    <span>MASUK</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>

            {/* Quick Demo Role Picker */}
            <div className="pt-4 border-t border-stone-800/80 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400 text-center">
                Atau Pilih Masuk Cepat Sebagai:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { role: 'super_admin' as UserRole, label: 'Super Admin', sub: 'Kevin (Owner)' },
                  { role: 'kasir' as UserRole, label: 'Kasir', sub: 'Siti' },
                  { role: 'helper' as UserRole, label: 'Helper', sub: 'Ahmad' },
                  { role: 'admin_operasional' as UserRole, label: 'Operasional', sub: 'Budi' },
                  { role: 'admin_keuangan' as UserRole, label: 'Keuangan', sub: 'Hendra' },
                  { role: 'customer' as UserRole, label: 'Customer', sub: 'Andi' },
                ].map((item) => (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => handleQuickRole(item.role)}
                    className="p-2.5 rounded-xl bg-[#121212] border border-stone-800 hover:border-orange-500/60 hover:bg-orange-500/10 text-left transition-all text-xs group"
                  >
                    <p className="font-bold text-white group-hover:text-orange-400 leading-tight">
                      {item.label}
                    </p>
                    <p className="text-[10px] text-stone-400 truncate mt-0.5">{item.sub}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="p-6 text-center text-xs text-stone-400 z-10">
        <p>
          RADIANCE CARWASH & AUTODETAILING · Owner: Kevin (081274208301)
        </p>
      </footer>

      {/* Database Modal */}
      <ConfigModal isOpen={isConfigOpen} onClose={() => setIsConfigOpen(false)} />
    </div>
  );
};
