'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, Trash2, X, CheckCircle2 } from 'lucide-react';
import { ALGERIA_WILAYAS, DeliveryMode, formatPrice } from '@noir/shared';
import { useStore } from '@/context/StoreContext';

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    cartCount,
    cartSubtotal,
    updateQuantity,
    removeFromCart,
    clearCart,
    lang,
    t,
    settings,
  } = useStore();

  const [showCheckout, setShowCheckout] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [wilayaCode, setWilayaCode] = useState('16');
  const [baladiya, setBaladiya] = useState('Alger Centre');
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('home');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successOrderNumber, setSuccessOrderNumber] = useState<string | null>(null);

  if (!cartOpen) return null;

  const selectedWilaya =
    ALGERIA_WILAYAS.find((w) => w.code === wilayaCode) || ALGERIA_WILAYAS[15];
  const stopDeskFee = settings?.stop_desk_fee_da ?? 400;
  const homeFee = settings?.home_delivery_fee_da ?? 600;
  const shippingFee = deliveryMode === 'stop_desk' ? stopDeskFee : homeFee;
  const grandTotal = cartSubtotal + shippingFee;

  const handleWilayaChange = (code: string) => {
    setWilayaCode(code);
    const w = ALGERIA_WILAYAS.find((item) => item.code === code);
    if (w && w.baladiyas.length > 0) {
      setBaladiya(w.baladiyas[0]);
    } else {
      setBaladiya('');
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          phone,
          wilaya_code: selectedWilaya.code,
          wilaya_name: selectedWilaya.name_fr,
          baladiya,
          delivery_mode: deliveryMode,
          items: cart.map((item) => ({
            product_id: item.productId,
            variant_id: item.variantId,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Error creating order');
      }
      setSuccessOrderNumber(data.order.order_number);
      clearCart();
      setShowCheckout(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/40"
        onClick={() => {
          setCartOpen(false);
          setSuccessOrderNumber(null);
        }}
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-s border-hairline">
        {/* Header */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-hairline">
          <span className="text-xs font-semibold tracking-[0.18em] uppercase">
            {t.cart} ({cartCount})
          </span>
          <button
            type="button"
            onClick={() => {
              setCartOpen(false);
              setSuccessOrderNumber(null);
            }}
            className="p-1.5 text-noir hover:opacity-60"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" strokeWidth={1.25} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {successOrderNumber ? (
            <div className="py-12 text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 mx-auto text-noir" strokeWidth={1.25} />
              <h3 className="text-sm font-semibold tracking-[0.18em] uppercase">
                {t.orderSuccessTitle}
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {t.orderSuccessMsg}
              </p>
              <div className="border border-hairline py-3 px-4 inline-block text-xs font-mono">
                {t.orderNumber}: <strong>{successOrderNumber}</strong>
              </div>
              <div className="pt-4">
                <Link
                  href="/orders"
                  onClick={() => {
                    setCartOpen(false);
                    setSuccessOrderNumber(null);
                  }}
                  className="inline-block bg-noir text-white text-[11px] tracking-[0.16em] uppercase px-6 py-3"
                >
                  {t.myOrders}
                </Link>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="text-xs text-neutral-500">{t.emptyCart}</p>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="border border-noir px-6 py-2.5 text-[11px] tracking-[0.16em] uppercase hover:bg-noir hover:text-white transition-colors"
              >
                {t.continueShopping}
              </button>
            </div>
          ) : showCheckout ? (
            <form onSubmit={handleSubmitOrder} className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-hairline">
                <h4 className="text-xs font-semibold tracking-[0.16em] uppercase">
                  {t.directOrderTitle}
                </h4>
                <button
                  type="button"
                  onClick={() => setShowCheckout(false)}
                  className="text-[11px] underline text-neutral-500"
                >
                  {lang === 'ar' ? 'رجوع' : 'Retour'}
                </button>
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-crimson text-crimson text-xs">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                    {t.firstName} *
                  </label>
                  <input
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full h-10 px-3 border border-hairline text-xs focus:outline-none focus:border-noir"
                  />
                </div>
                <div>
                  <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                    {t.lastName} *
                  </label>
                  <input
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full h-10 px-3 border border-hairline text-xs focus:outline-none focus:border-noir"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                  {t.phone} *
                </label>
                <input
                  required
                  type="tel"
                  placeholder="0550 12 34 56"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-10 px-3 border border-hairline text-xs focus:outline-none focus:border-noir"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                    {t.wilaya} *
                  </label>
                  <select
                    value={wilayaCode}
                    onChange={(e) => handleWilayaChange(e.target.value)}
                    className="w-full h-10 px-2.5 border border-hairline text-xs bg-white focus:outline-none focus:border-noir"
                  >
                    {ALGERIA_WILAYAS.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} — {lang === 'ar' ? w.name_ar : w.name_fr}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                    {t.baladiya} *
                  </label>
                  <select
                    value={baladiya}
                    onChange={(e) => setBaladiya(e.target.value)}
                    className="w-full h-10 px-2.5 border border-hairline text-xs bg-white focus:outline-none focus:border-noir"
                  >
                    {selectedWilaya.baladiyas.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1.5">
                  {t.deliveryMethod}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryMode('stop_desk')}
                    className={`p-3 border text-start text-xs transition-colors ${
                      deliveryMode === 'stop_desk'
                        ? 'border-noir bg-noir text-white'
                        : 'border-hairline hover:border-noir'
                    }`}
                  >
                    <div className="font-medium">{t.stopDesk}</div>
                    <div className="text-[11px] opacity-80 mt-0.5">
                      {formatPrice(stopDeskFee, lang)}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryMode('home')}
                    className={`p-3 border text-start text-xs transition-colors ${
                      deliveryMode === 'home'
                        ? 'border-noir bg-noir text-white'
                        : 'border-hairline hover:border-noir'
                    }`}
                  >
                    <div className="font-medium">{t.homeDelivery}</div>
                    <div className="text-[11px] opacity-80 mt-0.5">
                      {formatPrice(homeFee, lang)}
                    </div>
                  </button>
                </div>
              </div>

              <div className="border-t border-hairline pt-4 space-y-2 text-xs">
                <div className="flex justify-between text-neutral-600">
                  <span>{t.subtotal}</span>
                  <span>{formatPrice(cartSubtotal, lang)}</span>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <span>{t.shippingFee}</span>
                  <span>{formatPrice(shippingFee, lang)}</span>
                </div>
                <div className="flex justify-between font-semibold text-sm pt-2 border-t border-hairline">
                  <span>{t.total}</span>
                  <span>{formatPrice(grandTotal, lang)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 bg-noir text-white text-xs tracking-[0.18em] uppercase font-medium hover:bg-neutral-800 transition-colors disabled:opacity-50"
              >
                {submitting ? '...' : t.orderNow}
              </button>
            </form>
          ) : (
            <div className="divide-y divide-hairline">
              {cart.map((item) => (
                <div key={item.variantId} className="py-4 flex gap-4">
                  <Link
                    href={`/product/${item.slug}`}
                    onClick={() => setCartOpen(false)}
                    className="w-20 h-28 bg-studio shrink-0 overflow-hidden"
                  >
                    <img
                      src={item.image}
                      alt={lang === 'ar' ? item.name_ar : item.name_fr}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between gap-2">
                        <Link
                          href={`/product/${item.slug}`}
                          onClick={() => setCartOpen(false)}
                          className="text-xs font-medium text-noir truncate hover:underline"
                        >
                          {lang === 'ar' ? item.name_ar : item.name_fr}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.variantId)}
                          className="text-neutral-400 hover:text-crimson"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.25} />
                        </button>
                      </div>
                      <p className="text-[11px] text-neutral-500 mt-1">
                        {lang === 'ar' ? item.color_name_ar : item.color_name_fr} • {item.size}
                      </p>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center border border-hairline">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                          className="w-7 h-7 flex items-center justify-center hover:bg-studio"
                        >
                          <Minus className="w-3 h-3" strokeWidth={1.25} />
                        </button>
                        <span className="w-8 text-center text-xs">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                          className="w-7 h-7 flex items-center justify-center hover:bg-studio"
                        >
                          <Plus className="w-3 h-3" strokeWidth={1.25} />
                        </button>
                      </div>
                      <span className="text-xs font-medium">
                        {formatPrice(item.price_da * item.quantity, lang)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && !showCheckout && !successOrderNumber && (
          <div className="p-6 border-t border-hairline space-y-4 bg-white">
            <div className="flex items-center justify-between text-xs">
              <span className="uppercase tracking-[0.14em] text-neutral-500">
                {t.subtotal}
              </span>
              <span className="text-sm font-semibold">
                {formatPrice(cartSubtotal, lang)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowCheckout(true)}
              className="w-full h-12 bg-noir text-white text-xs tracking-[0.18em] uppercase font-medium hover:bg-neutral-800 transition-colors"
            >
              {t.checkoutNow}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
