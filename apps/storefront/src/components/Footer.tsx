'use client';

import React from 'react';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';

export function Footer() {
  const { t, lang, settings, setFilter } = useStore();
  const brandName = settings?.brand_name || 'NOIR STUDIO';
  const supportPhone = settings?.support_phone || '0550 12 34 56';

  return (
    <footer className="border-t border-hairline bg-white mt-20">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-3">
          <h4 className="text-sm font-semibold tracking-[0.22em] uppercase">
            {brandName}
          </h4>
          <p className="text-xs text-neutral-500 leading-relaxed max-w-xs">
            {t.footerAbout}
          </p>
          <div className="pt-2 inline-block border border-hairline px-2.5 py-1 text-[10px] tracking-[0.14em] uppercase">
            ALGERIA • DZD ({t.currency})
          </div>
        </div>

        <div className="space-y-2.5">
          <h5 className="text-[11px] font-semibold tracking-[0.18em] uppercase text-noir">
            {t.footerNav}
          </h5>
          <ul className="space-y-2 text-xs text-neutral-600">
            <li>
              <Link href="/" onClick={() => setFilter({ tag: 'NEW' })} className="hover:text-noir">
                {t.new}
              </Link>
            </li>
            <li>
              <Link href="/" onClick={() => setFilter({ tag: 'BESTSELLER' })} className="hover:text-noir">
                {t.bestsellers}
              </Link>
            </li>
            <li>
              <Link href="/" onClick={() => setFilter({ gender: 'women' })} className="hover:text-noir">
                {t.women}
              </Link>
            </li>
            <li>
              <Link href="/" onClick={() => setFilter({ gender: 'men' })} className="hover:text-noir">
                {t.men}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <h5 className="text-[11px] font-semibold tracking-[0.18em] uppercase text-noir">
            {t.footerService}
          </h5>
          <ul className="space-y-2 text-xs text-neutral-600">
            <li>
              <Link href="/orders" className="hover:text-noir">
                {t.myOrders}
              </Link>
            </li>
            <li>{t.trustCod}</li>
            <li>{t.trustReturn}</li>
            <li>{t.trustDelivery}</li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <h5 className="text-[11px] font-semibold tracking-[0.18em] uppercase text-noir">
            {t.footerContact}
          </h5>
          <p className="text-xs text-neutral-600">
            {lang === 'ar' ? 'الجزائر العاصمة، حي حيدرة' : 'Hydra, Alger — Algérie'}
          </p>
          <p className="text-xs text-neutral-600 font-mono">{supportPhone}</p>
        </div>
      </div>

      <div className="border-t border-hairline py-5 px-4 sm:px-8 max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-neutral-400">
        <span>
          © {new Date().getFullYear()} {brandName}. {t.rights}
        </span>
        <span>58 WILAYAS COD • YALIDINE / ZR EXPRESS</span>
      </div>
    </footer>
  );
}
