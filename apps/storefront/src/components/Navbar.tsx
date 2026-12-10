'use client';

import React from 'react';
import Link from 'next/link';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

export function Navbar() {
  const {
    lang,
    toggleLang,
    t,
    cartCount,
    setCartOpen,
    setDrawerOpen,
    searchQuery,
    setSearchQuery,
    setFilter,
    settings,
  } = useStore();

  const announcement =
    lang === 'ar'
      ? settings?.announcement_ar ||
        'توصيل لـ 58 ولاية • الدفع عند الاستلام • التشكيلة الجديدة'
      : settings?.announcement_fr ||
        'LIVRAISON 58 WILAYAS • PAIEMENT À LA LIVRAISON • NOUVELLE COLLECTION';

  const brandName = settings?.brand_name || 'NOIR STUDIO';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-hairline">
      {/* Top Announcement Bar */}
      <div className="bg-noir text-white text-[10px] sm:text-[11px] tracking-[0.18em] uppercase py-2 px-4 text-center font-medium">
        {announcement}
      </div>

      {/* Main Navigation Row */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Hamburger + Desktop Quick Links */}
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Menu"
            className="p-1.5 -ms-1.5 text-noir hover:opacity-60 transition-opacity"
          >
            <Menu className="w-5 h-5" strokeWidth={1.25} />
          </button>

          <Link
            href="/"
            onClick={() => {
              setFilter({});
              setSearchQuery('');
            }}
            className="text-lg sm:text-xl font-semibold tracking-[0.22em] uppercase text-noir whitespace-nowrap"
          >
            {brandName}
          </Link>
        </div>

        {/* Center: Rounded Pill Search Bar */}
        <div className="hidden md:flex flex-1 max-w-md mx-4">
          <div className="relative w-full">
            <Search
              className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-4 pointer-events-none"
              strokeWidth={1.25}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full h-9 ps-10 pe-9 rounded-full border border-hairline bg-[#FAFAFA] text-xs text-noir placeholder:text-neutral-400 focus:outline-none focus:border-noir transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 -translate-y-1/2 end-3 text-neutral-400 hover:text-noir"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.25} />
              </button>
            )}
          </div>
        </div>

        {/* Right: My Orders, FR/AR Toggle, Cart (N) */}
        <div className="flex items-center gap-3 sm:gap-5">
          <Link
            href="/orders"
            className="hidden sm:inline-block text-[11px] tracking-[0.14em] uppercase text-noir hover:opacity-60 transition-opacity whitespace-nowrap"
          >
            {t.myOrders}
          </Link>

          <button
            type="button"
            onClick={toggleLang}
            className="text-[11px] font-medium tracking-[0.12em] uppercase border border-hairline px-2.5 py-1 hover:border-noir transition-colors"
          >
            {lang === 'fr' ? 'AR' : 'FR'}
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex items-center gap-1.5 text-[11px] tracking-[0.14em] uppercase text-noir hover:opacity-60 transition-opacity whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.25} />
            <span>
              {t.cart} ({cartCount})
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="md:hidden px-4 pb-3">
        <div className="relative w-full">
          <Search
            className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
            strokeWidth={1.25}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full h-9 ps-9 pe-8 rounded-full border border-hairline bg-[#FAFAFA] text-xs text-noir placeholder:text-neutral-400 focus:outline-none focus:border-noir"
          />
        </div>
      </div>
    </header>
  );
}
