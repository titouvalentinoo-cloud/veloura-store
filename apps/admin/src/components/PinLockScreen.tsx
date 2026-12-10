'use client';

import React, { useState } from 'react';
import { Lock } from 'lucide-react';

export function PinLockScreen({ onUnlocked }: { onUnlocked: () => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submitPin = async (code: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: code }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Code PIN incorrect');
        setPin('');
        return;
      }
      onUnlocked();
    } finally {
      setLoading(false);
    }
  };

  const handleDigit = (d: string) => {
    if (pin.length >= 6 || loading) return;
    const next = pin + d;
    setPin(next);
    if (next.length === 6) {
      submitPin(next);
    }
  };

  return (
    <div className="min-h-screen bg-studio flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white border border-hairline p-8 space-y-6 text-center">
        <div className="space-y-2">
          <div className="w-10 h-10 mx-auto border border-hairline flex items-center justify-center">
            <Lock className="w-4 h-4 text-noir" strokeWidth={1.25} />
          </div>
          <h1 className="text-sm font-semibold tracking-[0.22em] uppercase">
            NOIR STUDIO — ADMIN
          </h1>
          <p className="text-xs text-neutral-500">
            Entrez votre code PIN propriétaire à 6 chiffres
          </p>
        </div>

        {/* 6 PIN dots */}
        <div className="flex items-center justify-center gap-3 py-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className={`w-3.5 h-3.5 rounded-full border transition-colors ${
                i < pin.length
                  ? 'bg-noir border-noir'
                  : 'bg-white border-neutral-300'
              }`}
            />
          ))}
        </div>

        {error && (
          <div className="text-xs text-crimson bg-red-50 border border-crimson py-2 px-3">
            {error}
          </div>
        )}

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map(
            (key) => (
              <button
                key={key}
                type="button"
                disabled={loading}
                onClick={() => {
                  if (key === 'C') setPin('');
                  else if (key === '⌫') setPin((p) => p.slice(0, -1));
                  else handleDigit(key);
                }}
                className="h-12 border border-hairline text-sm font-medium hover:bg-noir hover:text-white hover:border-noir transition-colors"
              >
                {key}
              </button>
            )
          )}
        </div>

        {/* Direct Keyboard Input Fallback */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (pin.length === 6) submitPin(pin);
          }}
          className="pt-2"
        >
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pin}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, '').slice(0, 6);
              setPin(val);
              if (val.length === 6) submitPin(val);
            }}
            placeholder="••••••"
            className="w-full h-10 text-center tracking-[0.4em] border border-hairline text-xs focus:outline-none focus:border-noir"
          />
          <p className="text-[10px] text-neutral-400 mt-2">
            PIN par défaut : 123456 (modifiable dans Paramètres)
          </p>
        </form>
      </div>
    </div>
  );
}
