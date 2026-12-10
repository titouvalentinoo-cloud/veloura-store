'use client';

import React, { useState } from 'react';
import { CheckCircle2, PackageCheck, Search } from 'lucide-react';
import { formatPrice, Order } from '@noir/shared';
import { useStore } from '@/context/StoreContext';

export default function MyOrdersPage() {
  const { lang, t } = useStore();
  const [phone, setPhone] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(
        `/api/orders?phone=${encodeURIComponent(phone.trim())}`,
        { cache: 'no-store' }
      );
      const data = await res.json();
      setOrders(data.orders || []);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkReceived = async (orderId: string) => {
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/receive`, {
        method: 'PATCH',
      });
      const data = await res.json();
      if (res.ok && data.order) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? data.order : o))
        );
      }
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-10">
      <div className="text-center space-y-2">
        <h1 className="text-lg sm:text-xl font-semibold tracking-[0.2em] uppercase">
          {t.lookupTitle}
        </h1>
        <p className="text-xs text-neutral-500 max-w-md mx-auto">{t.lookupSub}</p>
      </div>

      <form onSubmit={handleLookup} className="flex gap-2 max-w-md mx-auto">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5"
            strokeWidth={1.25}
          />
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0550 12 34 56"
            className="w-full h-11 ps-10 pe-3 border border-hairline text-xs focus:outline-none focus:border-noir"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="h-11 px-6 bg-noir text-white text-[11px] tracking-[0.16em] uppercase font-medium hover:bg-neutral-800 transition-colors"
        >
          {loading ? '...' : t.lookupBtn}
        </button>
      </form>

      {searched && !loading && orders.length === 0 && (
        <div className="text-center py-12 border border-hairline text-xs text-neutral-500">
          {t.noOrdersFound}
        </div>
      )}

      <div className="space-y-4">
        {orders.map((order) => (
          <div key={order.id} className="border border-hairline p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-hairline">
              <div>
                <span className="text-xs font-mono font-semibold">
                  {order.order_number}
                </span>
                <span className="text-[11px] text-neutral-400 ms-3">
                  {new Date(order.created_at).toLocaleDateString()}
                </span>
              </div>
              <span
                className={`text-[10px] tracking-[0.14em] uppercase px-2.5 py-1 border ${
                  order.status === 'received'
                    ? 'border-emerald-700 text-emerald-700 bg-emerald-50'
                    : order.status === 'rejected'
                    ? 'border-crimson text-crimson bg-red-50'
                    : 'border-hairline text-noir'
                }`}
              >
                {t.statusLabels[order.status]}
              </span>
            </div>

            <div className="space-y-2">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-xs"
                >
                  <span>
                    {lang === 'ar' ? item.product_name_ar : item.product_name_fr} —{' '}
                    <span className="text-neutral-500">
                      {item.color_name} / {item.size} × {item.quantity}
                    </span>
                  </span>
                  <span className="font-medium">
                    {formatPrice(item.unit_price_da * item.quantity, lang)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-neutral-600">
                <span>
                  {order.wilaya_code} {order.wilaya_name} ({order.baladiya}) •{' '}
                  {order.delivery_mode === 'stop_desk' ? t.stopDesk : t.homeDelivery}
                </span>
                <div className="font-semibold text-noir mt-0.5">
                  {t.total}: {formatPrice(order.total_da, lang)}
                </div>
              </div>

              {order.buyer_confirmed_received || order.status === 'received' ? (
                <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
                  <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                  <span>{t.receivedConfirmed}</span>
                </div>
              ) : (
                order.status !== 'rejected' &&
                order.status !== 'cancelled' && (
                  <button
                    type="button"
                    disabled={updatingId === order.id}
                    onClick={() => handleMarkReceived(order.id)}
                    className="flex items-center gap-2 bg-noir text-white text-[11px] tracking-[0.14em] uppercase px-4 py-2.5 hover:bg-neutral-800 transition-colors disabled:opacity-50"
                  >
                    <PackageCheck className="w-4 h-4" strokeWidth={1.25} />
                    <span>{updatingId === order.id ? '...' : t.markReceived}</span>
                  </button>
                )
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
