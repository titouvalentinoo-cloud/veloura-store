'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Product } from '@noir/shared';
import { useStore } from '@/context/StoreContext';
import { ProductCard } from '@/components/ProductCard';

export default function StorefrontHomePage() {
  const { lang, t, searchQuery, filter, setFilter, setSettings } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/products', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (data.products) setProducts(data.products);
        if (data.settings) setSettings(data.settings);
      })
      .finally(() => setLoading(false));
  }, [setSettings]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (filter.tag && !p.tags.includes(filter.tag as never)) return false;
      if (filter.gender && p.gender !== filter.gender && p.gender !== 'unisex') {
        return false;
      }
      if (filter.category && p.category !== filter.category) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${p.name_fr} ${p.name_ar} ${p.category} ${p.tags.join(' ')} ${p.variants
          .map((v) => `${v.color_name_fr} ${v.color_name_ar}`)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, filter, searchQuery]);

  const hasActiveFilter = Boolean(
    filter.tag || filter.gender || filter.category || searchQuery.trim()
  );

  return (
    <div>
      {/* Full-Width Editorial Lookbook Hero Banner */}
      {!hasActiveFilter && (
        <section className="relative w-full h-[68vh] min-h-[460px] max-h-[760px] bg-studio overflow-hidden border-b border-hairline">
          <img
            src="/images/hero-lookbook.jpg"
            alt="NOIR STUDIO Editorial Lookbook"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 max-w-[1440px] mx-auto px-4 sm:px-8 pb-10 sm:pb-14 text-white">
            <p className="text-[10px] sm:text-[11px] tracking-[0.24em] uppercase mb-2 opacity-90">
              {t.heroEyebrow}
            </p>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-light tracking-[0.06em] uppercase max-w-2xl">
              {t.heroTitle}
            </h1>
            <p className="text-xs sm:text-sm text-white/85 mt-3 max-w-lg leading-relaxed">
              {t.heroSubtitle}
            </p>
            <a
              href="#lookbook-grid"
              className="inline-block mt-6 bg-white text-noir text-[11px] tracking-[0.2em] uppercase px-7 py-3.5 font-medium hover:bg-noir hover:text-white transition-colors"
            >
              {t.heroCta}
            </a>
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <section
        id="lookbook-grid"
        className="max-w-[1440px] mx-auto px-4 sm:px-8 pt-8 pb-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter({})}
            className={`text-[10px] tracking-[0.16em] uppercase px-3 py-1.5 border transition-colors ${
              !filter.tag && !filter.gender && !filter.category
                ? 'border-noir bg-noir text-white'
                : 'border-hairline text-noir hover:border-noir'
            }`}
          >
            {t.all}
          </button>
          <button
            type="button"
            onClick={() => setFilter({ tag: 'NEW' })}
            className={`text-[10px] tracking-[0.16em] uppercase px-3 py-1.5 border transition-colors ${
              filter.tag === 'NEW'
                ? 'border-noir bg-noir text-white'
                : 'border-hairline text-noir hover:border-noir'
            }`}
          >
            {t.new}
          </button>
          <button
            type="button"
            onClick={() => setFilter({ tag: 'BESTSELLER' })}
            className={`text-[10px] tracking-[0.16em] uppercase px-3 py-1.5 border transition-colors ${
              filter.tag === 'BESTSELLER'
                ? 'border-noir bg-noir text-white'
                : 'border-hairline text-noir hover:border-noir'
            }`}
          >
            {t.bestsellers}
          </button>
          <button
            type="button"
            onClick={() => setFilter({ tag: 'ARCHIVE SALE' })}
            className={`text-[10px] tracking-[0.16em] uppercase px-3 py-1.5 border transition-colors ${
              filter.tag === 'ARCHIVE SALE'
                ? 'border-crimson bg-crimson text-white'
                : 'border-hairline text-crimson hover:border-crimson'
            }`}
          >
            {t.archiveSale}
          </button>
          <button
            type="button"
            onClick={() => setFilter({ gender: 'women' })}
            className={`text-[10px] tracking-[0.16em] uppercase px-3 py-1.5 border transition-colors ${
              filter.gender === 'women'
                ? 'border-noir bg-noir text-white'
                : 'border-hairline text-noir hover:border-noir'
            }`}
          >
            {t.women}
          </button>
          <button
            type="button"
            onClick={() => setFilter({ gender: 'men' })}
            className={`text-[10px] tracking-[0.16em] uppercase px-3 py-1.5 border transition-colors ${
              filter.gender === 'men'
                ? 'border-noir bg-noir text-white'
                : 'border-hairline text-noir hover:border-noir'
            }`}
          >
            {t.men}
          </button>
        </div>

        <span className="text-[11px] text-neutral-500 tracking-[0.1em]">
          {filteredProducts.length}{' '}
          {lang === 'ar' ? 'قطع' : 'PIÈCES'}
        </span>
      </section>

      {/* 2-to-4 Column Vertical Lookbook Product Grid */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10">
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="space-y-3 animate-pulse">
                <div className="aspect-[3/4] bg-studio" />
                <div className="h-3 bg-studio w-2/3" />
                <div className="h-3 bg-studio w-1/3" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-20 text-center space-y-4">
            <p className="text-xs text-neutral-500">
              {lang === 'ar'
                ? 'لا توجد قطع مطابقة لبحثك.'
                : 'Aucune pièce ne correspond à votre recherche.'}
            </p>
            <button
              type="button"
              onClick={() => setFilter({})}
              className="border border-noir px-6 py-2.5 text-[11px] tracking-[0.16em] uppercase"
            >
              {t.all}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
