'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronDown, ChevronRight, Package, X } from 'lucide-react';
import { Category } from '@noir/shared';
import { useStore } from '@/context/StoreContext';

const CATEGORIES: Category[] = [
  'outerwear',
  'tops',
  'trousers',
  'dresses',
  'knitwear',
  'accessories',
];

export function MenuDrawer() {
  const { drawerOpen, setDrawerOpen, t, lang, setFilter, settings } = useStore();
  const router = useRouter();
  const [womenOpen, setWomenOpen] = useState(true);
  const [menOpen, setMenOpen] = useState(false);

  if (!drawerOpen) return null;

  const applyFilter = (f: { tag?: string; gender?: string; category?: string }) => {
    setFilter(f);
    setDrawerOpen(false);
    router.push('/');
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 transition-opacity"
        onClick={() => setDrawerOpen(false)}
      />

      {/* Full-height Slide-out Drawer */}
      <aside className="relative z-10 w-full max-w-sm bg-white h-full flex flex-col border-e border-hairline overflow-y-auto">
        <div className="h-16 px-6 flex items-center justify-between border-b border-hairline">
          <span className="text-sm font-semibold tracking-[0.22em] uppercase">
            {settings?.brand_name || 'NOIR STUDIO'}
          </span>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="p-1.5 text-noir hover:opacity-60"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" strokeWidth={1.25} />
          </button>
        </div>

        <nav className="flex-1 px-6 py-6 space-y-6">
          {/* Editorial Highlights */}
          <div className="space-y-3 border-b border-hairline pb-6">
            <button
              type="button"
              onClick={() => applyFilter({ tag: 'NEW' })}
              className="block w-full text-start text-xs tracking-[0.18em] uppercase font-medium hover:opacity-60"
            >
              {t.new}
            </button>
            <button
              type="button"
              onClick={() => applyFilter({ tag: 'BESTSELLER' })}
              className="block w-full text-start text-xs tracking-[0.18em] uppercase font-medium hover:opacity-60"
            >
              {t.bestsellers}
            </button>
            <button
              type="button"
              onClick={() => applyFilter({ tag: 'BACK IN STOCK' })}
              className="block w-full text-start text-xs tracking-[0.18em] uppercase font-medium hover:opacity-60"
            >
              {t.backInStock}
            </button>
            <button
              type="button"
              onClick={() => applyFilter({ tag: 'ARCHIVE SALE' })}
              className="block w-full text-start text-xs tracking-[0.18em] uppercase font-semibold text-crimson hover:opacity-75"
            >
              {t.archiveSale}
            </button>
          </div>

          {/* Expandable Women Group */}
          <div className="border-b border-hairline pb-4">
            <button
              type="button"
              onClick={() => setWomenOpen((v) => !v)}
              className="w-full flex items-center justify-between py-1 text-xs tracking-[0.18em] uppercase font-semibold"
            >
              <span>{t.women}</span>
              {womenOpen ? (
                <ChevronDown className="w-4 h-4" strokeWidth={1.25} />
              ) : (
                <ChevronRight className="w-4 h-4 rtl:rotate-180" strokeWidth={1.25} />
              )}
            </button>
            {womenOpen && (
              <div className="mt-3 ps-3 space-y-2.5">
                <button
                  type="button"
                  onClick={() => applyFilter({ gender: 'women' })}
                  className="block w-full text-start text-xs text-neutral-600 hover:text-noir"
                >
                  {t.all}
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={`w-${cat}`}
                    type="button"
                    onClick={() => applyFilter({ gender: 'women', category: cat })}
                    className="block w-full text-start text-xs text-neutral-600 hover:text-noir"
                  >
                    {t.categories[cat]}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Expandable Men Group */}
          <div className="border-b border-hairline pb-4">
            <button
              type="button"
              onClick={() => setMenOpen((v) => !v)}
              className="w-full flex items-center justify-between py-1 text-xs tracking-[0.18em] uppercase font-semibold"
            >
              <span>{t.men}</span>
              {menOpen ? (
                <ChevronDown className="w-4 h-4" strokeWidth={1.25} />
              ) : (
                <ChevronRight className="w-4 h-4 rtl:rotate-180" strokeWidth={1.25} />
              )}
            </button>
            {menOpen && (
              <div className="mt-3 ps-3 space-y-2.5">
                <button
                  type="button"
                  onClick={() => applyFilter({ gender: 'men' })}
                  className="block w-full text-start text-xs text-neutral-600 hover:text-noir"
                >
                  {t.all}
                </button>
                {CATEGORIES.filter((c) => c !== 'dresses').map((cat) => (
                  <button
                    key={`m-${cat}`}
                    type="button"
                    onClick={() => applyFilter({ gender: 'men', category: cat })}
                    className="block w-full text-start text-xs text-neutral-600 hover:text-noir"
                  >
                    {t.categories[cat]}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* All Clothing Categories */}
          <div className="space-y-2.5 border-b border-hairline pb-6">
            <p className="text-[10px] tracking-[0.2em] uppercase text-neutral-400">
              {lang === 'ar' ? 'الفئات' : 'CATÉGORIES'}
            </p>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => applyFilter({ category: cat })}
                className="block w-full text-start text-xs text-noir hover:opacity-60"
              >
                {t.categories[cat]}
              </button>
            ))}
          </div>

          {/* My Orders */}
          <Link
            href="/orders"
            onClick={() => setDrawerOpen(false)}
            className="flex items-center gap-2.5 text-xs tracking-[0.16em] uppercase font-medium text-noir hover:opacity-60"
          >
            <Package className="w-4 h-4" strokeWidth={1.25} />
            <span>{t.myOrders}</span>
          </Link>
        </nav>

        {/* Bottom DZD Currency Badge */}
        <div className="px-6 py-4 border-t border-hairline flex items-center justify-between text-[11px] text-neutral-500">
          <span>ALGERIA (58 WILAYAS)</span>
          <span className="border border-hairline px-2.5 py-1 text-noir font-medium tracking-[0.12em]">
            DZD ({t.currency})
          </span>
        </div>
      </aside>
    </div>
  );
}
