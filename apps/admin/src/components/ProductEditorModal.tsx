'use client';

import React, { useState } from 'react';
import { Plus, Trash2, Upload, X } from 'lucide-react';
import {
  Category,
  Gender,
  Product,
  ProductTag,
  Size,
} from '@noir/shared';

interface ColorGroup {
  color_name_fr: string;
  color_name_ar: string;
  color_hex: string;
  stock: Record<Size, number>;
}

const ALL_TAGS: ProductTag[] = [
  'NEW',
  'BESTSELLER',
  'BACK IN STOCK',
  'ARCHIVE SALE',
];
const SIZES: Size[] = ['S', 'M', 'L', 'XL'];

function groupVariantsByColor(product?: Product | null): ColorGroup[] {
  if (!product || product.variants.length === 0) {
    return [
      {
        color_name_fr: 'Noir Absolu',
        color_name_ar: 'أسود داكن',
        color_hex: '#111111',
        stock: { S: 5, M: 5, L: 5, XL: 5 },
      },
    ];
  }
  const map = new Map<string, ColorGroup>();
  for (const v of product.variants) {
    if (!map.has(v.color_hex)) {
      map.set(v.color_hex, {
        color_name_fr: v.color_name_fr,
        color_name_ar: v.color_name_ar,
        color_hex: v.color_hex,
        stock: { S: 0, M: 0, L: 0, XL: 0 },
      });
    }
    const grp = map.get(v.color_hex)!;
    grp.stock[v.size] = v.stock;
  }
  return Array.from(map.values());
}

export function ProductEditorModal({
  product,
  onClose,
  onSaved,
}: {
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = Boolean(product);
  const [nameFr, setNameFr] = useState(product?.name_fr || '');
  const [nameAr, setNameAr] = useState(product?.name_ar || '');
  const [slug, setSlug] = useState(product?.slug || '');
  const [descFr, setDescFr] = useState(product?.description_fr || '');
  const [descAr, setDescAr] = useState(product?.description_ar || '');
  const [fabricFr, setFabricFr] = useState(
    product?.fabric_care_fr || '100% Coton. Lavage 30°C.'
  );
  const [fabricAr, setFabricAr] = useState(
    product?.fabric_care_ar || '100% قطن. غسيل 30 درجة.'
  );
  const [gender, setGender] = useState<Gender>(product?.gender || 'women');
  const [category, setCategory] = useState<Category>(
    product?.category || 'tops'
  );
  const [priceDa, setPriceDa] = useState(product?.price_da ?? 7500);
  const [salePriceDa, setSalePriceDa] = useState<string>(
    product?.sale_price_da ? String(product.sale_price_da) : ''
  );
  const [cogsDa, setCogsDa] = useState(product?.cogs_da ?? 3200);
  const [tags, setTags] = useState<ProductTag[]>(product?.tags || ['NEW']);
  const [images, setImages] = useState<string[]>(
    product?.images || ['/images/blazer-black.svg']
  );
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [colorGroups, setColorGroups] = useState<ColorGroup[]>(
    groupVariantsByColor(product)
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setImages((prev) => [...prev, data.url]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const toggleTag = (tag: ProductTag) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    const computedSlug =
      slug.trim() ||
      nameFr
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    const variants = colorGroups.flatMap((grp) =>
      SIZES.map((sz) => ({
        color_name_fr: grp.color_name_fr,
        color_name_ar: grp.color_name_ar,
        color_hex: grp.color_hex,
        size: sz,
        stock: Number(grp.stock[sz]) || 0,
      }))
    );

    const payload = {
      slug: computedSlug,
      name_fr: nameFr,
      name_ar: nameAr || nameFr,
      description_fr: descFr,
      description_ar: descAr || descFr,
      fabric_care_fr: fabricFr,
      fabric_care_ar: fabricAr,
      gender,
      category,
      price_da: Number(priceDa),
      sale_price_da: salePriceDa.trim() ? Number(salePriceDa) : null,
      cogs_da: Number(cogsDa),
      tags,
      images,
      is_active: true,
      variants,
    };

    try {
      const res = await fetch(
        isEdit ? `/api/products/${product!.id}` : '/api/products',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed');
      onSaved();
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} />
      <div className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white border border-hairline p-6 sm:p-8">
        <div className="flex items-center justify-between pb-4 border-b border-hairline">
          <h2 className="text-xs font-semibold tracking-[0.18em] uppercase">
            {isEdit ? 'MODIFIER LE PRODUIT' : 'NOUVEAU PRODUIT'}
          </h2>
          <button type="button" onClick={onClose} className="p-1 hover:opacity-60">
            <X className="w-4 h-4" strokeWidth={1.25} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-crimson text-crimson text-xs">
              {error}
            </div>
          )}

          {/* Basic Names */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                Nom (FR) *
              </label>
              <input
                required
                value={nameFr}
                onChange={(e) => setNameFr(e.target.value)}
                className="w-full h-10 px-3 border border-hairline text-xs focus:outline-none focus:border-noir"
              />
            </div>
            <div>
              <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                Nom (AR)
              </label>
              <input
                dir="rtl"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                className="w-full h-10 px-3 border border-hairline text-xs focus:outline-none focus:border-noir"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                Slug URL
              </label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated"
                className="w-full h-10 px-3 border border-hairline text-xs focus:outline-none focus:border-noir"
              />
            </div>
            <div>
              <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                Genre
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="w-full h-10 px-2.5 border border-hairline text-xs bg-white"
              >
                <option value="women">Femme</option>
                <option value="men">Homme</option>
                <option value="unisex">Unisexe</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                Catégorie
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="w-full h-10 px-2.5 border border-hairline text-xs bg-white"
              >
                <option value="outerwear">Manteaux & Vestes</option>
                <option value="tops">Chemises & Hauts</option>
                <option value="trousers">Pantalons</option>
                <option value="dresses">Robes</option>
                <option value="knitwear">Mailles</option>
                <option value="accessories">Accessoires</option>
              </select>
            </div>
          </div>

          {/* Pricing & COGS */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                Prix de vente (DA) *
              </label>
              <input
                required
                type="number"
                min={0}
                value={priceDa}
                onChange={(e) => setPriceDa(Number(e.target.value))}
                className="w-full h-10 px-3 border border-hairline text-xs focus:outline-none focus:border-noir"
              />
            </div>
            <div>
              <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                Prix Promo (DA)
              </label>
              <input
                type="number"
                min={0}
                placeholder="Optionnel"
                value={salePriceDa}
                onChange={(e) => setSalePriceDa(e.target.value)}
                className="w-full h-10 px-3 border border-hairline text-xs focus:outline-none focus:border-noir"
              />
            </div>
            <div>
              <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                Coût COGS (DA) *
              </label>
              <input
                required
                type="number"
                min={0}
                value={cogsDa}
                onChange={(e) => setCogsDa(Number(e.target.value))}
                className="w-full h-10 px-3 border border-hairline text-xs focus:outline-none focus:border-noir"
              />
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-2">
              Tags Éditoriaux
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`px-3 py-1.5 text-[10px] tracking-[0.14em] uppercase border ${
                    tags.includes(tag)
                      ? 'border-noir bg-noir text-white'
                      : 'border-hairline text-noir'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Descriptions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                Description (FR)
              </label>
              <textarea
                rows={2}
                value={descFr}
                onChange={(e) => setDescFr(e.target.value)}
                className="w-full p-3 border border-hairline text-xs focus:outline-none focus:border-noir"
              />
            </div>
            <div>
              <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                Description (AR)
              </label>
              <textarea
                dir="rtl"
                rows={2}
                value={descAr}
                onChange={(e) => setDescAr(e.target.value)}
                className="w-full p-3 border border-hairline text-xs focus:outline-none focus:border-noir"
              />
            </div>
          </div>

          {/* Photo Management */}
          <div className="space-y-3 border-t border-hairline pt-4">
            <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500">
              Photos Studio (Upload Cloud / URL)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              {images.map((img, i) => (
                <div
                  key={`${img}-${i}`}
                  className="relative w-16 h-20 bg-studio border border-hairline overflow-hidden"
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() =>
                      setImages((prev) => prev.filter((_, idx) => idx !== i))
                    }
                    className="absolute top-0.5 end-0.5 bg-white/90 p-0.5 text-noir hover:text-crimson"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              <label className="w-16 h-20 border border-dashed border-neutral-400 flex flex-col items-center justify-center cursor-pointer hover:border-noir text-[10px] text-neutral-500">
                <Upload className="w-4 h-4 mb-1" strokeWidth={1.25} />
                <span>{uploading ? '...' : 'Upload'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </label>
            </div>
            <div className="flex gap-2">
              <input
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Ou coller une URL d'image (/images/poplin-ivory.jpg)"
                className="flex-1 h-9 px-3 border border-hairline text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (imageUrlInput.trim()) {
                    setImages((p) => [...p, imageUrlInput.trim()]);
                    setImageUrlInput('');
                  }
                }}
                className="px-4 h-9 border border-noir text-[11px] uppercase tracking-[0.12em]"
              >
                Ajouter
              </button>
            </div>
          </div>

          {/* Variants & S/M/L/XL Stock */}
          <div className="space-y-3 border-t border-hairline pt-4">
            <div className="flex items-center justify-between">
              <label className="text-[10px] tracking-[0.14em] uppercase text-neutral-500">
                Couleurs & Stock par Taille (S / M / L / XL)
              </label>
              <button
                type="button"
                onClick={() =>
                  setColorGroups((prev) => [
                    ...prev,
                    {
                      color_name_fr: 'Nouvelle Couleur',
                      color_name_ar: 'لون جديد',
                      color_hex: '#555555',
                      stock: { S: 0, M: 0, L: 0, XL: 0 },
                    },
                  ])
                }
                className="flex items-center gap-1 text-[11px] underline"
              >
                <Plus className="w-3.5 h-3.5" /> Ajouter couleur
              </button>
            </div>

            {colorGroups.map((grp, idx) => (
              <div
                key={idx}
                className="border border-hairline p-3 space-y-3 bg-[#FAFAFA]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="color"
                    value={grp.color_hex}
                    onChange={(e) => {
                      const next = [...colorGroups];
                      next[idx].color_hex = e.target.value;
                      setColorGroups(next);
                    }}
                    className="w-8 h-8 border border-hairline p-0.5 bg-white"
                  />
                  <input
                    value={grp.color_name_fr}
                    onChange={(e) => {
                      const next = [...colorGroups];
                      next[idx].color_name_fr = e.target.value;
                      setColorGroups(next);
                    }}
                    placeholder="Couleur (FR)"
                    className="flex-1 h-8 px-2.5 border border-hairline bg-white text-xs"
                  />
                  <input
                    dir="rtl"
                    value={grp.color_name_ar}
                    onChange={(e) => {
                      const next = [...colorGroups];
                      next[idx].color_name_ar = e.target.value;
                      setColorGroups(next);
                    }}
                    placeholder="اللون (AR)"
                    className="flex-1 h-8 px-2.5 border border-hairline bg-white text-xs"
                  />
                  {colorGroups.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setColorGroups((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1.5 text-neutral-400 hover:text-crimson"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {SIZES.map((sz) => (
                    <div key={sz}>
                      <label className="block text-[10px] text-neutral-500 mb-0.5">
                        Taille {sz}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={grp.stock[sz]}
                        onChange={(e) => {
                          const next = [...colorGroups];
                          next[idx].stock[sz] = Math.max(
                            0,
                            Number(e.target.value)
                          );
                          setColorGroups(next);
                        }}
                        className="w-full h-8 px-2 border border-hairline bg-white text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-hairline">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-6 border border-hairline text-xs uppercase tracking-[0.14em]"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-11 px-8 bg-noir text-white text-xs uppercase tracking-[0.16em] font-medium hover:bg-neutral-800 disabled:opacity-50"
            >
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
