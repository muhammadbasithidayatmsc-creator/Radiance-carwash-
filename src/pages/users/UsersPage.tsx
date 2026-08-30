import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Shield,
  PlusCircle,
  Phone,
  Mail,
  User,
  X,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { Profile, UserRole } from '../../types';
import { RadianceDataService } from '../../services/dataService';
import { ROLE_LABELS } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

export const UsersPage: React.FC = () => {
  const { success, error } = useToast();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New User Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('helper');

  const loadProfiles = async () => {
    try {
      const list = await RadianceDataService.getProfiles();
      setProfiles(list);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadProfiles();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) {
      error('Nama dan Nomor WhatsApp staf wajib diisi');
      return;
    }

    try {
      await RadianceDataService.createProfile({
        name,
        email: email || `${phone}@radiance.local`,
        phone,
        role: selectedRole,
      });

      success(`Akun staf "${name}" (${ROLE_LABELS[selectedRole]}) berhasil dibuat!`);
      setIsModalOpen(false);
      setName('');
      setEmail('');
      setPhone('');
      loadProfiles();
    } catch (err: any) {
      error('Gagal membuat user: ' + err.message);
    }
  };

  const rolesList: UserRole[] = [
    'super_admin',
    'admin_operasional',
    'admin_keuangan',
    'kasir',
    'helper',
    'customer',
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider">
            <UserCheck className="w-4 h-4" />
            Manajemen Tim & Hak Akses
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-0.5">
            Daftar Karyawan & User Sistem
          </h1>
          <p className="text-xs sm:text-sm text-stone-400">
            Kelola hak akses 6 tingkatan role: Super Admin, Operasional, Keuangan, Kasir, Helper, dan Customer.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-extrabold rounded-2xl text-xs shadow-lg shadow-orange-500/25 transition-all"
        >
          <PlusCircle className="w-4 h-4" />
          + Tambah Staf Baru
        </button>
      </div>

      {/* Profiles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {profiles.map((p) => (
          <div
            key={p.id}
            className="bg-[#181818] border border-stone-800 hover:border-orange-500/40 rounded-3xl p-5 space-y-4 shadow-xl transition-all"
          >
            <div className="flex items-center gap-3">
              {p.avatar_url ? (
                <img
                  src={p.avatar_url}
                  alt={p.name}
                  className="w-12 h-12 rounded-2xl object-cover border border-stone-700"
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-400 font-bold text-sm flex items-center justify-center">
                  {p.name.substring(0, 2).toUpperCase()}
                </div>
              )}

              <div>
                <h3 className="font-bold text-white text-base leading-tight">{p.name}</h3>
                <span className="inline-block mt-1 text-[10px] uppercase font-extrabold tracking-wider px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20">
                  {ROLE_LABELS[p.role]}
                </span>
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-stone-400 pt-2 border-t border-stone-800/80">
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-stone-400" />
                <span className="font-mono text-stone-300">{p.phone || '-'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-stone-400" />
                <span className="text-stone-300 truncate">{p.email}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add User Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#181818] border border-stone-800 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <h3 className="font-bold text-white text-base">Tambah Anggota Tim Baru</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-stone-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Nama Lengkap *</label>
                <input
                  type="text"
                  placeholder="Nama Karyawan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Nomor WhatsApp *</label>
                <input
                  type="text"
                  placeholder="081274208301"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Email</label>
                <input
                  type="email"
                  placeholder="email@radiance.local"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Role / Peran Sistem *</label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 bg-[#0D0D0D] border border-stone-800 rounded-xl text-white text-xs focus:border-orange-500 font-semibold"
                >
                  {rolesList.map((r) => (
                    <option key={r} value={r} className="bg-[#181818]">
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 bg-stone-800 text-stone-300 rounded-xl font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-extrabold shadow-lg"
                >
                  Simpan Staf
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
