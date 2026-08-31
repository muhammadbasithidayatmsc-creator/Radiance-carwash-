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
  Edit2,
  KeyRound,
  Trash2,
  Power,
  Search,
  Filter,
} from 'lucide-react';
import { Profile, UserRole } from '../../types';
import { RadianceDataService } from '../../services/dataService';
import { ROLE_LABELS, useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

export const UsersPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { success, error, info } = useToast();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('all');

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
  const [resettingSecretProfile, setResettingSecretProfile] = useState<Profile | null>(null);

  // Add User Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [address, setAddress] = useState('');
  const [bio, setBio] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('helper');
  const [initialPassword, setInitialPassword] = useState('');

  // Reset Secret Form State
  const [newSecret, setNewSecret] = useState('');
  const [secretType, setSecretType] = useState<'password' | 'pin'>('password');

  const allowedRoles: UserRole[] = [
    'super_admin',
    'admin_operasional',
    'admin_keuangan',
    'kasir',
    'helper',
  ];

  const loadProfiles = async () => {
    try {
      const list = await RadianceDataService.getProfiles();
      // Filter out any leftover legacy customer role
      const valid = list.filter((p) => p.role !== ('customer' as any));
      setProfiles(valid);
    } catch (e: any) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadProfiles();
  }, []);

  // Handle Create User
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      error('Nama dan Nomor WhatsApp wajib diisi');
      return;
    }

    try {
      await RadianceDataService.createProfile({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || `${phone.replace(/\D/g, '')}@radiance.local`,
        username: username.trim() || `user_${phone.slice(-4)}`,
        address: address.trim(),
        bio: bio.trim(),
        role: selectedRole,
        initialPassword: initialPassword || undefined,
      });

      success(`Akun staf "${name}" (${ROLE_LABELS[selectedRole]}) berhasil ditambahkan ke database.`);
      setIsAddModalOpen(false);
      setName('');
      setPhone('');
      setEmail('');
      setUsername('');
      setAddress('');
      setBio('');
      setInitialPassword('');
      setSelectedRole('helper');
      loadProfiles();
    } catch (err: any) {
      error('Gagal membuat user: ' + err.message);
    }
  };

  // Handle Edit User (Super Admin only)
  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProfile) return;

    try {
      await RadianceDataService.updateProfileByAdmin(editingProfile.id, {
        name: editingProfile.name.trim(),
        phone: editingProfile.phone.trim(),
        email: editingProfile.email?.trim(),
        username: editingProfile.username?.trim(),
        address: editingProfile.address?.trim(),
        bio: editingProfile.bio?.trim(),
        role: editingProfile.role,
        status: editingProfile.status,
      });

      success(`Profil & Role "${editingProfile.name}" berhasil diperbarui.`);
      setEditingProfile(null);
      loadProfiles();
    } catch (err: any) {
      error('Gagal mengupdate user: ' + err.message);
    }
  };

  // Handle Reset Password / PIN (Super Admin only)
  const handleResetSecret = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resettingSecretProfile || !newSecret) return;

    try {
      const res = await RadianceDataService.adminResetSecret(
        resettingSecretProfile.id,
        newSecret,
        secretType
      );

      if (res.success) {
        success(res.message);
        setResettingSecretProfile(null);
        setNewSecret('');
      } else {
        error(res.message);
      }
    } catch (err: any) {
      error('Gagal me-reset: ' + err.message);
    }
  };

  // Toggle Active/Inactive
  const handleToggleStatus = async (p: Profile) => {
    if (p.id === currentUser?.id) {
      error('Anda tidak dapat menonaktifkan akun yang sedang aktif digunakan.');
      return;
    }

    const nextStatus = p.status === 'active' ? 'inactive' : 'active';
    try {
      await RadianceDataService.toggleUserStatus(p.id, nextStatus);
      success(`Status akun ${p.name} diubah menjadi: ${nextStatus === 'active' ? 'Aktif' : 'Nonaktif'}`);
      loadProfiles();
    } catch (err: any) {
      error('Gagal mengubah status: ' + err.message);
    }
  };

  // Delete User
  const handleDeleteUser = async (p: Profile) => {
    if (p.id === currentUser?.id) {
      error('Anda tidak dapat menghapus akun Anda sendiri.');
      return;
    }
    if (p.role === 'super_admin' && profiles.filter((x) => x.role === 'super_admin').length <= 1) {
      error('Sistem harus memiliki minimal 1 akun Super Admin.');
      return;
    }

    if (window.confirm(`Hapus akun staf "${p.name}" dari sistem?`)) {
      try {
        await RadianceDataService.deleteProfile(p.id);
        success(`Akun "${p.name}" berhasil dihapus.`);
        loadProfiles();
      } catch (err: any) {
        error('Gagal menghapus user: ' + err.message);
      }
    }
  };

  const filteredProfiles = profiles.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.phone.includes(searchQuery) ||
      (p.username && p.username.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.email && p.email.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesRole = selectedRoleFilter === 'all' || p.role === selectedRoleFilter;

    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider">
            <UserCheck className="w-4 h-4" />
            Manajemen Tim & Hak Akses
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-0.5">
            Daftar Karyawan & User Sistem
          </h1>
          <p className="text-xs sm:text-sm text-stone-400">
            Kelola data staf operasional dan hak akses 5 role internal: Super Admin, Operasional, Keuangan, Kasir, dan Helper.
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-extrabold rounded-2xl text-xs shadow-lg shadow-orange-500/25 transition-all self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          Tambah Staf Baru
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Cari berdasarkan nama, WhatsApp, username, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-[#181818] border border-stone-800 rounded-2xl text-white placeholder-stone-400 text-xs focus:outline-none focus:border-orange-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-stone-400" />
          <select
            value={selectedRoleFilter}
            onChange={(e) => setSelectedRoleFilter(e.target.value)}
            className="px-3 py-2.5 bg-[#181818] border border-stone-800 rounded-2xl text-white text-xs font-semibold focus:outline-none focus:border-orange-500"
          >
            <option value="all">Semua Role ({profiles.length})</option>
            {allowedRoles.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Profiles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProfiles.map((p) => (
          <div
            key={p.id}
            className={`bg-[#181818] border rounded-3xl p-5 space-y-4 shadow-xl transition-all flex flex-col justify-between ${
              p.status === 'inactive'
                ? 'border-stone-800/50 opacity-60'
                : 'border-stone-800 hover:border-orange-500/40'
            }`}
          >
            <div>
              {/* Profile Top Row */}
              <div className="flex items-start gap-3">
                {p.avatar_url ? (
                  <img
                    src={p.avatar_url}
                    alt={p.name}
                    className="w-12 h-12 rounded-2xl object-cover border border-stone-700 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-500/30 text-orange-400 font-extrabold text-sm flex items-center justify-center shrink-0">
                    {(p.name || 'U').substring(0, 2).toUpperCase()}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="font-bold text-white text-sm truncate">{p.name}</h3>
                    <span
                      className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                        p.status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      {p.status === 'active' ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>

                  <span className="inline-block mt-1 text-[10px] uppercase font-black tracking-wider px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20 truncate max-w-full">
                    {ROLE_LABELS[p.role]}
                  </span>
                </div>
              </div>

              {/* Bio & Details */}
              <div className="space-y-1.5 text-xs text-stone-400 pt-3 mt-3 border-t border-stone-800/80">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <span className="font-mono text-stone-300">{p.phone || '-'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <span className="text-stone-300 truncate">{p.email || '-'}</span>
                </div>
                {p.username && (
                  <div className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    <span className="text-stone-300 font-mono">@{p.username}</span>
                  </div>
                )}
                {p.bio && <p className="text-[11px] text-stone-400 italic pt-1 line-clamp-2">{p.bio}</p>}
              </div>
            </div>

            {/* Action Buttons (Super Admin Controls) */}
            <div className="pt-3 border-t border-stone-800/80 flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={() => setEditingProfile(p)}
                className="px-2.5 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-[11px] font-bold flex items-center gap-1 transition-colors"
                title="Edit Profil & Role"
              >
                <Edit2 className="w-3 h-3 text-orange-400" />
                Edit
              </button>

              <button
                type="button"
                onClick={() => {
                  setResettingSecretProfile(p);
                  setNewSecret('');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-[11px] font-bold flex items-center gap-1 transition-colors"
                title="Reset Password / PIN"
              >
                <KeyRound className="w-3 h-3 text-amber-400" />
                Reset Sandi
              </button>

              <button
                type="button"
                onClick={() => handleToggleStatus(p)}
                className={`p-1.5 rounded-xl text-xs transition-colors ${
                  p.status === 'active'
                    ? 'bg-stone-800 hover:bg-rose-500/20 text-stone-400 hover:text-rose-400'
                    : 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'
                }`}
                title={p.status === 'active' ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
              >
                <Power className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleDeleteUser(p)}
                className="p-1.5 rounded-xl bg-stone-800 hover:bg-rose-500/20 text-stone-400 hover:text-rose-400 text-xs transition-colors"
                title="Hapus Akun"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal 1: Tambah Staf Baru */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#181818] border border-stone-800 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <h3 className="font-bold text-white text-base">Tambah Anggota Tim Baru</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-stone-400 hover:text-white">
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
                  className="w-full px-3.5 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white text-xs focus:outline-none focus:border-orange-500"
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
                  className="w-full px-3.5 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white text-xs focus:outline-none focus:border-orange-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="email@radiance.local"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white text-xs focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Username</label>
                  <input
                    type="text"
                    placeholder="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white text-xs focus:outline-none focus:border-orange-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Role / Hak Akses *</label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white text-xs focus:outline-none focus:border-orange-500 font-semibold"
                >
                  {allowedRoles.map((r) => (
                    <option key={r} value={r} className="bg-[#181818]">
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">
                  Password Awal (Opsional)
                </label>
                <input
                  type="password"
                  placeholder="Kosongkan jika belum ingin diset"
                  value={initialPassword}
                  onChange={(e) => setInitialPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white text-xs focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Alamat</label>
                <input
                  type="text"
                  placeholder="Domisili staf"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white text-xs focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="flex-1 py-2.5 bg-stone-800 text-stone-300 rounded-2xl font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-2xl font-extrabold shadow-lg"
                >
                  Simpan Staf
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Edit Staf & Ubah Role (Super Admin Only) */}
      {editingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#181818] border border-stone-800 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <h3 className="font-bold text-white text-base">Edit Akun Staf & Role</h3>
              <button onClick={() => setEditingProfile(null)} className="text-stone-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateUser} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Nama Lengkap *</label>
                <input
                  type="text"
                  value={editingProfile.name}
                  onChange={(e) => setEditingProfile({ ...editingProfile, name: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white text-xs focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Nomor WhatsApp *</label>
                <input
                  type="text"
                  value={editingProfile.phone}
                  onChange={(e) => setEditingProfile({ ...editingProfile, phone: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white text-xs focus:outline-none focus:border-orange-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Email</label>
                  <input
                    type="email"
                    value={editingProfile.email || ''}
                    onChange={(e) => setEditingProfile({ ...editingProfile, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white text-xs focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-stone-400 mb-1">Username</label>
                  <input
                    type="text"
                    value={editingProfile.username || ''}
                    onChange={(e) => setEditingProfile({ ...editingProfile, username: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white text-xs focus:outline-none focus:border-orange-500 font-mono"
                  />
                </div>
              </div>

              {/* Role Change - Authorized for Super Admin */}
              <div>
                <label className="block font-bold uppercase text-orange-400 mb-1">
                  Ubah Hak Akses / Role (Super Admin Auth)
                </label>
                <select
                  value={editingProfile.role}
                  onChange={(e) => setEditingProfile({ ...editingProfile, role: e.target.value as UserRole })}
                  className="w-full px-3.5 py-2.5 bg-[#0D0D0D] border border-orange-500/50 rounded-2xl text-white text-xs focus:outline-none focus:border-orange-500 font-bold"
                >
                  {allowedRoles.map((r) => (
                    <option key={r} value={r} className="bg-[#181818]">
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Status Akun</label>
                <select
                  value={editingProfile.status}
                  onChange={(e) => setEditingProfile({ ...editingProfile, status: e.target.value as any })}
                  className="w-full px-3.5 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white text-xs focus:outline-none focus:border-orange-500"
                >
                  <option value="active">Aktif</option>
                  <option value="inactive">Nonaktif</option>
                </select>
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">Alamat</label>
                <input
                  type="text"
                  value={editingProfile.address || ''}
                  onChange={(e) => setEditingProfile({ ...editingProfile, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white text-xs focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProfile(null)}
                  className="flex-1 py-2.5 bg-stone-800 text-stone-300 rounded-2xl font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-2xl font-extrabold shadow-lg"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Reset Password / PIN */}
      {resettingSecretProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#181818] border border-stone-800 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <h3 className="font-bold text-white text-base">
                Reset Kredensial: {resettingSecretProfile.name}
              </h3>
              <button onClick={() => setResettingSecretProfile(null)} className="text-stone-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleResetSecret} className="space-y-4 text-xs">
              <div className="flex gap-2 p-1 bg-[#0D0D0D] border border-stone-800 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setSecretType('password')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-colors ${
                    secretType === 'password' ? 'bg-orange-500 text-white' : 'text-stone-400'
                  }`}
                >
                  Password
                </button>
                <button
                  type="button"
                  onClick={() => setSecretType('pin')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-colors ${
                    secretType === 'pin' ? 'bg-orange-500 text-white' : 'text-stone-400'
                  }`}
                >
                  PIN
                </button>
              </div>

              <div>
                <label className="block font-bold uppercase text-stone-400 mb-1">
                  {secretType === 'password' ? 'Password Baru' : 'PIN Baru (4-8 angka)'} *
                </label>
                <input
                  type={secretType === 'password' ? 'password' : 'text'}
                  maxLength={secretType === 'pin' ? 8 : 64}
                  required
                  placeholder={`Masukkan ${secretType === 'password' ? 'password' : 'PIN'} baru untuk staf`}
                  value={newSecret}
                  onChange={(e) => setNewSecret(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white text-xs focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setResettingSecretProfile(null)}
                  className="flex-1 py-2.5 bg-stone-800 text-stone-300 rounded-2xl font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-2xl font-extrabold shadow-lg"
                >
                  Reset Kredensial
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
