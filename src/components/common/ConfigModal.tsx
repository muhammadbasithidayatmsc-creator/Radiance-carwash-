import React, { useState, useEffect } from 'react';
import {
  Database,
  Download,
  Upload,
  RefreshCw,
  Trash2,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  AlertTriangle,
  HardDrive,
  ShieldAlert,
} from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { BackupService, DatabaseStats, BackupDataPayload } from '../../services/backupService';
import { PdfService } from '../../services/pdfService';
import { RadianceDataService } from '../../services/dataService';
import { formatDate } from '../../utils/format';

interface ConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ConfigModal: React.FC<ConfigModalProps> = ({ isOpen, onClose }) => {
  const { success, error, info } = useToast();
  const [activeTab, setActiveTab] = useState<'backup' | 'restore' | 'reset' | 'reports'>('backup');
  const [stats, setStats] = useState<DatabaseStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Restore state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [restorePayload, setRestorePayload] = useState<BackupDataPayload | null>(null);
  const [restoreSummary, setRestoreSummary] = useState<Record<string, number> | null>(null);

  // Reset confirmation input
  const [resetConfirmText, setResetConfirmText] = useState('');

  const loadStats = async () => {
    try {
      const s = await BackupService.getDatabaseStats();
      setStats(s);
    } catch (e) {
      console.error('Failed to get database stats', e);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadStats();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleExportJson = async () => {
    setIsLoading(true);
    try {
      await BackupService.exportFullJsonBackup();
      success('File Backup Database JSON berhasil diunduh!');
      await loadStats();
    } catch (e: any) {
      error(e.message || 'Gagal membuat backup');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportExcelAll = async () => {
    setIsLoading(true);
    try {
      await BackupService.exportComprehensiveExcelBackup();
      success('File Excel Master Database berhasil diunduh!');
    } catch (e: any) {
      error(e.message || 'Gagal export Excel');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setIsLoading(true);
    try {
      const res = await BackupService.validateJsonBackup(file);
      if (res.isValid && res.payload) {
        setRestorePayload(res.payload);
        setRestoreSummary(res.summary || null);
        info('File backup valid! Periksa ringkasan sebelum restore.');
      } else {
        error(res.error || 'File backup tidak valid');
        setRestorePayload(null);
        setRestoreSummary(null);
      }
    } catch (e: any) {
      error(e.message || 'Gagal memproses file backup');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExecuteRestore = async () => {
    if (!restorePayload) return;
    setIsLoading(true);
    try {
      const res = await BackupService.restoreFullJsonBackup(restorePayload);
      success(res.message);
      await loadStats();
      setTimeout(() => {
        window.location.reload();
      }, 1200);
    } catch (e: any) {
      error(e.message || 'Gagal memulihkan database');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetFactory = async (resetToSeed: boolean) => {
    if (resetConfirmText.trim().toUpperCase() !== 'HAPUS') {
      error('Ketik "HAPUS" pada kolom konfirmasi untuk melanjutkan.');
      return;
    }

    setIsLoading(true);
    try {
      await BackupService.resetDatabaseToFactory(resetToSeed);
      success(resetToSeed ? 'Database direset ke Data Standar Demo.' : 'Semua data database telah dikosongkan.');
      setResetConfirmText('');
      await loadStats();
      setTimeout(() => {
        window.location.reload();
      }, 1200);
    } catch (e: any) {
      error(e.message || 'Gagal mereset database');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportCustomersPdf = async () => {
    setIsLoading(true);
    try {
      const customers = await RadianceDataService.getCustomers();
      PdfService.generateCustomerDirectoryPdf(customers);
      success('PDF Database Pelanggan berhasil diunduh!');
    } catch (e: any) {
      error(e.message || 'Gagal mengunduh PDF');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportFinancePdf = async () => {
    setIsLoading(true);
    try {
      const orders = await RadianceDataService.getOrders();
      const expenses = await RadianceDataService.getExpenses();
      const bonuses = await RadianceDataService.getBonuses();
      PdfService.generateFinancialReportPdf(orders, expenses, bonuses);
      success('PDF Laporan Keuangan berhasil diunduh!');
    } catch (e: any) {
      error(e.message || 'Gagal mengunduh PDF');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-[#161616] border border-stone-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-stone-800 bg-[#1A1A1A]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-orange-500/10 border border-orange-500/30 text-orange-400">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Manajemen Data & Local Database
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-normal">
                  IndexedDB Local-First
                </span>
              </h2>
              <p className="text-xs text-stone-400">
                Penyimpanan aman di browser (Offline-First) dengan fitur Backup & Restore lengkap
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-white p-2 rounded-lg hover:bg-stone-800 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Live Database Stats Badge Strip */}
        <div className="bg-[#101010] border-b border-stone-800/80 px-5 py-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="bg-stone-900/80 border border-stone-800 rounded-xl p-2">
            <span className="text-[10px] text-stone-400 block uppercase">Pelanggan</span>
            <span className="text-white font-bold text-sm">{stats?.customersCount || 0} Orang</span>
          </div>
          <div className="bg-stone-900/80 border border-stone-800 rounded-xl p-2">
            <span className="text-[10px] text-stone-400 block uppercase">Kendaraan</span>
            <span className="text-white font-bold text-sm">{stats?.vehiclesCount || 0} Unit</span>
          </div>
          <div className="bg-stone-900/80 border border-stone-800 rounded-xl p-2">
            <span className="text-[10px] text-stone-400 block uppercase">Total Order</span>
            <span className="text-white font-bold text-sm">{stats?.ordersCount || 0} Cucian</span>
          </div>
          <div className="bg-stone-900/80 border border-stone-800 rounded-xl p-2">
            <span className="text-[10px] text-stone-400 block uppercase">Foto Dokumentasi</span>
            <span className="text-white font-bold text-sm">{stats?.photosCount || 0} Foto</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-stone-800 bg-[#121212] px-5 gap-4 overflow-x-auto">
          <button
            onClick={() => setActiveTab('backup')}
            className={`py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors shrink-0 ${
              activeTab === 'backup'
                ? 'border-orange-500 text-orange-400 font-bold'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            Backup Data
          </button>
          <button
            onClick={() => setActiveTab('restore')}
            className={`py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors shrink-0 ${
              activeTab === 'restore'
                ? 'border-orange-500 text-orange-400 font-bold'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            Restore Backup
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors shrink-0 ${
              activeTab === 'reports'
                ? 'border-orange-500 text-orange-400 font-bold'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            Export Laporan PDF
          </button>
          <button
            onClick={() => setActiveTab('reset')}
            className={`py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors shrink-0 ${
              activeTab === 'reset'
                ? 'border-rose-500 text-rose-400 font-bold'
                : 'border-transparent text-stone-400 hover:text-rose-400'
            }`}
          >
            Hapus / Reset Data
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto flex-1 text-sm text-stone-300 space-y-4">
          {/* TAB 1: BACKUP */}
          {activeTab === 'backup' && (
            <div className="space-y-4">
              <div className="p-3.5 bg-orange-950/20 border border-orange-500/20 rounded-xl text-xs text-orange-200/90 leading-relaxed">
                Semua data tersimpan aman secara <strong>offline</strong> di IndexedDB peramban Anda. Anda disarankan untuk melakukan backup rutin agar data dapat dipindahkan ke perangkat lain kapan saja.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* JSON Full Backup */}
                <div className="p-4 bg-stone-900/90 border border-stone-800 rounded-2xl space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-white font-bold">
                      <Download className="w-4 h-4 text-orange-400" />
                      <span>Full Backup (JSON)</span>
                    </div>
                    <p className="text-xs text-stone-400 mt-1.5 leading-relaxed">
                      Menyimpan seluruh database (pelanggan, kendaraan, pesanan, riwayat pembayaran, pengeluaran, bonus, foto, dan pengaturan) dalam 1 file JSON siap restore.
                    </p>
                  </div>
                  <button
                    onClick={handleExportJson}
                    disabled={isLoading}
                    className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Unduh File Backup JSON
                  </button>
                </div>

                {/* Multi-Sheet Excel Master */}
                <div className="p-4 bg-stone-900/90 border border-stone-800 rounded-2xl space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-white font-bold">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                      <span>Master Database (Excel)</span>
                    </div>
                    <p className="text-xs text-stone-400 mt-1.5 leading-relaxed">
                      Mengekspor seluruh tabel ke dalam lembar kerja Microsoft Excel multi-sheet terstruktur untuk laporan atau audit.
                    </p>
                  </div>
                  <button
                    onClick={handleExportExcelAll}
                    disabled={isLoading}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    Unduh Master Excel (.xlsx)
                  </button>
                </div>
              </div>

              {stats?.lastBackupDate && (
                <p className="text-[11px] text-stone-400 text-center pt-2">
                  Terakhir melakukan backup: <span className="text-white font-mono">{formatDate(stats.lastBackupDate)}</span>
                </p>
              )}
            </div>
          )}

          {/* TAB 2: RESTORE */}
          {activeTab === 'restore' && (
            <div className="space-y-4">
              <div className="p-3.5 bg-amber-950/20 border border-amber-500/30 rounded-xl text-xs text-amber-200/90 leading-relaxed">
                Pilih file <strong>Radiance_Full_Backup_*.json</strong> yang sebelumnya Anda unduh. Sistem akan memvalidasi integritas data sebelum memulihkan ke IndexedDB.
              </div>

              <div className="border-2 border-dashed border-stone-800 hover:border-orange-500/50 rounded-2xl p-6 text-center transition-colors">
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileChange}
                  className="hidden"
                  id="json-backup-input"
                />
                <label htmlFor="json-backup-input" className="cursor-pointer block space-y-2">
                  <div className="w-12 h-12 rounded-xl bg-orange-500/10 text-orange-400 flex items-center justify-center mx-auto">
                    <Upload className="w-6 h-6" />
                  </div>
                  <p className="font-bold text-white text-xs">
                    {selectedFile ? selectedFile.name : 'Klik untuk memilih file Backup JSON'}
                  </p>
                  <p className="text-[11px] text-stone-400">Format yang didukung: .json</p>
                </label>
              </div>

              {restoreSummary && (
                <div className="p-4 bg-stone-900 border border-stone-800 rounded-xl space-y-3">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>File Valid: Ringkasan Data yang Akan Dipulihkan</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                    {Object.entries(restoreSummary).map(([tbl, count]) => (
                      <div key={tbl} className="p-2 bg-stone-950/60 rounded-lg flex justify-between border border-stone-800/60">
                        <span className="text-stone-400 uppercase">{tbl}:</span>
                        <span className="text-white font-bold">{count} baris</span>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={handleExecuteRestore}
                    disabled={isLoading}
                    className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-orange-500/20"
                  >
                    Pulihkan Data Sekarang (Restore)
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: REPORTS PDF */}
          {activeTab === 'reports' && (
            <div className="space-y-4">
              <p className="text-xs text-stone-400">
                Cetak dan unduh dokumen resmi RADIANCE Carwash dalam format PDF siap cetak:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-stone-900 border border-stone-800 rounded-2xl space-y-3">
                  <div className="flex items-center gap-2 text-white font-bold">
                    <FileText className="w-4 h-4 text-orange-400" />
                    <span>Laporan Keuangan & Operasional</span>
                  </div>
                  <p className="text-xs text-stone-400">
                    Rekapitulasi pendapatan, pengeluaran, bonus helper, serta laba bersih workshop.
                  </p>
                  <button
                    onClick={handleExportFinancePdf}
                    disabled={isLoading}
                    className="w-full py-2 bg-stone-800 hover:bg-orange-500 text-stone-200 hover:text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF Keuangan
                  </button>
                </div>

                <div className="p-4 bg-stone-900 border border-stone-800 rounded-2xl space-y-3">
                  <div className="flex items-center gap-2 text-white font-bold">
                    <FileText className="w-4 h-4 text-orange-400" />
                    <span>Direktori Data Pelanggan</span>
                  </div>
                  <p className="text-xs text-stone-400">
                    Daftar seluruh kontak pelanggan, plat nomor kendaraan, dan status loyalitas.
                  </p>
                  <button
                    onClick={handleExportCustomersPdf}
                    disabled={isLoading}
                    className="w-full py-2 bg-stone-800 hover:bg-orange-500 text-stone-200 hover:text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF Pelanggan
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: RESET / CLEAR */}
          {activeTab === 'reset' && (
            <div className="space-y-4">
              <div className="p-4 bg-rose-950/30 border border-rose-500/30 rounded-2xl space-y-3">
                <div className="flex items-center gap-2 text-rose-400 font-bold">
                  <ShieldAlert className="w-5 h-5" />
                  <span>Zona Bahaya: Reset / Kosongkan Database</span>
                </div>
                <p className="text-xs text-stone-300 leading-relaxed">
                  Tindakan ini akan menghapus data pada IndexedDB lokal. Pastikan Anda telah mengunduh backup JSON sebelum melanjutkan.
                </p>

                <div className="pt-2">
                  <label className="block text-xs text-stone-400 mb-1.5">
                    Ketik <strong>HAPUS</strong> untuk mengonfirmasi tindakan:
                  </label>
                  <input
                    type="text"
                    placeholder="Ketik HAPUS"
                    value={resetConfirmText}
                    onChange={(e) => setResetConfirmText(e.target.value)}
                    className="w-full px-3.5 py-2 bg-black border border-stone-800 rounded-xl text-white text-xs font-mono focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  <button
                    onClick={() => handleResetFactory(true)}
                    disabled={isLoading || resetConfirmText.trim().toUpperCase() !== 'HAPUS'}
                    className="py-2.5 px-3 bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Reset ke Data Standar Demo
                  </button>
                  <button
                    onClick={() => handleResetFactory(false)}
                    disabled={isLoading || resetConfirmText.trim().toUpperCase() !== 'HAPUS'}
                    className="py-2.5 px-3 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Kosongkan Semua Data
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-stone-800 bg-[#141414] flex items-center justify-between text-xs text-stone-400">
          <span>Owner: Kevin (WA: 081274208301)</span>
          <button onClick={onClose} className="text-white hover:underline">
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
