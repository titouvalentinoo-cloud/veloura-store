'use client';

import React from 'react';
import { X } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

const SIZE_ROWS = [
  { size: 'S', chest: '92 - 96', waist: '74 - 78', hips: '94 - 98', length: '68' },
  { size: 'M', chest: '97 - 101', waist: '79 - 83', hips: '99 - 103', length: '70' },
  { size: 'L', chest: '102 - 107', waist: '84 - 89', hips: '104 - 109', length: '72' },
  { size: 'XL', chest: '108 - 114', waist: '90 - 96', hips: '110 - 116', length: '74' },
];

export function SizeGuideModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t, lang } = useStore();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg bg-white border border-hairline p-6 sm:p-8">
        <div className="flex items-center justify-between pb-4 border-b border-hairline">
          <h3 className="text-xs font-semibold tracking-[0.18em] uppercase">
            {t.sizeGuideTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-noir hover:opacity-60"
          >
            <X className="w-4 h-4" strokeWidth={1.25} />
          </button>
        </div>

        <p className="text-xs text-neutral-500 mt-4 mb-4">
          {lang === 'ar'
            ? 'جميع القياسات بالسنتيمتر. إذا كنت بين مقاسين، نوصي باختيار المقاس الأكبر لقصة مريحة.'
            : 'Toutes les mesures sont en centimètres (cm). Si vous êtes entre deux tailles, prenez la taille au-dessus pour une coupe relaxed.'}
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-noir text-[10px] tracking-[0.14em] uppercase text-neutral-500">
                <th className="py-2.5 text-start font-medium">Size</th>
                <th className="py-2.5 text-start font-medium">{t.chest}</th>
                <th className="py-2.5 text-start font-medium">{t.waist}</th>
                <th className="py-2.5 text-start font-medium">{t.hips}</th>
                <th className="py-2.5 text-start font-medium">{t.length}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {SIZE_ROWS.map((row) => (
                <tr key={row.size}>
                  <td className="py-3 font-semibold">{row.size}</td>
                  <td className="py-3 text-neutral-600">{row.chest}</td>
                  <td className="py-3 text-neutral-600">{row.waist}</td>
                  <td className="py-3 text-neutral-600">{row.hips}</td>
                  <td className="py-3 text-neutral-600">{row.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
