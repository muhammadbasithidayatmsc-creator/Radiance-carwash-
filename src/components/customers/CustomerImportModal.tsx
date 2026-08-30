import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight,
  RefreshCw,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Database,
  UserPlus,
  Edit3,
  Copy,
  Info,
  ShieldCheck,
  Download,
} from 'lucide-react';
import {
  Customer,
  CustomerImportRow,
  ExcelColumnMapping,
  Profile,
  TargetCustomerField,
} from '../../types';
import {
  readExcelStructure,
  validateAndProcessImportRows,
  saveCustomerExcelTemplate,
  getCustomerExcelTemplate,
  TARGET_FIELD_DEFINITIONS,
} from '../../utils/excel';
import { RadianceDataService } from '../../services/dataService';
import { useToast } from '../../contexts/ToastContext';

interface CustomerImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportCompleted: () => void;
  currentUser?: Profile | null;
  existingCustomers: Customer[];
}

type ImportStep = 'upload' | 'mapping' | 'preview' | 'processing' | 'completed';

export const CustomerImportModal: React.FC<CustomerImportModalProps> = ({
  isOpen,
  onClose,
  onImportCompleted,
  currentUser,
  existingCustomers,
}) => {
  const { success, error, warning } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<ImportStep>('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [activeSheet, setActiveSheet] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<any[][]>([]);
  const [columnMappings, setColumnMappings] = useState<ExcelColumnMapping[]>([]);
  const [duplicateStrategy, setDuplicateStrategy] = useState<'use_last' | 'use_first'>('use_last');
  const [saveAsDefaultTemplate, setSaveAsDefaultTemplate] = useState(true);

  // Validation results
  const [processedResult, setProcessedResult] = useState<{
    totalRows: number;
    validRowsCount: number;
    warningRowsCount: number;
    errorRowsCount: number;
    newCustomersCount: number;
    updatedCustomersCount: number;
    duplicateInFileCount: number;
    processedRows: CustomerImportRow[];
  } | null>(null);

  // Preview filtering & pagination
  const [previewFilter, setPreviewFilter] = useState<'all' | 'insert' | 'update' | 'duplicate' | 'error'>('all');
  const [previewSearch, setPreviewSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 15;

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressCount, setProgressCount] = useState(0);
  const [totalToProcess, setTotalToProcess] = useState(0);
  const [finalResult, setFinalResult] = useState<{
    successCount: number;
    insertedCount: number;
    updatedCount: number;
    skippedCount: number;
    errorCount: number;
  } | null>(null);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setStep('upload');
      setSelectedFile(null);
      setFileName('');
      setSheetNames([]);
      setHeaders([]);
      setRawRows([]);
      setColumnMappings([]);
      setProcessedResult(null);
      setFinalResult(null);
      setProgressPercent(0);
      setIsProcessing(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFileSelection = async (file: File) => {
    if (!file.name.match(/\.(xlsx|xls|csv)$/i)) {
      error('Format file tidak didukung. Harap pilih file .xlsx, .xls, atau .csv');
      return;
    }

    try {
      setSelectedFile(file);
      setFileName(file.name);
      const structure = await readExcelStructure(file);
      setSheetNames(structure.sheetNames);
      setActiveSheet(structure.selectedSheet);
      setHeaders(structure.headers);
      setRawRows(structure.rawRows);
      setColumnMappings(structure.columnMappings);

      // Auto analyze initially
      const analysis = validateAndProcessImportRows(
        structure.headers,
        structure.rawRows,
        structure.columnMappings,
        existingCustomers,
        duplicateStrategy
      );
      setProcessedResult(analysis);
      setStep('mapping');
    } catch (err: any) {
      error('Gagal membaca file Excel: ' + (err.message || 'File rusak atau tidak valid'));
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelection(file);
  };

  const handleMappingChange = (excelCol: string, targetField: TargetCustomerField) => {
    const updated = columnMappings.map((m) => (m.excelColumn === excelCol ? { ...m, targetField } : m));
    setColumnMappings(updated);

    // Re-run validation
    const analysis = validateAndProcessImportRows(
      headers,
      rawRows,
      updated,
      existingCustomers,
      duplicateStrategy
    );
    setProcessedResult(analysis);
  };

  const handleDuplicateStrategyChange = (strat: 'use_last' | 'use_first') => {
    setDuplicateStrategy(strat);
    if (headers.length > 0 && rawRows.length > 0) {
      const analysis = validateAndProcessImportRows(
        headers,
        rawRows,
        columnMappings,
        existingCustomers,
        strat
      );
      setProcessedResult(analysis);
    }
  };

  const proceedToPreview = () => {
    // Ensure required fields are mapped
    const hasPhone = columnMappings.some((m) => m.targetField === 'phone');
    const hasName = columnMappings.some((m) => m.targetField === 'name');

    if (!hasPhone) {
      error('Kolom Nomor WhatsApp/Telepon wajib dipetakan!');
      return;
    }
    if (!hasName) {
      error('Kolom Nama Pelanggan wajib dipetakan!');
      return;
    }

    if (saveAsDefaultTemplate && headers.length > 0) {
      const mappingsRecord: Record<string, TargetCustomerField> = {};
      columnMappings.forEach((m) => {
        mappingsRecord[m.excelColumn] = m.targetField;
      });

      saveCustomerExcelTemplate({
        templateName: fileName || 'Template Resmi Radiance',
        sheetName: activeSheet,
        headers,
        mappings: mappingsRecord,
        updated_at: new Date().toISOString(),
        saved_by: currentUser?.name || 'Admin',
      });
      success('Template resmi data pelanggan berhasil disimpan!');
    }

    const analysis = validateAndProcessImportRows(
      headers,
      rawRows,
      columnMappings,
      existingCustomers,
      duplicateStrategy
    );
    setProcessedResult(analysis);
    setCurrentPage(1);
    setStep('preview');
  };

  const executeUpsertImport = async () => {
    if (!processedResult || !processedResult.processedRows || processedResult.processedRows.length === 0) {
      error('Tidak ada baris data valid yang dapat diimpor.');
      return;
    }

    setStep('processing');
    setIsProcessing(true);
    setProgressPercent(0);
    setTotalToProcess(processedResult.processedRows.length);

    try {
      const result = await RadianceDataService.batchUpsertCustomers(
        fileName,
        processedResult.processedRows,
        currentUser || undefined,
        (processed, total, percent) => {
          setProgressCount(processed);
          setProgressPercent(percent);
        }
      );

      setFinalResult(result);
      setIsProcessing(false);
      setStep('completed');
      success(`Import selesai! ${result.successCount} data pelanggan berhasil di-UPSERT.`);
      onImportCompleted();
    } catch (err: any) {
      setIsProcessing(false);
      error('Terjadi kesalahan saat memproses data: ' + err.message);
    }
  };

  // Filtered preview rows
  const filteredRows = (processedResult?.processedRows || []).filter((r) => {
    if (previewFilter === 'insert' && r.actionType !== 'insert') return false;
    if (previewFilter === 'update' && r.actionType !== 'update') return false;
    if (previewFilter === 'duplicate' && !r.isDuplicateInFile) return false;
    if (previewFilter === 'error' && r.validationStatus !== 'error') return false;

    if (previewSearch) {
      const q = previewSearch.toLowerCase();
      return (
        r.name.toLowerCase().includes(q) ||
        r.phone.includes(q) ||
        (r.plate_number && r.plate_number.toLowerCase().includes(q)) ||
        (r.model && r.model.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const totalPages = Math.ceil(filteredRows.length / rowsPerPage) || 1;
  const paginatedRows = filteredRows.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-stone-900 border border-stone-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-800 bg-stone-950/70">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-orange-500/10 border border-orange-500/30 text-orange-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white tracking-tight flex items-center gap-2">
                Import Data Pelanggan Excel (UPSERT)
              </h2>
              <p className="text-xs text-stone-400">
                Pembaruan database pelanggan tanpa menghapus riwayat transaksi & data internal.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isProcessing}
            className="p-2 text-stone-400 hover:text-white rounded-lg hover:bg-stone-800 transition-colors disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-between px-6 py-2.5 bg-stone-950/40 border-b border-stone-800/80 text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full font-bold ${
                step === 'upload'
                  ? 'bg-orange-500 text-stone-950'
                  : 'bg-stone-800 text-stone-300'
              }`}
            >
              1. Upload File
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-stone-600" />
            <span
              className={`px-2.5 py-0.5 rounded-full font-bold ${
                step === 'mapping'
                  ? 'bg-orange-500 text-stone-950'
                  : 'bg-stone-800 text-stone-300'
              }`}
            >
              2. Pemetaan Kolom
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-stone-600" />
            <span
              className={`px-2.5 py-0.5 rounded-full font-bold ${
                step === 'preview'
                  ? 'bg-orange-500 text-stone-950'
                  : 'bg-stone-800 text-stone-300'
              }`}
            >
              3. Validasi & Preview
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-stone-600" />
            <span
              className={`px-2.5 py-0.5 rounded-full font-bold ${
                step === 'processing' || step === 'completed'
                  ? 'bg-orange-500 text-stone-950'
                  : 'bg-stone-800 text-stone-300'
              }`}
            >
              4. UPSERT
            </span>
          </div>

          {fileName && (
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-orange-400 font-mono">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span className="truncate max-w-[200px]">{fileName}</span>
            </div>
          )}
        </div>

        {/* Modal Body Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* STEP 1: UPLOAD */}
          {step === 'upload' && (
            <div className="space-y-6">
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 ${
                  isDragging
                    ? 'border-orange-500 bg-orange-500/10'
                    : 'border-stone-700 bg-stone-950/50 hover:border-stone-600 hover:bg-stone-950/80'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".xlsx, .xls, .csv"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileSelection(f);
                  }}
                  className="hidden"
                />
                <div className="p-4 rounded-2xl bg-orange-500/10 border border-orange-500/30 text-orange-400">
                  <Upload className="w-8 h-8 animate-bounce" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Pilih atau Geser (Drag & Drop) File Excel Pelanggan
                  </h3>
                  <p className="text-xs text-stone-400 mt-1">
                    Mendukung format <strong className="text-orange-400">.xlsx</strong>,{' '}
                    <strong className="text-orange-400">.xls</strong>, atau{' '}
                    <strong className="text-orange-400">.csv</strong> langsung dari browser.
                  </p>
                </div>
                <button
                  type="button"
                  className="mt-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-stone-950 font-bold rounded-xl text-xs shadow-lg shadow-orange-500/20 transition-all"
                >
                  Pilih File Dari Komputer / HP
                </button>
              </div>

              {/* Information / Safety Rules */}
              <div className="p-4 rounded-xl bg-stone-950/60 border border-stone-800 space-y-2 text-xs text-stone-300">
                <div className="flex items-center gap-2 font-bold text-orange-400">
                  <ShieldCheck className="w-4 h-4" />
                  Prinsip Keamanan & UPSERT Data Pelanggan:
                </div>
                <ul className="list-disc list-inside space-y-1 text-stone-400 pl-1">
                  <li>
                    <strong className="text-white">Tidak Ada Data yang Terhapus:</strong> Upload file Excel baru tidak akan menghapus data pelanggan lama yang sudah ada di database.
                  </li>
                  <li>
                    <strong className="text-white">Matching Berdasarkan Nomor WhatsApp:</strong> Jika nomor WhatsApp sudah terdaftar, profil diperbarui (Update). Jika belum, dibuat sebagai pelanggan baru (Insert).
                  </li>
                  <li>
                    <strong className="text-white">Data Internal Terjaga:</strong> Poin loyalitas, riwayat order/cucian, dan total transaksi tetap aman dan tidak terhapus.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* STEP 2: COLUMN MAPPING */}
          {step === 'mapping' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-stone-950/60 border border-stone-800">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-orange-400" />
                    Pencocokan Kolom Excel → Field Database
                  </h3>
                  <p className="text-xs text-stone-400 mt-0.5">
                    Sistem mendeteksi {headers.length} kolom dari file <strong>{fileName}</strong>. Pastikan kolom Nomor WhatsApp dan Nama sudah tepat.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="text-stone-400">Duplikat di Excel:</span>
                  <select
                    value={duplicateStrategy}
                    onChange={(e) => handleDuplicateStrategyChange(e.target.value as any)}
                    className="bg-stone-900 border border-stone-700 text-stone-200 rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-orange-500"
                  >
                    <option value="use_last">Pakai Baris Terakhir (Rekomendasi)</option>
                    <option value="use_first">Pakai Baris Pertama</option>
                  </select>
                </div>
              </div>

              {/* Mapping Table */}
              <div className="border border-stone-800 rounded-xl overflow-hidden bg-stone-950/40">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-950 text-stone-400 uppercase tracking-wider font-semibold border-b border-stone-800">
                      <tr>
                        <th className="py-3 px-4">Nama Kolom di Excel</th>
                        <th className="py-3 px-4">Contoh Nilai (Baris 1)</th>
                        <th className="py-3 px-4">Arahkan ke Field Database</th>
                        <th className="py-3 px-4 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-800/60 font-mono">
                      {columnMappings.map((mapping, idx) => {
                        const isMapped = mapping.targetField !== 'ignore';
                        const isRequiredField =
                          mapping.targetField === 'phone' || mapping.targetField === 'name';

                        return (
                          <tr key={idx} className="hover:bg-stone-900/60 transition-colors">
                            <td className="py-3 px-4 font-sans font-bold text-white">
                              {mapping.excelColumn}
                            </td>
                            <td className="py-3 px-4 text-stone-400 font-sans truncate max-w-[200px]">
                              {mapping.sampleValue || <span className="italic text-stone-600">(kosong)</span>}
                            </td>
                            <td className="py-2.5 px-4 font-sans">
                              <select
                                value={mapping.targetField}
                                onChange={(e) =>
                                  handleMappingChange(
                                    mapping.excelColumn,
                                    e.target.value as TargetCustomerField
                                  )
                                }
                                className={`w-full max-w-xs px-3 py-1.5 rounded-lg border text-xs focus:outline-none transition-colors ${
                                  isRequiredField
                                    ? 'bg-orange-500/10 border-orange-500/40 text-orange-300 font-bold'
                                    : isMapped
                                    ? 'bg-stone-900 border-stone-700 text-stone-200'
                                    : 'bg-stone-950 border-stone-800 text-stone-500'
                                }`}
                              >
                                {TARGET_FIELD_DEFINITIONS.map((def) => (
                                  <option key={def.field} value={def.field}>
                                    {def.label} {def.required ? '★ (Wajib)' : ''}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3 px-4 text-center">
                              {isRequiredField ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 text-[10px] font-sans font-bold">
                                  <CheckCircle2 className="w-3 h-3" /> Kunci Wajib
                                </span>
                              ) : isMapped ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-sans font-semibold">
                                  <CheckCircle2 className="w-3 h-3" /> Terpetakan
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-stone-800 text-stone-500 text-[10px] font-sans">
                                  Dilewati
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Template Save Option */}
              <div className="flex items-center justify-between p-3.5 bg-stone-950/60 rounded-xl border border-stone-800">
                <label className="flex items-center gap-2 text-xs text-stone-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveAsDefaultTemplate}
                    onChange={(e) => setSaveAsDefaultTemplate(e.target.checked)}
                    className="rounded border-stone-700 text-orange-500 focus:ring-orange-500 bg-stone-900 w-4 h-4"
                  />
                  <span>
                    Simpan struktur ini sebagai <strong>Template Resmi Default</strong> untuk import & export harian berikutnya.
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* STEP 3: PREVIEW & VALIDATION */}
          {step === 'preview' && processedResult && (
            <div className="space-y-5">
              {/* Summary Statistics Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3.5 rounded-xl bg-stone-950 border border-stone-800">
                  <div className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">
                    Total Baris
                  </div>
                  <div className="text-xl font-black text-white mt-0.5">
                    {processedResult.totalRows.toLocaleString('id-ID')}
                  </div>
                  <div className="text-[10px] text-stone-500 mt-0.5">Dari file Excel</div>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-800/40">
                  <div className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider flex items-center gap-1">
                    <UserPlus className="w-3 h-3" /> Baru (Insert)
                  </div>
                  <div className="text-xl font-black text-emerald-400 mt-0.5">
                    {processedResult.newCustomersCount.toLocaleString('id-ID')}
                  </div>
                  <div className="text-[10px] text-emerald-600 mt-0.5">Nomor belum ada di DB</div>
                </div>

                <div className="p-3.5 rounded-xl bg-blue-950/30 border border-blue-800/40">
                  <div className="text-[10px] uppercase font-bold text-blue-400 tracking-wider flex items-center gap-1">
                    <Edit3 className="w-3 h-3" /> Update Profil
                  </div>
                  <div className="text-xl font-black text-blue-400 mt-0.5">
                    {processedResult.updatedCustomersCount.toLocaleString('id-ID')}
                  </div>
                  <div className="text-[10px] text-blue-500 mt-0.5">Customer sudah ada</div>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-800/40">
                  <div className="text-[10px] uppercase font-bold text-amber-400 tracking-wider flex items-center gap-1">
                    <Copy className="w-3 h-3" /> Duplikat di File
                  </div>
                  <div className="text-xl font-black text-amber-400 mt-0.5">
                    {processedResult.duplicateInFileCount.toLocaleString('id-ID')}
                  </div>
                  <div className="text-[10px] text-amber-600 mt-0.5">Otomatis difilter</div>
                </div>

                <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-800/40 col-span-2 sm:col-span-1">
                  <div className="text-[10px] uppercase font-bold text-rose-400 tracking-wider flex items-center gap-1">
                    <XCircle className="w-3 h-3" /> Data Error
                  </div>
                  <div className="text-xl font-black text-rose-400 mt-0.5">
                    {processedResult.errorRowsCount.toLocaleString('id-ID')}
                  </div>
                  <div className="text-[10px] text-rose-500 mt-0.5">Akan dilewati aman</div>
                </div>
              </div>

              {/* Filter Tabs & Search */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
                  <button
                    onClick={() => {
                      setPreviewFilter('all');
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap ${
                      previewFilter === 'all'
                        ? 'bg-stone-800 text-white'
                        : 'text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    Semua ({processedResult.totalRows})
                  </button>
                  <button
                    onClick={() => {
                      setPreviewFilter('insert');
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap flex items-center gap-1 ${
                      previewFilter === 'insert'
                        ? 'bg-emerald-600 text-white'
                        : 'text-emerald-400 hover:bg-emerald-950/40'
                    }`}
                  >
                    Baru ({processedResult.newCustomersCount})
                  </button>
                  <button
                    onClick={() => {
                      setPreviewFilter('update');
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap flex items-center gap-1 ${
                      previewFilter === 'update'
                        ? 'bg-blue-600 text-white'
                        : 'text-blue-400 hover:bg-blue-950/40'
                    }`}
                  >
                    Update ({processedResult.updatedCustomersCount})
                  </button>
                  {processedResult.errorRowsCount > 0 && (
                    <button
                      onClick={() => {
                        setPreviewFilter('error');
                        setCurrentPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap flex items-center gap-1 ${
                        previewFilter === 'error'
                          ? 'bg-rose-600 text-white'
                          : 'text-rose-400 hover:bg-rose-950/40'
                      }`}
                    >
                      Error ({processedResult.errorRowsCount})
                    </button>
                  )}
                </div>

                <div className="relative">
                  <input
                    type="text"
                    placeholder="Cari nama / nomor / plat..."
                    value={previewSearch}
                    onChange={(e) => {
                      setPreviewSearch(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full sm:w-64 px-3 py-1.5 bg-stone-950 border border-stone-800 text-stone-200 rounded-lg text-xs focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Table Preview */}
              <div className="border border-stone-800 rounded-xl overflow-hidden bg-stone-950/40">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-950 text-stone-400 uppercase tracking-wider font-semibold border-b border-stone-800">
                      <tr>
                        <th className="py-2.5 px-3 text-center">Baris</th>
                        <th className="py-2.5 px-3">Status Aksi</th>
                        <th className="py-2.5 px-3">Nama Pelanggan</th>
                        <th className="py-2.5 px-3">Nomor WhatsApp</th>
                        <th className="py-2.5 px-3">Kendaraan</th>
                        <th className="py-2.5 px-3">Alamat</th>
                        <th className="py-2.5 px-3">Keterangan / Catatan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-800/60 font-mono">
                      {paginatedRows.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-stone-500 font-sans text-xs">
                            Tidak ada data yang cocok dengan filter.
                          </td>
                        </tr>
                      ) : (
                        paginatedRows.map((row) => (
                          <tr key={row.rowNumber} className="hover:bg-stone-900/60 transition-colors">
                            <td className="py-2.5 px-3 text-center text-stone-500">
                              #{row.rowNumber}
                            </td>
                            <td className="py-2.5 px-3 font-sans whitespace-nowrap">
                              {row.validationStatus === 'error' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 font-bold text-[10px]">
                                  <XCircle className="w-3 h-3" /> Error
                                </span>
                              ) : row.actionType === 'update' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-bold text-[10px]">
                                  <Edit3 className="w-3 h-3" /> Update
                                </span>
                              ) : row.actionType === 'insert' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-[10px]">
                                  <UserPlus className="w-3 h-3" /> Baru (Insert)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-stone-800 text-stone-400 text-[10px]">
                                  Lewati
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 font-sans font-bold text-white">
                              {row.name || <span className="italic text-rose-400">Kosong</span>}
                              {row.existingCustomerName && (
                                <div className="text-[10px] font-normal text-stone-400">
                                  Sebelumnya: {row.existingCustomerName}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-stone-300">
                              {row.phone || <span className="italic text-rose-400">Kosong</span>}
                            </td>
                            <td className="py-2.5 px-3 font-sans text-stone-300">
                              {row.plate_number ? (
                                <div>
                                  <span className="font-mono font-bold text-orange-400 bg-stone-900 px-1.5 py-0.5 rounded text-[10px]">
                                    {row.plate_number}
                                  </span>
                                  <span className="text-stone-400 text-[10px] ml-1.5">
                                    {row.brand} {row.model}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-stone-600">-</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 font-sans text-stone-400 truncate max-w-[150px]">
                              {row.address || '-'}
                            </td>
                            <td className="py-2.5 px-3 font-sans text-[11px]">
                              {row.errorMessages.length > 0 ? (
                                <span className="text-rose-400">{row.errorMessages.join(', ')}</span>
                              ) : row.warningMessages.length > 0 ? (
                                <span className="text-amber-400">{row.warningMessages.join(', ')}</span>
                              ) : (
                                <span className="text-emerald-500">Siap di-UPSERT</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-2.5 bg-stone-950 border-t border-stone-800 text-xs">
                    <span className="text-stone-400">
                      Menampilkan baris {(currentPage - 1) * rowsPerPage + 1} -{' '}
                      {Math.min(currentPage * rowsPerPage, filteredRows.length)} dari {filteredRows.length}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="p-1.5 rounded-lg bg-stone-900 border border-stone-800 text-stone-300 hover:bg-stone-800 disabled:opacity-30"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2 font-mono text-stone-300">
                        {currentPage} / {totalPages}
                      </span>
                      <button
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="p-1.5 rounded-lg bg-stone-900 border border-stone-800 text-stone-300 hover:bg-stone-800 disabled:opacity-30"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: PROCESSING */}
          {step === 'processing' && (
            <div className="py-12 px-4 text-center space-y-6 max-w-lg mx-auto">
              <div className="inline-block p-4 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 animate-spin">
                <RefreshCw className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-black text-white">Memproses UPSERT Data ke Supabase...</h3>
                <p className="text-xs text-stone-400">
                  Mohon jangan menutup halaman ini. Sistem sedang memproses pencocokan nomor WhatsApp dan penyimpanan data pelanggan.
                </p>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono text-stone-300 font-bold">
                  <span>Progres: {progressPercent}%</span>
                  <span>
                    {progressCount} / {totalToProcess} Data
                  </span>
                </div>
                <div className="w-full h-3 bg-stone-950 rounded-full overflow-hidden border border-stone-800">
                  <div
                    className="h-full bg-gradient-to-r from-orange-600 to-orange-400 transition-all duration-300 rounded-full"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: COMPLETED */}
          {step === 'completed' && finalResult && (
            <div className="py-8 px-4 text-center space-y-6 max-w-lg mx-auto">
              <div className="inline-flex p-4 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                <CheckCircle2 className="w-12 h-12" />
              </div>

              <div className="space-y-2">
                <h3 className="text-2xl font-black text-white">Import Selesai & Database Terupdate!</h3>
                <p className="text-xs text-stone-400">
                  Proses UPSERT berhasil dijalankan dengan aman. Data pelanggan terbaru siap digunakan oleh Kasir dan Admin.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 text-left">
                <div className="p-3 bg-stone-950 rounded-xl border border-stone-800">
                  <div className="text-[10px] uppercase text-emerald-400 font-bold">Customer Baru</div>
                  <div className="text-xl font-black text-white mt-1">
                    {finalResult.insertedCount.toLocaleString('id-ID')}
                  </div>
                </div>
                <div className="p-3 bg-stone-950 rounded-xl border border-stone-800">
                  <div className="text-[10px] uppercase text-blue-400 font-bold">Customer Diupdate</div>
                  <div className="text-xl font-black text-white mt-1">
                    {finalResult.updatedCount.toLocaleString('id-ID')}
                  </div>
                </div>
                <div className="p-3 bg-stone-950 rounded-xl border border-stone-800">
                  <div className="text-[10px] uppercase text-stone-400 font-bold">Total Berhasil</div>
                  <div className="text-xl font-black text-orange-400 mt-1">
                    {finalResult.successCount.toLocaleString('id-ID')}
                  </div>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full py-3 bg-orange-500 hover:bg-orange-600 text-stone-950 font-black rounded-xl text-sm transition-all shadow-lg shadow-orange-500/20"
              >
                Tutup & Lihat Data Pelanggan
              </button>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-stone-800 bg-stone-950/70">
          <div>
            {step === 'mapping' && (
              <button
                onClick={() => setStep('upload')}
                className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-stone-300 rounded-xl text-xs font-semibold border border-stone-800 transition-colors"
              >
                Ganti File Excel
              </button>
            )}
            {step === 'preview' && (
              <button
                onClick={() => setStep('mapping')}
                className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-stone-300 rounded-xl text-xs font-semibold border border-stone-800 transition-colors"
              >
                Kembali ke Pemetaan Kolom
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {step !== 'processing' && step !== 'completed' && (
              <button
                onClick={onClose}
                className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-stone-400 hover:text-white rounded-xl text-xs font-semibold transition-colors"
              >
                Batal
              </button>
            )}

            {step === 'mapping' && (
              <button
                onClick={proceedToPreview}
                className="flex items-center gap-1.5 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-stone-950 font-bold rounded-xl text-xs shadow-lg shadow-orange-500/20 transition-all"
              >
                Lanjut ke Preview ({rawRows.length} Data)
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === 'preview' && (
              <button
                onClick={executeUpsertImport}
                className="flex items-center gap-2 px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-stone-950 font-black rounded-xl text-xs shadow-lg shadow-emerald-500/25 transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                KONFIRMASI IMPORT ({processedResult?.validRowsCount || 0} Data)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
