import React, { useState, useEffect, useRef } from 'react';
import {
  User,
  Phone,
  Mail,
  Shield,
  Lock,
  Camera,
  Trash2,
  Save,
  CheckCircle2,
  KeyRound,
  Sliders,
  Bell,
  Volume2,
  Globe,
  Palette,
  AlertCircle,
  HardDrive,
  Info,
  Check,
} from 'lucide-react';
import { useAuth, ROLE_LABELS } from '../../contexts/AuthContext';
import { RadianceDataService } from '../../services/dataService';
import { useToast } from '../../contexts/ToastContext';
import { compressImage } from '../../utils/image';
import { UserSettings } from '../../types';

export const ProfilePage: React.FC = () => {
  const { user, role, updateActiveUser } = useAuth();
  const { success, error, info } = useToast();

  // Active Tab: 'profile' | 'security' | 'preferences'
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'preferences'>('profile');

  // Profile Form States
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [address, setAddress] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Security Form States (Password / PIN)
  const [securityType, setSecurityType] = useState<'password' | 'pin'>('password');
  const [oldSecret, setOldSecret] = useState('');
  const [newSecret, setNewSecret] = useState('');
  const [confirmSecret, setConfirmSecret] = useState('');
  const [isSavingSecurity, setIsSavingSecurity] = useState(false);

  // Preferences Form States
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [theme, setTheme] = useState<'dark' | 'dim' | 'contrast'>('dark');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [language, setLanguage] = useState<'id' | 'en'>('id');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // File Input Ref for photo upload
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync state with current authenticated user
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setEmail(user.email || '');
      setUsername(user.username || '');
      setAddress(user.address || '');
      setBio(user.bio || '');
      setAvatarUrl(user.avatar_url);

      // Load user settings
      RadianceDataService.getUserSettings(user.id).then((st) => {
        setSettings(st);
        setTheme(st.theme || 'dark');
        setNotificationsEnabled(st.notifications_enabled ?? true);
        setSoundEnabled(st.sound_enabled ?? true);
        setLanguage(st.language || 'id');
      });
    }
  }, [user]);

  // Handle Photo Upload with Compression
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit before processing
    if (file.size > 8 * 1024 * 1024) {
      error('Ukuran file foto maksimal 8 MB.');
      return;
    }

    try {
      info('Mengompres foto profil...');
      const compressedBase64 = await compressImage(file, 400, 400, 0.85);
      setAvatarUrl(compressedBase64);
      success('Foto berhasil dimuat. Klik "Simpan Perubahan" untuk menyimpan permanen.');
    } catch (err: any) {
      error('Gagal memproses foto: ' + (err.message || 'Format tidak didukung'));
    }
  };

  // Handle Photo Delete
  const handleRemovePhoto = () => {
    setAvatarUrl(undefined);
    if (fileInputRef.current) fileInputRef.current.value = '';
    info('Foto profil dihapus. Klik "Simpan Perubahan" untuk menerapkan.');
  };

  // Handle Save Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!name.trim()) {
      error('Nama lengkap wajib diisi.');
      return;
    }

    if (!phone.trim()) {
      error('Nomor WhatsApp wajib diisi.');
      return;
    }

    setIsSavingProfile(true);
    try {
      const updated = await RadianceDataService.updateMyProfile(user.id, {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        username: username.trim(),
        address: address.trim(),
        bio: bio.trim(),
        avatar_url: avatarUrl,
      });

      // Update in-memory Auth context & storage immediately
      updateActiveUser(updated);
      success('Profil berhasil diperbarui');
    } catch (err: any) {
      error('Gagal menyimpan profil: ' + err.message);
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Handle Save Security (Password / PIN)
  const handleSaveSecurity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!newSecret) {
      error(`Masukkan ${securityType === 'password' ? 'password' : 'PIN'} baru.`);
      return;
    }

    if (securityType === 'pin' && !/^\d{4,8}$/.test(newSecret)) {
      error('PIN harus berupa 4 hingga 8 digit angka.');
      return;
    }

    if (securityType === 'password' && newSecret.length < 4) {
      error('Password minimal 4 karakter.');
      return;
    }

    if (newSecret !== confirmSecret) {
      error(`Konfirmasi ${securityType === 'password' ? 'password' : 'PIN'} baru tidak cocok.`);
      return;
    }

    setIsSavingSecurity(true);
    try {
      const res = await RadianceDataService.changePasswordOrPin(
        user.id,
        oldSecret,
        newSecret,
        securityType
      );

      if (res.success) {
        success(res.message);
        setOldSecret('');
        setNewSecret('');
        setConfirmSecret('');
      } else {
        error(res.message);
      }
    } catch (err: any) {
      error('Gagal mengubah keamanan: ' + err.message);
    } finally {
      setIsSavingSecurity(false);
    }
  };

  // Handle Save Preferences
  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSavingSettings(true);
    try {
      const updated = await RadianceDataService.saveUserSettings(user.id, {
        theme,
        notifications_enabled: notificationsEnabled,
        sound_enabled: soundEnabled,
        language,
      });

      setSettings(updated);
      success('Preferensi akun berhasil disimpan ke IndexedDB.');
    } catch (err: any) {
      error('Gagal menyimpan preferensi: ' + err.message);
    } finally {
      setIsSavingSettings(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      {/* Page Header */}
      <div className="pb-3 border-b border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider">
            <User className="w-4 h-4" />
            Pengaturan Akun Pengguna
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-0.5">
            Profil Saya & Pengaturan
          </h1>
          <p className="text-xs sm:text-sm text-stone-400">
            Kelola data identitas, foto profil, keamanan password/PIN, dan preferensi aplikasi lokal.
          </p>
        </div>

        {/* Local Storage Indicator */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#181818] border border-stone-800 text-xs text-stone-400 self-start sm:self-auto">
          <HardDrive className="w-4 h-4 text-orange-400" />
          <span>Local IndexedDB</span>
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
        </div>
      </div>

      {/* Profile Overview Card */}
      <div className="bg-gradient-to-r from-[#181818] to-[#141414] border border-stone-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row items-center sm:items-start gap-5">
        {/* Avatar Display */}
        <div className="relative group">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={name || user?.name}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-2 border-orange-500 shadow-xl shadow-orange-500/20"
            />
          ) : (
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-orange-500/20 to-amber-500/10 border-2 border-orange-500/30 text-orange-400 font-black text-3xl flex items-center justify-center shadow-lg">
              {name ? name.substring(0, 2).toUpperCase() : user?.name ? user.name.substring(0, 2).toUpperCase() : 'U'}
            </div>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute -bottom-2 -right-2 p-2 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white rounded-2xl shadow-lg transition-transform"
            title="Unggah Foto Baru"
          >
            <Camera className="w-4 h-4" />
          </button>
        </div>

        {/* User Info Overview */}
        <div className="flex-1 text-center sm:text-left space-y-1.5">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <h2 className="text-xl sm:text-2xl font-black text-white">{name || user?.name}</h2>
            <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-orange-500/15 text-orange-400 border border-orange-500/30">
              {role ? ROLE_LABELS[role] : 'Staf'}
            </span>
          </div>

          <p className="text-xs text-stone-400 font-mono">
            {phone || user?.phone} · {email || user?.email || 'email@radiance.local'}
          </p>

          {bio && <p className="text-xs text-stone-300 italic pt-1 max-w-xl">{bio}</p>}

          <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Camera className="w-3.5 h-3.5 text-orange-400" />
              Ganti Foto
            </button>
            {avatarUrl && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold flex items-center gap-1.5 border border-rose-500/20 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus Foto
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-stone-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shrink-0 ${
            activeTab === 'profile'
              ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20'
              : 'text-stone-400 hover:text-white hover:bg-stone-800/60'
          }`}
        >
          <User className="w-4 h-4" />
          Informasi Pribadi
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shrink-0 ${
            activeTab === 'security'
              ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20'
              : 'text-stone-400 hover:text-white hover:bg-stone-800/60'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          Keamanan & Kredensial
        </button>

        <button
          onClick={() => setActiveTab('preferences')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shrink-0 ${
            activeTab === 'preferences'
              ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20'
              : 'text-stone-400 hover:text-white hover:bg-stone-800/60'
          }`}
        >
          <Sliders className="w-4 h-4" />
          Preferensi Tampilan
        </button>
      </div>

      {/* TAB 1: INFORMASI PRIBADI */}
      {activeTab === 'profile' && (
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="border-b border-stone-800/80 pb-3">
            <h3 className="font-extrabold text-white text-base">Edit Data Profil</h3>
            <p className="text-xs text-stone-400 mt-0.5">
              Perubahan profil akan disimpan langsung ke database IndexedDB lokal di perangkat Anda.
            </p>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Nama Lengkap */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama lengkap Anda"
                  className="w-full px-4 py-3 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white placeholder-stone-400 text-xs focus:outline-none focus:border-orange-500 transition-colors"
                />
              </div>

              {/* Nomor WhatsApp */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Nomor WhatsApp *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <Phone className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full pl-10 pr-4 py-3 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white placeholder-stone-400 text-xs focus:outline-none focus:border-orange-500 font-mono transition-colors"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Email (Opsional)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@radiance.id"
                    className="w-full pl-10 pr-4 py-3 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white placeholder-stone-400 text-xs focus:outline-none focus:border-orange-500 transition-colors"
                  />
                </div>
              </div>

              {/* Username */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Username Login
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="username_anda"
                  className="w-full px-4 py-3 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white placeholder-stone-400 text-xs focus:outline-none focus:border-orange-500 font-mono transition-colors"
                />
              </div>
            </div>

            {/* Role (Read-only notice) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                Role / Hak Akses Pengguna (Hanya dapat diubah oleh Super Admin)
              </label>
              <div className="flex items-center gap-2 px-4 py-3 bg-[#111111] border border-stone-800 rounded-2xl text-stone-300 text-xs">
                <Shield className="w-4 h-4 text-orange-400 shrink-0" />
                <span className="font-bold text-white">
                  Role Saat Ini: {role ? ROLE_LABELS[role] : 'Staf'}
                </span>
                <span className="text-[11px] text-stone-400 ml-auto">Terkunci (Read-Only)</span>
              </div>
            </div>

            {/* Alamat */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                Alamat / Domisili
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Jl. Contoh Alamat No. 123"
                className="w-full px-4 py-3 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white placeholder-stone-400 text-xs focus:outline-none focus:border-orange-500 transition-colors"
              />
            </div>

            {/* Bio / Catatan Singkat */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                Bio / Catatan Staf
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Spesialisasi detailing, pengalaman, atau catatan tugas..."
                className="w-full px-4 py-2.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white placeholder-stone-400 text-xs focus:outline-none focus:border-orange-500 transition-colors resize-none"
              />
            </div>

            <div className="pt-3 border-t border-stone-800 flex justify-end">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="px-6 py-3 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-extrabold rounded-2xl text-xs shadow-lg shadow-orange-500/25 flex items-center gap-2 transition-all"
              >
                <Save className="w-4 h-4" />
                {isSavingProfile ? 'Menyimpan...' : 'SIMPAN PERUBAHAN'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: KEAMANAN (PASSWORD & PIN) */}
      {activeTab === 'security' && (
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="border-b border-stone-800/80 pb-3">
            <h3 className="font-extrabold text-white text-base">Ubah Password / PIN Lokal</h3>
            <p className="text-xs text-stone-400 mt-0.5">
              Gunakan password atau PIN untuk mengamankan akun saat login di perangkat ini.
            </p>
          </div>

          {/* Security Notice */}
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-start gap-2.5">
            <Info className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
            <div>
              <p className="font-bold">Keamanan Local-First Hashing</p>
              <p className="text-[11px] text-amber-300/80 mt-0.5">
                Password dan PIN di-hash menggunakan algoritma SHA-256 secara lokal. Versi lokal — keamanan akun bergantung pada keamanan perangkat fisik.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveSecurity} className="space-y-4 max-w-md">
            {/* Toggle Password or PIN */}
            <div className="flex gap-2 p-1 bg-[#0D0D0D] border border-stone-800 rounded-2xl">
              <button
                type="button"
                onClick={() => setSecurityType('password')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-colors ${
                  securityType === 'password'
                    ? 'bg-orange-500 text-white shadow-md'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                Password Akun
              </button>
              <button
                type="button"
                onClick={() => setSecurityType('pin')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-colors ${
                  securityType === 'pin'
                    ? 'bg-orange-500 text-white shadow-md'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                PIN Angka Cepat
              </button>
            </div>

            {/* Password / PIN Lama */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                {securityType === 'password' ? 'Password' : 'PIN'} Lama (Kosongkan jika baru pertama kali)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={securityType === 'password' ? 'password' : 'text'}
                  maxLength={securityType === 'pin' ? 8 : 64}
                  value={oldSecret}
                  onChange={(e) => setOldSecret(e.target.value)}
                  placeholder={`Masukkan ${securityType === 'password' ? 'password' : 'PIN'} lama`}
                  className="w-full pl-10 pr-4 py-3 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white placeholder-stone-400 text-xs focus:outline-none focus:border-orange-500 transition-colors"
                />
              </div>
            </div>

            {/* Password / PIN Baru */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                {securityType === 'password' ? 'Password' : 'PIN'} Baru *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                  <KeyRound className="w-4 h-4" />
                </div>
                <input
                  type={securityType === 'password' ? 'password' : 'text'}
                  required
                  maxLength={securityType === 'pin' ? 8 : 64}
                  value={newSecret}
                  onChange={(e) => setNewSecret(e.target.value)}
                  placeholder={`Masukkan ${securityType === 'password' ? 'password' : 'PIN'} baru`}
                  className="w-full pl-10 pr-4 py-3 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white placeholder-stone-400 text-xs focus:outline-none focus:border-orange-500 transition-colors"
                />
              </div>
            </div>

            {/* Konfirmasi Password / PIN Baru */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                Konfirmasi {securityType === 'password' ? 'Password' : 'PIN'} Baru *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <input
                  type={securityType === 'password' ? 'password' : 'text'}
                  required
                  maxLength={securityType === 'pin' ? 8 : 64}
                  value={confirmSecret}
                  onChange={(e) => setConfirmSecret(e.target.value)}
                  placeholder={`Ulangi ${securityType === 'password' ? 'password' : 'PIN'} baru`}
                  className="w-full pl-10 pr-4 py-3 bg-[#0D0D0D] border border-stone-800 rounded-2xl text-white placeholder-stone-400 text-xs focus:outline-none focus:border-orange-500 transition-colors"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-stone-800">
              <button
                type="submit"
                disabled={isSavingSecurity}
                className="px-6 py-3 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-extrabold rounded-2xl text-xs shadow-lg shadow-orange-500/25 flex items-center gap-2 transition-all"
              >
                <Lock className="w-4 h-4" />
                {isSavingSecurity ? 'Menyimpan...' : `UPDATE ${securityType === 'password' ? 'PASSWORD' : 'PIN'}`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: PREFERENSI (TEMA, NOTIFIKASI, BAHASA) */}
      {activeTab === 'preferences' && (
        <div className="bg-[#181818] border border-stone-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="border-b border-stone-800/80 pb-3">
            <h3 className="font-extrabold text-white text-base">Preferensi Aplikasi</h3>
            <p className="text-xs text-stone-400 mt-0.5">
              Sesuaikan pengalaman antarmuka dan notifikasi sistem operasional.
            </p>
          </div>

          <form onSubmit={handleSavePreferences} className="space-y-6 max-w-xl">
            {/* Mode Tampilan / Tema */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400">
                Mode Tampilan Visual
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'dark', label: 'Dark Automotive', desc: 'Hitam Pekat & Oranye' },
                  { id: 'dim', label: 'Dim Charcoal', desc: 'Abu-abu Gelap Lembut' },
                  { id: 'contrast', label: 'High Contrast', desc: 'Kontras Maksimal' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTheme(item.id as any)}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      theme === item.id
                        ? 'bg-orange-500/15 border-orange-500 text-white shadow-md shadow-orange-500/10'
                        : 'bg-[#0D0D0D] border-stone-800 text-stone-400 hover:border-stone-700'
                    }`}
                  >
                    <p className="font-bold text-xs">{item.label}</p>
                    <p className="text-[10px] text-stone-400 mt-0.5">{item.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Notifikasi & Suara */}
            <div className="space-y-3 pt-4 border-t border-stone-800">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400">
                Notifikasi & Audio Alert
              </label>

              <div className="space-y-2">
                <label className="flex items-center justify-between p-3.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl cursor-pointer hover:border-stone-700 transition-colors">
                  <div className="flex items-center gap-3">
                    <Bell className="w-4 h-4 text-orange-400" />
                    <div>
                      <p className="text-xs font-bold text-white">Notifikasi Order & Progres Cucian</p>
                      <p className="text-[11px] text-stone-400">Tampilkan popup saat order selesai atau helper menyelesaikan tahapan</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={notificationsEnabled}
                    onChange={(e) => setNotificationsEnabled(e.target.checked)}
                    className="w-4 h-4 accent-orange-500 rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 bg-[#0D0D0D] border border-stone-800 rounded-2xl cursor-pointer hover:border-stone-700 transition-colors">
                  <div className="flex items-center gap-3">
                    <Volume2 className="w-4 h-4 text-orange-400" />
                    <div>
                      <p className="text-xs font-bold text-white">Efek Suara Antrean</p>
                      <p className="text-[11px] text-stone-400">Bunyikan chime audio saat mobil baru masuk atau antrean dipanggil</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={soundEnabled}
                    onChange={(e) => setSoundEnabled(e.target.checked)}
                    className="w-4 h-4 accent-orange-500 rounded cursor-pointer"
                  />
                </label>
              </div>
            </div>

            {/* Bahasa */}
            <div className="space-y-2 pt-4 border-t border-stone-800">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400">
                Bahasa Sistem
              </label>
              <div className="flex gap-3">
                {[
                  { id: 'id', label: 'Bahasa Indonesia (Utama)' },
                  { id: 'en', label: 'English (US)' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLanguage(item.id as any)}
                    className={`flex-1 p-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                      language === item.id
                        ? 'bg-orange-500 text-white border-orange-500 shadow-md'
                        : 'bg-[#0D0D0D] border-stone-800 text-stone-400 hover:text-white'
                    }`}
                  >
                    <Globe className="w-4 h-4" />
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-stone-800">
              <button
                type="submit"
                disabled={isSavingSettings}
                className="px-6 py-3 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-extrabold rounded-2xl text-xs shadow-lg shadow-orange-500/25 flex items-center gap-2 transition-all"
              >
                <Save className="w-4 h-4" />
                {isSavingSettings ? 'Menyimpan...' : 'SIMPAN PREFERENSI'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Workshop Brand & Local Architecture Footnote */}
      <div className="bg-[#121212] border border-stone-800/80 rounded-3xl p-5 text-center text-xs text-stone-400 space-y-1">
        <p className="font-bold text-white tracking-wide">RADIANCE CARWASH & AUTODETAILING</p>
        <p className="text-orange-400/90 font-medium">Local-First IndexedDB Architecture · Dexie.js Engine</p>
        <p className="text-[11px] text-stone-400 max-w-lg mx-auto mt-1">
          Semua data tersimpan secara lokal dan persisten di browser perangkat Anda tanpa server database online eksternal.
        </p>
      </div>
    </div>
  );
};
