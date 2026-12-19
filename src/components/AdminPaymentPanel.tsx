import {useEffect, useState} from 'react';
import {CheckCircle2, Clock, ShieldCheck, XCircle} from 'lucide-react';
import {formatRupiah, formatShortDate} from '../lib/paymentConfig';
import {
  approvePaymentOrder,
  rejectPaymentOrder,
  subscribeAdminPaymentOrders,
} from '../lib/paymentService';
import type {PaymentOrder} from '../types/anime';

export function AdminPaymentPanel() {
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const unsub = subscribeAdminPaymentOrders(setOrders, () => {});
    return unsub;
  }, []);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleApprove = async (order: PaymentOrder) => {
    setBusyId(order.id);
    try {
      const untilMs = await approvePaymentOrder(order);
      flash(`Aktif 7 hari untuk #${order.memberId} (s.d. ${formatShortDate(untilMs)})`);
    } catch {
      flash('Gagal menyetujui pesanan. Cek koneksi & coba lagi.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (order: PaymentOrder) => {
    setBusyId(order.id);
    try {
      await rejectPaymentOrder(order);
      flash(`Pesanan #${order.memberId} ditolak.`);
    } catch {
      flash('Gagal menolak pesanan.');
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = orders.filter((o) => o.status === 'pending').length;

  return (
    <div className="liquid-glass rounded-3xl border border-emerald-400/35 p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-white">
              Panel Admin — Verifikasi DANA
            </h3>
            <p className="text-[11px] text-zinc-400">
              {pendingCount > 0
                ? `${pendingCount} konfirmasi menunggu pengecekan mutasi DANA`
                : 'Belum ada pesanan baru menunggu verifikasi'}
            </p>
          </div>
        </div>
        {toast && (
          <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-200">
            {toast}
          </span>
        )}
      </div>

      {orders.length === 0 ? (
        <p className="rounded-2xl border border-white/10 bg-black/25 py-5 text-center text-xs text-zinc-400">
          Belum ada pesanan Premium DANA yang masuk.
        </p>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
          {orders.map((order) => {
            const busy = busyId === order.id;
            return (
              <div
                key={order.id}
                className="rounded-2xl border border-white/10 bg-black/30 p-3 space-y-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">
                      {order.userName}{' '}
                      <span className="font-mono text-orange-300">#{order.memberId}</span>
                    </p>
                    <p className="text-[11px] text-zinc-300">
                      Pengirim DANA: <strong className="text-white">{order.senderName}</strong> ·{' '}
                      {formatRupiah(order.amount)}
                    </p>
                    {order.referenceCode && (
                      <p className="text-[10px] text-zinc-400">Ref: {order.referenceCode}</p>
                    )}
                    <p className="font-mono text-[10px] text-zinc-500">
                      {formatShortDate(order.createdAtMs)} · {order.id}
                    </p>
                  </div>

                  {order.status === 'pending' ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                      <Clock className="h-3 w-3" />
                      Pending
                    </span>
                  ) : order.status === 'approved' ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                      <CheckCircle2 className="h-3 w-3" />
                      {order.approvedUntil ? `s.d. ${formatShortDate(order.approvedUntil)}` : 'Aktif'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                      <XCircle className="h-3 w-3" />
                      Ditolak
                    </span>
                  )}
                </div>

                {order.status === 'pending' && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleApprove(order)}
                      className="flex-1 min-h-[36px] rounded-xl bg-emerald-500 text-xs font-extrabold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {busy ? 'Memproses...' : 'Aktifkan 7 Hari'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleReject(order)}
                      className="min-h-[36px] rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 text-xs font-bold text-rose-200 transition-colors hover:bg-rose-500/25 disabled:opacity-50"
                    >
                      Tolak
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
