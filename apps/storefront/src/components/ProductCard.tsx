'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { formatPrice, Product } from '@noir/shared';
import { useStore } from '@/context/StoreContext';

export function ProductCard({ product }: { product: Product }) {
  const { lang, t, addToCart } = useStore();
  const [activeColorHex, setActiveColorHex] = useState(
    product.variants[0]?.color_hex || '#111111'
  );

  const uniqueColors = Array.from(
    new Map(
      product.variants.map((v) => [
        v.color_hex,
        {
          hex: v.color_hex,
          name_fr: v.color_name_fr,
          name_ar: v.color_name_ar,
        },
      ])
    ).values()
  );

  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
  const firstAvailableVariant =
    product.variants.find(
      (v) => v.color_hex === activeColorHex && v.stock > 0
    ) || product.variants.find((v) => v.stock > 0);

  const displayPrice = product.sale_price_da ?? product.price_da;
  const isOnSale =
    product.sale_price_da !== null && product.sale_price_da < product.price_da;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!firstAvailableVariant) return;
    addToCart({
      productId: product.id,
      variantId: firstAvailableVariant.id,
      slug: product.slug,
      name_fr: product.name_fr,
      name_ar: product.name_ar,
      color_name_fr: firstAvailableVariant.color_name_fr,
      color_name_ar: firstAvailableVariant.color_name_ar,
      color_hex: firstAvailableVariant.color_hex,
      size: firstAvailableVariant.size,
      price_da: displayPrice,
      cogs_da: product.cogs_da,
      quantity: 1,
      maxStock: firstAvailableVariant.stock,
      image: product.images[0] || '/images/blazer-black.svg',
    });
  };

  return (
    <div className="group flex flex-col">
      <Link
        href={`/product/${product.slug}`}
        className="relative aspect-[3/4] bg-studio overflow-hidden block"
      >
        <img
          src={product.images[0] || '/images/blazer-black.svg'}
          alt={lang === 'ar' ? product.name_ar : product.name_fr}
          className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
        />

        {/* Top-left tag / stock badge */}
        <div className="absolute top-3 start-3 flex flex-col gap-1.5">
          {totalStock === 0 ? (
            <span className="bg-noir text-white text-[9px] tracking-[0.16em] uppercase px-2 py-1">
              {t.soldOut}
            </span>
          ) : (
            <span className="bg-white/90 backdrop-blur-sm text-noir text-[9px] tracking-[0.12em] uppercase px-2 py-1 border border-hairline">
              {totalStock} {totalStock === 1 ? t.pieceLeft : t.piecesLeft}
            </span>
          )}
          {isOnSale && (
            <span className="bg-crimson text-white text-[9px] tracking-[0.14em] uppercase px-2 py-0.5 w-fit">
              SALE
            </span>
          )}
        </div>

        {/* Quick-Add "+" Button */}
        {firstAvailableVariant && (
          <button
            type="button"
            onClick={handleQuickAdd}
            title={t.quickAdd}
            aria-label={t.quickAdd}
            className="absolute bottom-3 end-3 w-9 h-9 bg-white text-noir border border-hairline flex items-center justify-center hover:bg-noir hover:text-white hover:border-noir transition-colors"
          >
            <Plus className="w-4 h-4" strokeWidth={1.25} />
          </button>
        )}
      </Link>

      {/* Product Info */}
      <div className="pt-3 space-y-1.5">
        {/* Color Swatches */}
        {uniqueColors.length > 0 && (
          <div className="flex items-center gap-1.5">
            {uniqueColors.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => setActiveColorHex(c.hex)}
                title={lang === 'ar' ? c.name_ar : c.name_fr}
                className={`w-3.5 h-3.5 rounded-full border transition-all ${
                  activeColorHex === c.hex
                    ? 'border-noir scale-110 ring-1 ring-noir ring-offset-1'
                    : 'border-neutral-300'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        )}

        <Link
          href={`/product/${product.slug}`}
          className="block text-xs text-noir hover:underline truncate"
        >
          {lang === 'ar' ? product.name_ar : product.name_fr}
        </Link>

        <div className="flex items-center gap-2 text-xs">
          {isOnSale ? (
            <>
              <span className="font-semibold text-crimson">
                {formatPrice(displayPrice, lang)}
              </span>
              <span className="text-neutral-400 line-through">
                {formatPrice(product.price_da, lang)}
              </span>
            </>
          ) : (
            <span className="font-medium text-noir">
              {formatPrice(displayPrice, lang)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
