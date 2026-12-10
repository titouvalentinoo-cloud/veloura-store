'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Banknote,
  CheckCircle2,
  ChevronDown,
  MessageCircle,
  RotateCcw,
  Ruler,
  Truck,
} from 'lucide-react';
import {
  ALGERIA_WILAYAS,
  DeliveryMode,
  formatPrice,
  Product,
  Size,
  StoreSettings,
} from '@noir/shared';
import { useStore } from '@/context/StoreContext';
import { SizeGuideModal } from '@/components/SizeGuideModal';
import { ProductCard } from '@/components/ProductCard';

const SIZES: Size[] = ['S', 'M', 'L', 'XL'];

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang, t, addToCart, setSettings } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [localSettings, setLocalSettings] = useState<StoreSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const [activeImage, setActiveImage] = useState(0);
  const [selectedColorHex, setSelectedColorHex] = useState('');
  const [selectedSize, setSelectedSize] = useState<Size>('M');
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string | null>('fabric');

  // Direct COD Order Form State
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [wilayaCode, setWilayaCode] = useState('16');
  const [baladiya, setBaladiya] = useState('Alger Centre');
  const [quantity, setQuantity] = useState(1);
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('home');
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [createdOrderNumber, setCreatedOrderNumber] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/products/${slug}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (data.product) {
          const p: Product = data.product;
          setProduct(p);
          const firstAvail = p.variants.find((v) => v.stock > 0) || p.variants[0];
          if (firstAvail) {
            setSelectedColorHex(firstAvail.color_hex);
            setSelectedSize(firstAvail.size);
          }
        }
        if (data.related) setRelated(data.related);
        if (data.settings) {
          setLocalSettings(data.settings);
          setSettings(data.settings);
        }
      })
      .finally(() => setLoading(false));
  }, [slug, setSettings]);

  const uniqueColors = useMemo(() => {
    if (!product) return [];
    return Array.from(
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
  }, [product]);

  const activeVariant = useMemo(() => {
    if (!product) return null;
    return (
      product.variants.find(
        (v) => v.color_hex === selectedColorHex && v.size === selectedSize
      ) || null
    );
  }, [product, selectedColorHex, selectedSize]);

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
        <div className="lg:col-span-7 aspect-[3/4] bg-studio" />
        <div className="lg:col-span-5 space-y-4">
          <div className="h-6 bg-studio w-2/3" />
          <div className="h-5 bg-studio w-1/3" />
          <div className="h-48 bg-studio w-full" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-24 text-center space-y-4">
        <p className="text-sm text-neutral-500">Product not found.</p>
        <Link
          href="/"
          className="inline-block border border-noir px-6 py-2.5 text-xs uppercase tracking-[0.16em]"
        >
          {t.continueShopping}
        </Link>
      </div>
    );
  }

  const unitPrice = product.sale_price_da ?? product.price_da;
  const isOnSale =
    product.sale_price_da !== null && product.sale_price_da < product.price_da;
  const maxStock = activeVariant?.stock ?? 0;

  const selectedWilaya =
    ALGERIA_WILAYAS.find((w) => w.code === wilayaCode) || ALGERIA_WILAYAS[15];
  const stopDeskFee = localSettings?.stop_desk_fee_da ?? 400;
  const homeFee = localSettings?.home_delivery_fee_da ?? 600;
  const shippingFee = deliveryMode === 'stop_desk' ? stopDeskFee : homeFee;
  const subtotal = unitPrice * quantity;
  const grandTotal = subtotal + shippingFee;

  const handleWilayaChange = (code: string) => {
    setWilayaCode(code);
    const w = ALGERIA_WILAYAS.find((item) => item.code === code);
    setBaladiya(w?.baladiyas[0] || '');
  };

  const handleDirectOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVariant || activeVariant.stock < quantity) return;
    setOrderError('');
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
          items: [
            {
              product_id: product.id,
              variant_id: activeVariant.id,
              quantity,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to place order');
      setCreatedOrderNumber(data.order.order_number);
    } catch (err) {
      setOrderError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappNumber = localSettings?.whatsapp_number || '213550123456';
  const whatsappText = encodeURIComponent(
    `Bonjour ${localSettings?.brand_name || 'NOIR STUDIO'}, je souhaite commander :\n` +
      `• Produit : ${product.name_fr}\n` +
      `• Couleur : ${activeVariant?.color_name_fr || ''} | Taille : ${selectedSize} | Qté : ${quantity}\n` +
      `• Wilaya : ${selectedWilaya.code} ${selectedWilaya.name_fr} (${baladiya})\n` +
      `• Livraison : ${deliveryMode === 'stop_desk' ? 'Stop Desk' : 'Domicile'}\n` +
      `• Total : ${grandTotal} DA`
  );

  const images =
    product.images.length > 0 ? product.images : ['/images/blazer-black.svg'];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Left: Studio Photo + Multi-angle Thumbnail Gallery */}
        <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
          {images.length > 1 && (
            <div className="flex sm:flex-col gap-3 overflow-x-auto sm:w-20 shrink-0">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`aspect-[3/4] w-16 sm:w-full bg-studio overflow-hidden border transition-colors shrink-0 ${
                    activeImage === idx ? 'border-noir' : 'border-hairline'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name_fr} ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <div className="flex-1 aspect-[3/4] bg-studio overflow-hidden border border-hairline">
            <img
              src={images[activeImage] || images[0]}
              alt={lang === 'ar' ? product.name_ar : product.name_fr}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Right: Product Info + Direct COD Order Form */}
        <div className="lg:col-span-5 space-y-6">
          {/* Title & Price */}
          <div className="border-b border-hairline pb-5 space-y-2">
            <div className="flex flex-wrap gap-2">
              {product.tags.map((tag) => (
                <span
                  key={tag}
                  className={`text-[9px] tracking-[0.16em] uppercase px-2 py-0.5 border ${
                    tag === 'ARCHIVE SALE'
                      ? 'border-crimson text-crimson'
                      : 'border-hairline text-neutral-600'
                  }`}
                >
                  {tag}
                </span>
              ))}
            </div>
            <h1 className="text-xl sm:text-2xl font-normal tracking-[0.04em] text-noir">
              {lang === 'ar' ? product.name_ar : product.name_fr}
            </h1>
            <div className="flex items-center gap-3 text-base">
              {isOnSale ? (
                <>
                  <span className="font-semibold text-crimson">
                    {formatPrice(unitPrice, lang)}
                  </span>
                  <span className="text-neutral-400 line-through text-sm">
                    {formatPrice(product.price_da, lang)}
                  </span>
                </>
              ) : (
                <span className="font-medium text-noir">
                  {formatPrice(unitPrice, lang)}
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed pt-1">
              {lang === 'ar' ? product.description_ar : product.description_fr}
            </p>
          </div>

          {/* Color Swatches */}
          <div className="space-y-2">
            <div className="text-[11px] tracking-[0.14em] uppercase text-neutral-500">
              {t.selectColor}:{' '}
              <span className="text-noir font-medium">
                {lang === 'ar'
                  ? activeVariant?.color_name_ar
                  : activeVariant?.color_name_fr}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              {uniqueColors.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => {
                    setSelectedColorHex(c.hex);
                    setQuantity(1);
                  }}
                  className={`w-7 h-7 rounded-full border transition-all ${
                    selectedColorHex === c.hex
                      ? 'border-noir ring-1 ring-noir ring-offset-2'
                      : 'border-neutral-300'
                  }`}
                  style={{ backgroundColor: c.hex }}
                  title={lang === 'ar' ? c.name_ar : c.name_fr}
                />
              ))}
            </div>
          </div>

          {/* Size Selector + Size Guide Modal Trigger */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] tracking-[0.14em] uppercase text-neutral-500">
                {t.selectSize}
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="flex items-center gap-1.5 text-[11px] underline text-noir hover:opacity-60"
              >
                <Ruler className="w-3.5 h-3.5" strokeWidth={1.25} />
                <span>{t.sizeGuide}</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {SIZES.map((sz) => {
                const variant = product.variants.find(
                  (v) => v.color_hex === selectedColorHex && v.size === sz
                );
                const stock = variant?.stock ?? 0;
                const isSelected = selectedSize === sz;
                const isSoldOut = stock === 0;
                return (
                  <button
                    key={sz}
                    type="button"
                    disabled={isSoldOut}
                    onClick={() => {
                      setSelectedSize(sz);
                      setQuantity(1);
                    }}
                    className={`h-11 border text-xs tracking-[0.12em] uppercase transition-colors relative ${
                      isSoldOut
                        ? 'border-hairline text-neutral-300 bg-neutral-50 cursor-not-allowed line-through'
                        : isSelected
                        ? 'border-noir bg-noir text-white font-medium'
                        : 'border-hairline text-noir hover:border-noir'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>

            {activeVariant && (
              <p className="text-[11px] text-neutral-500">
                {activeVariant.stock > 0
                  ? `${activeVariant.stock} ${
                      activeVariant.stock === 1 ? t.pieceLeft : t.piecesLeft
                    }`
                  : t.soldOut}
              </p>
            )}
          </div>

          {/* 3 Trust Badges */}
          <div className="grid grid-cols-3 gap-2 py-4 border-y border-hairline">
            <div className="text-center space-y-1 px-1">
              <Banknote className="w-4 h-4 mx-auto text-noir" strokeWidth={1.25} />
              <div className="text-[10px] font-medium uppercase tracking-[0.06em]">
                {t.trustCod}
              </div>
              <div className="text-[10px] text-neutral-500 leading-tight">
                {t.trustCodSub}
              </div>
            </div>
            <div className="text-center space-y-1 px-1 border-x border-hairline">
              <RotateCcw className="w-4 h-4 mx-auto text-noir" strokeWidth={1.25} />
              <div className="text-[10px] font-medium uppercase tracking-[0.06em]">
                {t.trustReturn}
              </div>
              <div className="text-[10px] text-neutral-500 leading-tight">
                {t.trustReturnSub}
              </div>
            </div>
            <div className="text-center space-y-1 px-1">
              <Truck className="w-4 h-4 mx-auto text-noir" strokeWidth={1.25} />
              <div className="text-[10px] font-medium uppercase tracking-[0.06em]">
                {t.trustDelivery}
              </div>
              <div className="text-[10px] text-neutral-500 leading-tight">
                {t.trustDeliverySub}
              </div>
            </div>
          </div>

          {/* Direct COD Order Form */}
          {createdOrderNumber ? (
            <div className="border border-noir p-6 text-center space-y-3 bg-studio/40">
              <CheckCircle2 className="w-8 h-8 mx-auto text-noir" strokeWidth={1.25} />
              <h3 className="text-xs font-semibold tracking-[0.18em] uppercase">
                {t.orderSuccessTitle}
              </h3>
              <p className="text-xs text-neutral-600">{t.orderSuccessMsg}</p>
              <div className="text-xs font-mono border border-hairline bg-white py-2 px-4 inline-block">
                {t.orderNumber}: <strong>{createdOrderNumber}</strong>
              </div>
              <div>
                <Link
                  href="/orders"
                  className="inline-block mt-2 text-[11px] underline uppercase tracking-[0.14em]"
                >
                  {t.myOrders}
                </Link>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleDirectOrder}
              className="border border-hairline p-5 space-y-4 bg-[#FAFAFA]"
            >
              <h2 className="text-xs font-semibold tracking-[0.18em] uppercase">
                {t.directOrderTitle}
              </h2>

              {orderError && (
                <div className="p-2.5 bg-red-50 border border-crimson text-crimson text-xs">
                  {orderError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder={`${t.firstName} *`}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="h-10 px-3 bg-white border border-hairline text-xs focus:outline-none focus:border-noir"
                />
                <input
                  required
                  placeholder={`${t.lastName} *`}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="h-10 px-3 bg-white border border-hairline text-xs focus:outline-none focus:border-noir"
                />
              </div>

              <input
                required
                type="tel"
                placeholder={`${t.phone} (ex: 0550 12 34 56) *`}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-hairline text-xs focus:outline-none focus:border-noir"
              />

              <div className="grid grid-cols-2 gap-3">
                <select
                  value={wilayaCode}
                  onChange={(e) => handleWilayaChange(e.target.value)}
                  className="h-10 px-2.5 bg-white border border-hairline text-xs focus:outline-none focus:border-noir"
                >
                  {ALGERIA_WILAYAS.map((w) => (
                    <option key={w.code} value={w.code}>
                      {w.code} — {lang === 'ar' ? w.name_ar : w.name_fr}
                    </option>
                  ))}
                </select>

                <select
                  value={baladiya}
                  onChange={(e) => setBaladiya(e.target.value)}
                  className="h-10 px-2.5 bg-white border border-hairline text-xs focus:outline-none focus:border-noir"
                >
                  {selectedWilaya.baladiyas.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity & Delivery Mode */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.12em] text-neutral-500 mb-1">
                    {t.quantity}
                  </label>
                  <select
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    disabled={maxStock === 0}
                    className="w-full h-10 px-2.5 bg-white border border-hairline text-xs focus:outline-none focus:border-noir"
                  >
                    {Array.from({ length: Math.max(1, Math.min(10, maxStock)) }, (_, i) => i + 1).map(
                      (n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-[10px] uppercase tracking-[0.12em] text-neutral-500 mb-1">
                    {t.deliveryMethod}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliveryMode('stop_desk')}
                      className={`h-10 px-2 border text-[11px] transition-colors ${
                        deliveryMode === 'stop_desk'
                          ? 'border-noir bg-noir text-white'
                          : 'border-hairline bg-white text-noir'
                      }`}
                    >
                      Stop Desk ({formatPrice(stopDeskFee, lang)})
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryMode('home')}
                      className={`h-10 px-2 border text-[11px] transition-colors ${
                        deliveryMode === 'home'
                          ? 'border-noir bg-noir text-white'
                          : 'border-hairline bg-white text-noir'
                      }`}
                    >
                      {lang === 'ar' ? 'للمنزل' : 'Domicile'} ({formatPrice(homeFee, lang)})
                    </button>
                  </div>
                </div>
              </div>

              {/* Live Total Summary */}
              <div className="border-t border-hairline pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-neutral-600">
                  <span>{t.subtotal}</span>
                  <span>{formatPrice(subtotal, lang)}</span>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <span>{t.shippingFee}</span>
                  <span>{formatPrice(shippingFee, lang)}</span>
                </div>
                <div className="flex justify-between font-semibold text-sm pt-1.5 border-t border-hairline">
                  <span>{t.total}</span>
                  <span>{formatPrice(grandTotal, lang)}</span>
                </div>
              </div>

              {/* Primary Order Now + Add to Cart + WhatsApp */}
              <div className="space-y-2.5 pt-1">
                <button
                  type="submit"
                  disabled={maxStock === 0 || submitting}
                  className="w-full h-12 bg-noir text-white text-xs tracking-[0.18em] uppercase font-medium hover:bg-neutral-800 transition-colors disabled:opacity-40"
                >
                  {maxStock === 0 ? t.soldOut : submitting ? '...' : t.orderNow}
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={maxStock === 0 || !activeVariant}
                    onClick={() => {
                      if (!activeVariant) return;
                      addToCart({
                        productId: product.id,
                        variantId: activeVariant.id,
                        slug: product.slug,
                        name_fr: product.name_fr,
                        name_ar: product.name_ar,
                        color_name_fr: activeVariant.color_name_fr,
                        color_name_ar: activeVariant.color_name_ar,
                        color_hex: activeVariant.color_hex,
                        size: activeVariant.size,
                        price_da: unitPrice,
                        cogs_da: product.cogs_da,
                        quantity,
                        maxStock: activeVariant.stock,
                        image: images[0],
                      });
                    }}
                    className="h-11 border border-noir bg-white text-noir text-[11px] tracking-[0.14em] uppercase hover:bg-studio transition-colors disabled:opacity-40"
                  >
                    + {t.cart}
                  </button>

                  <a
                    href={`https://wa.me/${whatsappNumber}?text=${whatsappText}`}
                    target="_blank"
                    rel="noreferrer"
                    className="h-11 border border-noir bg-white text-noir text-[11px] tracking-[0.12em] uppercase flex items-center justify-center gap-1.5 hover:bg-studio transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.25} />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </form>
          )}

          {/* Detailed Accordion Info */}
          <div className="divide-y divide-hairline border-t border-b border-hairline">
            {[
              {
                key: 'fabric',
                title: t.fabricCare,
                body: lang === 'ar' ? product.fabric_care_ar : product.fabric_care_fr,
              },
              {
                key: 'shipping',
                title: t.shippingReturns,
                body:
                  lang === 'ar'
                    ? 'توصيل سريع خلال 1-3 أيام إلى 58 ولاية. الدفع نقداً عند الاستلام. إمكانية الاستبدال أو الإرجاع خلال 7 أيام.'
                    : 'Expédition sous 24h vers les 58 wilayas via Yalidine / ZR Express. Paiement à la livraison. Échange ou retour sous 7 jours.',
              },
              {
                key: 'sizing',
                title: t.sizingFit,
                body:
                  lang === 'ar'
                    ? 'قصة معاصرة مريحة. يرجى مراجعة دليل المقاسات لاختيار المقاس الأنسب.'
                    : 'Coupe contemporaine légèrement structurée. Prenez votre taille habituelle.',
              },
            ].map((item) => (
              <div key={item.key}>
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordion(openAccordion === item.key ? null : item.key)
                  }
                  className="w-full py-3.5 flex items-center justify-between text-xs tracking-[0.14em] uppercase font-medium"
                >
                  <span>{item.title}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      openAccordion === item.key ? 'rotate-180' : ''
                    }`}
                    strokeWidth={1.25}
                  />
                </button>
                {openAccordion === item.key && (
                  <p className="pb-4 text-xs text-neutral-600 leading-relaxed">
                    {item.body}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* You May Also Like Carousel */}
      {related.length > 0 && (
        <section className="mt-20 pt-12 border-t border-hairline">
          <h2 className="text-xs font-semibold tracking-[0.2em] uppercase mb-8">
            {t.youMayAlsoLike}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
    </div>
  );
}
