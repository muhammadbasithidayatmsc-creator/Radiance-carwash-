import React from 'react';
import { Printer, Share2, Download, CheckCircle, Clock, Sparkles, Car, Shield, Truck } from 'lucide-react';
import { Order, BUSINESS_INFO } from '../../types';
import { formatDate, formatDateTime, formatRupiah } from '../../utils/format';

interface InvoiceModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ order, isOpen, onClose }) => {
  if (!isOpen || !order) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleShareWhatsApp = () => {
    if (!order.customer?.phone) return;
    let phone = order.customer.phone.replace(/\D/g, '');
    if (phone.startsWith('0')) phone = '62' + phone.substring(1);
    else if (!phone.startsWith('62')) phone = '62' + phone;

    const itemsText =
      order.items && order.items.length > 0
        ? order.items.map((it) => `• *${it.service_name}* (${formatRupiah(it.service_price)})`).join('\n')
        : `• *${order.service?.name || 'Paket Perawatan Mobil'}* (${formatRupiah(order.subtotal)})`;

    const message =
      `Halo Kak *${order.customer?.name}*, terima kasih telah mempercayakan kendaraan Anda di *RADIANCE CARWASH & AUTODETAILING*!\n\n` +
      `📄 *INVOICE:* ${order.invoice_number}\n` +
      `🚗 *Kendaraan:* ${order.vehicle?.brand || 'Mobil'} ${order.vehicle?.model || ''} (${order.vehicle?.plate_number || '-'})\n\n` +
      `✨ *LAYANAN & PAKET:*\n${itemsText}\n\n` +
      `👤 *Helper:* ${order.helper?.name || 'Tim Radiance'}\n` +
      `💰 *Subtotal:* ${formatRupiah(order.subtotal)}\n` +
      (order.discount > 0 ? `🎟️ *Diskon:* -${formatRupiah(order.discount)}\n` : '') +
      `💳 *TOTAL:* ${formatRupiah(order.total)}\n` +
      `💵 *Dibayar:* ${formatRupiah(order.paid_amount)} (${(order.payment_status || 'belum_bayar').toUpperCase()})\n` +
      (order.remaining_amount > 0 ? `⚠️ *Sisa Pembayaran:* ${formatRupiah(order.remaining_amount)}\n` : '') +
      `📊 *Status Pengerjaan:* ${(order.status || 'menunggu').toUpperCase()} (${order.progress_percentage || 0}%)\n\n` +
      `_${BUSINESS_INFO.tagline}_\n` +
      `Alamat: ${BUSINESS_INFO.address}\n` +
      `Owner: ${BUSINESS_INFO.owner} | WA: ${BUSINESS_INFO.whatsapp}`;

    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const hasMultipleItems = order.items && order.items.length > 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-[#141414] border border-stone-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden print:border-none print:shadow-none print:w-full print:max-w-none print:bg-white print:text-black">
        {/* Modal Top Actions (Hidden on Print) */}
        <div className="flex items-center justify-between p-4 bg-[#1B1B1B] border-b border-stone-800 print:hidden">
          <span className="text-xs font-bold text-orange-400 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Official Invoice & Nota Pembayaran
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-lg text-xs font-semibold transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </button>
            <button
              onClick={handleShareWhatsApp}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              WhatsApp
            </button>
            <button
              onClick={onClose}
              className="text-stone-400 hover:text-white p-1.5 rounded-lg hover:bg-stone-800 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Invoice Printable Sheet */}
        <div className="p-6 md:p-8 space-y-6 text-stone-100 print:text-black print:p-8 print:bg-white" id="printable-invoice">
          {/* Brand Header */}
          <div className="text-center pb-4 border-b border-stone-800/80 print:border-black">
            <h1 className="text-2xl font-black tracking-tight text-orange-500 print:text-black">
              RADIANCE
            </h1>
            <p className="text-xs font-bold tracking-widest text-stone-400 uppercase mt-0.5 print:text-gray-700">
              CARWASH & AUTODETAILING
            </p>
            <p className="text-[11px] text-stone-400 mt-1 print:text-gray-600">
              {BUSINESS_INFO.address}
            </p>
            <p className="text-[11px] text-stone-400 print:text-gray-600">
              Owner: {BUSINESS_INFO.owner} · WhatsApp: {BUSINESS_INFO.whatsapp}
            </p>
            <div className="inline-block mt-3 px-3 py-1 bg-stone-900 border border-stone-800 rounded-full text-xs font-mono text-orange-400 font-bold print:bg-gray-100 print:border-gray-300 print:text-black">
              {order.invoice_number}
            </div>
          </div>

          {/* Meta Info */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-stone-400 print:text-gray-600 block text-[10px] uppercase font-semibold">
                Customer
              </span>
              <p className="font-bold text-white print:text-black text-sm">{order.customer?.name || 'Pelanggan'}</p>
              <p className="text-stone-400 print:text-gray-600 font-mono">{order.customer?.phone || '-'}</p>
            </div>
            <div className="text-right">
              <span className="text-stone-400 print:text-gray-600 block text-[10px] uppercase font-semibold">
                Waktu Transaksi
              </span>
              <p className="font-semibold text-white print:text-black">{formatDateTime(order.created_at)}</p>
              <p className="text-stone-400 print:text-gray-600">Kasir: {order.cashier?.name || 'Kasir Radiance'}</p>
            </div>
          </div>

          {/* Vehicle & Services Box */}
          <div className="bg-[#191919] border border-stone-800 rounded-2xl p-4 space-y-3 print:bg-gray-50 print:border-gray-200">
            <div className="flex items-center justify-between text-xs pb-2 border-b border-stone-800/60 print:border-gray-200">
              <span className="text-stone-400 print:text-gray-600">Kendaraan:</span>
              <span className="font-bold text-white print:text-black">
                {order.vehicle?.brand} {order.vehicle?.model} ({order.vehicle?.plate_number})
              </span>
            </div>

            {/* Itemized Services list */}
            <div className="space-y-2 pb-2 border-b border-stone-800/60 print:border-gray-200">
              <span className="text-[10px] uppercase font-bold text-stone-400 print:text-gray-600 block">
                Rincian Layanan / Paket:
              </span>
              {order.items && order.items.length > 0 ? (
                order.items.map((item, idx) => (
                  <div key={idx} className="flex items-start justify-between text-xs gap-2">
                    <div>
                      <span className="font-bold text-orange-400 print:text-black block">
                        {item.service_name}
                      </span>
                      {item.service_description && (
                        <span className="text-[10px] text-stone-400 print:text-gray-500 block">
                          {item.service_description}
                        </span>
                      )}
                    </div>
                    <span className="font-mono font-bold text-stone-200 print:text-black whitespace-nowrap">
                      {formatRupiah(item.subtotal || item.service_price)}
                    </span>
                  </div>
                ))
              ) : (
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-orange-400 print:text-black">
                    {order.service?.name || 'Paket Perawatan Mobil'}
                  </span>
                  <span className="font-mono font-bold text-stone-200 print:text-black">
                    {formatRupiah(order.subtotal)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-400 print:text-gray-600">Helper / Teknisi:</span>
              <span className="font-semibold text-stone-200 print:text-black">
                {order.helper?.name || 'Tim Radiance'}
              </span>
            </div>
          </div>

          {/* Pricing Math */}
          <div className="space-y-2 text-xs pt-1 border-t border-stone-800/80 print:border-black">
            <div className="flex justify-between text-stone-400 print:text-gray-700">
              <span>Subtotal Layanan</span>
              <span className="font-semibold text-stone-200 print:text-black font-mono">
                {formatRupiah(order.subtotal)}
              </span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-rose-400 print:text-red-600">
                <span>Diskon / Promo</span>
                <span className="font-semibold font-mono">- {formatRupiah(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-white print:text-black pt-2 border-t border-dashed border-stone-800 print:border-gray-300">
              <span>TOTAL</span>
              <span className="text-orange-400 print:text-black font-black text-lg font-mono">
                {formatRupiah(order.total)}
              </span>
            </div>
            <div className="flex justify-between text-stone-300 print:text-black pt-1">
              <span>Jumlah Dibayar</span>
              <span className="font-bold text-emerald-400 print:text-emerald-700 font-mono">
                {formatRupiah(order.paid_amount)}
              </span>
            </div>
            {order.remaining_amount > 0 && (
              <div className="flex justify-between text-amber-400 print:text-amber-700 font-semibold">
                <span>Sisa Pembayaran</span>
                <span className="font-mono">{formatRupiah(order.remaining_amount)}</span>
              </div>
            )}
          </div>

          {/* Payment Status Pill */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-stone-900 border border-stone-800 text-xs print:bg-gray-100 print:border-gray-300">
            <div className="flex items-center gap-2">
              {order.payment_status === 'lunas' ? (
                <CheckCircle className="w-4 h-4 text-emerald-400 print:text-emerald-600" />
              ) : (
                <Clock className="w-4 h-4 text-amber-400 print:text-amber-600" />
              )}
              <span className="text-stone-300 print:text-gray-700">Status Pembayaran:</span>
            </div>
            <span
              className={`font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                order.payment_status === 'lunas'
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
              }`}
            >
              {(order.payment_status || 'belum_bayar').toUpperCase()}
            </span>
          </div>

          {/* Notes if any */}
          {order.notes && (
            <div className="text-[11px] text-stone-400 bg-stone-900/60 p-3 rounded-xl border border-stone-800/80">
              <strong className="text-stone-300">Catatan Khusus:</strong> {order.notes}
            </div>
          )}

          {/* Footer Receipt Note */}
          <div className="text-center text-[10px] text-stone-400 print:text-gray-600 pt-3 border-t border-stone-800/80 print:border-gray-300">
            <p className="font-semibold text-stone-300 print:text-black">"{BUSINESS_INFO.tagline}"</p>
            <p className="mt-0.5">Struk ini adalah bukti pengerjaan & pembayaran yang sah.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
