'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  Lock,
  Package,
  PackageX,
  PhoneCall,
  Plus,
  RefreshCw,
  Settings as SettingsIcon,
  ShoppingBag,
  Trash2,
  Truck,
  XCircle,
} from 'lucide-react';
import {
  AdminKPIs,
  BlacklistEntry,
  formatPrice,
  Order,
  Product,
  StoreSettings,
} from '@noir/shared';
import { PinLockScreen } from '@/components/PinLockScreen';
import { ProductEditorModal } from '@/components/ProductEditorModal';

type Tab =
  | 'hub'
  | 'orders'
  | 'inventory'
  | 'products'
  | 'outofstock'
  | 'settings';

function normalizePhoneStr(p: string) {
  return p.replace(/[\s\-().]/g, '').trim();
}

export default function AdminPortalPage() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('hub');

  const [kpis, setKpis] = useState<AdminKPIs | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [blacklist, setBlacklist] = useState<BlacklistEntry[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [creatingProduct, setCreatingProduct] = useState(false);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<Partial<StoreSettings>>({});
  const [savingSettings, setSavingSettings] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/dashboard', { cache: 'no-store' });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      setKpis(data.kpis);
      setOrders(data.orders || []);
      setProducts(data.products || []);
      setBlacklist(data.blacklist || []);
      setSettings(data.settings);
      setSettingsForm(data.settings || {});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch('/api/auth', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        setAuthenticated(Boolean(d.authenticated));
        if (d.authenticated) fetchDashboard();
      });
  }, [fetchDashboard]);

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    setAuthenticated(false);
  };

  const handleOrderAction = async (
    orderId: string,
    action: 'call' | 'confirm' | 'received' | 'reject'
  ) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      await fetchDashboard();
      const labels = {
        call: 'Appel client enregistré',
        confirm: 'Commande confirmée → Stock déduit & déplacée vers Buy Inventory',
        received: 'Commande marquée comme Reçue',
        reject: 'Commande rejetée → Stock restauré, pénalité appliquée & client blacklisté',
      };
      showToast(labels[action]);
    }
  };

  const handleCopySlip = (order: Order) => {
    const itemsText = order.items
      .map(
        (i) =>
          `${i.product_name_fr} (${i.color_name} / ${i.size}) x${i.quantity}`
      )
      .join(', ');
    const slip =
      `BORDEREAU ${settings?.brand_name || 'NOIR STUDIO'} — ${order.order_number}\n` +
      `Client: ${order.first_name} ${order.last_name}\n` +
      `Tél: ${order.phone}\n` +
      `Destination: ${order.wilaya_code} ${order.wilaya_name} - ${order.baladiya}\n` +
      `Mode: ${order.delivery_mode === 'stop_desk' ? 'STOP DESK' : 'DOMICILE'}\n` +
      `Articles: ${itemsText}\n` +
      `Total COD: ${order.total_da} DA`;
    navigator.clipboard.writeText(slip);
    showToast(`Bordereau ${order.order_number} copié !`);
  };

  const handleExportYalidineCSV = (targetOrders: Order[]) => {
    const headers = [
      'order_id',
      'firstname',
      'familyname',
      'contact_phone',
      'address',
      'to_commune_name',
      'to_wilaya_name',
      'product_list',
      'price',
      'is_stopdesk',
      'freeshipping',
    ];
    const rows = targetOrders.map((o) => [
      o.order_number,
      o.first_name,
      o.last_name,
      o.phone,
      `${o.baladiya}, ${o.wilaya_name}`,
      o.baladiya,
      o.wilaya_name,
      o.items
        .map((i) => `${i.product_name_fr} (${i.size}/${i.color_name}) x${i.quantity}`)
        .join(' | '),
      o.total_da,
      o.delivery_mode === 'stop_desk' ? '1' : '0',
      '0',
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yalidine-zr-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV Yalidine / ZR Express exporté');
  };

  const handleRestock = async (variantId: string, addAmount: number) => {
    const res = await fetch(`/api/products/${variantId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ variantId, addAmount }),
    });
    if (res.ok) {
      await fetchDashboard();
      showToast(`+${addAmount} pièces ajoutées au stock`);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Supprimer définitivement ce produit ?')) return;
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await fetchDashboard();
      showToast('Produit supprimé');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settingsForm),
      });
      if (res.ok) {
        await fetchDashboard();
        showToast('Paramètres mis à jour');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  if (authenticated === null) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xs tracking-[0.2em] uppercase text-neutral-400">
        NOIR STUDIO ADMIN...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <PinLockScreen
        onUnlocked={() => {
          setAuthenticated(true);
          fetchDashboard();
        }}
      />
    );
  }

  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const buyInventoryOrders = orders.filter((o) => o.status !== 'pending');
  const blacklistMap = new Map(
    blacklist.map((b) => [normalizePhoneStr(b.phone), b])
  );

  const outOfStockProducts = products.filter((p) =>
    p.variants.some((v) => v.stock === 0)
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-noir">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 end-6 z-50 bg-noir text-white text-xs px-5 py-3 border border-noir shadow-lg">
          {toast}
        </div>
      )}

      {/* Top Admin Header */}
      <header className="bg-white border-b border-hairline sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold tracking-[0.22em] uppercase">
              {settings?.brand_name || 'NOIR STUDIO'}
            </span>
            <span className="text-[10px] tracking-[0.16em] uppercase px-2 py-0.5 bg-noir text-white">
              ADMIN PORTAL
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={fetchDashboard}
              className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] border border-hairline px-3 py-1.5 hover:border-noir"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                strokeWidth={1.25}
              />
              <span className="hidden sm:inline">Actualiser</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] border border-hairline px-3 py-1.5 hover:border-crimson hover:text-crimson"
            >
              <Lock className="w-3.5 h-3.5" strokeWidth={1.25} />
              <span className="hidden sm:inline">Verrouiller</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 flex gap-1 overflow-x-auto border-t border-hairline">
          {[
            { id: 'hub', label: 'Admin Hub & KPIs', icon: BarChart3 },
            {
              id: 'orders',
              label: `Commande Liste (${pendingOrders.length})`,
              icon: PhoneCall,
            },
            {
              id: 'inventory',
              label: `Buy Inventory (${buyInventoryOrders.length})`,
              icon: Truck,
            },
            {
              id: 'products',
              label: `Produits (${products.length})`,
              icon: ShoppingBag,
            },
            {
              id: 'outofstock',
              label: `Rupture Stock (${kpis?.outOfStockProductsCount ?? 0})`,
              icon: PackageX,
            },
            { id: 'settings', label: 'Paramètres', icon: SettingsIcon },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as Tab)}
                className={`flex items-center gap-2 px-4 py-3 text-[11px] tracking-[0.12em] uppercase whitespace-nowrap border-b-2 transition-colors ${
                  active
                    ? 'border-noir text-noir font-semibold'
                    : 'border-transparent text-neutral-500 hover:text-noir'
                }`}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={1.25} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8">
        {/* 1. ADMIN HUB & FINANCIAL CALCULATOR */}
        {activeTab === 'hub' && kpis && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-white border border-hairline p-6 space-y-2">
                <span className="text-[10px] tracking-[0.18em] uppercase text-neutral-500">
                  Chiffre d&apos;Affaires Brut (Reçues)
                </span>
                <div className="text-2xl font-semibold">
                  {formatPrice(kpis.grossRevenueDa, 'fr')}
                </div>
                <p className="text-[11px] text-neutral-400">
                  {kpis.receivedCount} commandes livrées et encaissées
                </p>
              </div>

              <div className="bg-white border border-noir p-6 space-y-2">
                <span className="text-[10px] tracking-[0.18em] uppercase text-neutral-500">
                  Bénéfice Net Réel (Net Profit)
                </span>
                <div
                  className={`text-2xl font-semibold ${
                    kpis.netProfitDa >= 0 ? 'text-emerald-700' : 'text-crimson'
                  }`}
                >
                  {formatPrice(kpis.netProfitDa, 'fr')}
                </div>
                <p className="text-[11px] text-neutral-500">
                  COGS: -{formatPrice(kpis.totalCogsDa, 'fr')} • Pénalités retour: -
                  {formatPrice(kpis.totalReturnPenaltiesDa, 'fr')}
                </p>
              </div>

              <div className="bg-white border border-hairline p-6 space-y-2">
                <span className="text-[10px] tracking-[0.18em] uppercase text-neutral-500">
                  Taux de Retour (Return Rate)
                </span>
                <div className="text-2xl font-semibold">
                  {kpis.returnRatePercent}%
                </div>
                <p className="text-[11px] text-neutral-400">
                  {kpis.rejectedCount} refusées sur{' '}
                  {kpis.receivedCount + kpis.rejectedCount} traitées
                </p>
              </div>

              <div className="bg-white border border-hairline p-6 space-y-2">
                <span className="text-[10px] tracking-[0.18em] uppercase text-neutral-500">
                  Appels en Attente (Commande Liste)
                </span>
                <div className="text-2xl font-semibold">
                  {kpis.pendingCallsCount}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="text-[11px] underline text-noir"
                >
                  Ouvrir la file d&apos;appels →
                </button>
              </div>

              <div className="bg-white border border-hairline p-6 space-y-2">
                <span className="text-[10px] tracking-[0.18em] uppercase text-neutral-500">
                  Colis Expédiés (En Livraison)
                </span>
                <div className="text-2xl font-semibold">
                  {kpis.dispatchedCount}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('inventory')}
                  className="text-[11px] underline text-noir"
                >
                  Suivre les livraisons →
                </button>
              </div>

              <div className="bg-white border border-hairline p-6 space-y-2">
                <span className="text-[10px] tracking-[0.18em] uppercase text-neutral-500">
                  Produits en Rupture Totale
                </span>
                <div className="text-2xl font-semibold text-crimson">
                  {kpis.outOfStockProductsCount}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('outofstock')}
                  className="text-[11px] underline text-noir"
                >
                  Réapprovisionner →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. COMMANDE LISTE (INCOMING ORDERS QUEUE) */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold tracking-[0.16em] uppercase">
                  Commande Liste — File de Confirmation
                </h2>
                <p className="text-xs text-neutral-500">
                  Appelez le client puis confirmez pour déduire le stock et expédier.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleExportYalidineCSV(pendingOrders)}
                disabled={pendingOrders.length === 0}
                className="flex items-center gap-2 bg-noir text-white text-[11px] tracking-[0.14em] uppercase px-4 py-2.5 disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.25} />
                <span>Export CSV (Yalidine / ZR Express)</span>
              </button>
            </div>

            {pendingOrders.length === 0 ? (
              <div className="bg-white border border-hairline p-12 text-center text-xs text-neutral-500">
                Aucune commande en attente de confirmation.
              </div>
            ) : (
              <div className="space-y-3">
                {pendingOrders.map((order) => {
                  const bl = blacklistMap.get(normalizePhoneStr(order.phone));
                  return (
                    <div
                      key={order.id}
                      className={`bg-white border p-5 space-y-4 ${
                        bl ? 'border-crimson bg-red-50/20' : 'border-hairline'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-mono font-semibold">
                              {order.order_number}
                            </span>
                            <span className="text-sm font-medium">
                              {order.first_name} {order.last_name}
                            </span>
                            <span className="text-xs font-mono bg-studio px-2 py-0.5 border border-hairline">
                              {order.phone}
                            </span>
                            {bl && (
                              <span className="inline-flex items-center gap-1 bg-crimson text-white text-[10px] tracking-[0.12em] uppercase px-2.5 py-0.5 font-medium">
                                <AlertTriangle className="w-3 h-3" />
                                BLACKLISTÉ ({bl.rejected_count} retour{bl.rejected_count > 1 ? 's' : ''})
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-neutral-600">
                            {order.wilaya_code} {order.wilaya_name} — {order.baladiya} •{' '}
                            <strong className="uppercase">
                              {order.delivery_mode === 'stop_desk'
                                ? 'Stop Desk'
                                : 'Livraison Domicile'}
                            </strong>{' '}
                            • Appels effectués : {order.call_attempts}
                          </p>
                        </div>

                        <div className="text-end">
                          <div className="text-sm font-semibold">
                            {formatPrice(order.total_da, 'fr')}
                          </div>
                          <div className="text-[11px] text-neutral-400">
                            dont livraison {formatPrice(order.shipping_fee_da, 'fr')}
                          </div>
                        </div>
                      </div>

                      {/* Order Items */}
                      <div className="border-t border-b border-hairline py-2.5 space-y-1">
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between text-xs"
                          >
                            <span>
                              {item.product_name_fr} — {item.color_name} /{' '}
                              <strong>{item.size}</strong> × {item.quantity}
                            </span>
                            <span className="text-neutral-600">
                              {formatPrice(item.unit_price_da * item.quantity, 'fr')}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`tel:${order.phone}`}
                          onClick={() => handleOrderAction(order.id, 'call')}
                          className="inline-flex items-center gap-1.5 border border-noir px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] hover:bg-studio"
                        >
                          <PhoneCall className="w-3.5 h-3.5" strokeWidth={1.25} />
                          <span>Call Buyer ({order.call_attempts})</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => handleOrderAction(order.id, 'confirm')}
                          className="inline-flex items-center gap-1.5 bg-noir text-white px-4 py-2 text-[11px] uppercase tracking-[0.12em] hover:bg-neutral-800"
                        >
                          <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Confirm Buyer Order</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopySlip(order)}
                          className="inline-flex items-center gap-1.5 border border-hairline px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] hover:border-noir"
                        >
                          <ClipboardCopy className="w-3.5 h-3.5" strokeWidth={1.25} />
                          <span>Copy Shipping Slip</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOrderAction(order.id, 'reject')}
                          className="inline-flex items-center gap-1.5 border border-hairline text-crimson px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] hover:border-crimson ms-auto"
                        >
                          <XCircle className="w-3.5 h-3.5" strokeWidth={1.25} />
                          <span>Rejeter / Fake</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 3. BUY INVENTORY (DELIVERY TRACKING) */}
        {activeTab === 'inventory' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold tracking-[0.16em] uppercase">
                  Buy Inventory — Suivi des Livraisons
                </h2>
                <p className="text-xs text-neutral-500">
                  Synchronisé en temps réel avec le bouton &quot;J&apos;ai reçu ma commande&quot; du client.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleExportYalidineCSV(
                    buyInventoryOrders.filter((o) => o.status === 'dispatched')
                  )
                }
                className="flex items-center gap-2 border border-noir text-[11px] tracking-[0.14em] uppercase px-4 py-2"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.25} />
                <span>Export Expédiées CSV</span>
              </button>
            </div>

            <div className="bg-white border border-hairline overflow-x-auto">
              <table className="w-full text-xs text-start border-collapse">
                <thead>
                  <tr className="border-b border-hairline text-[10px] tracking-[0.14em] uppercase text-neutral-500 bg-[#FAFAFA]">
                    <th className="p-3.5 text-start">Commande</th>
                    <th className="p-3.5 text-start">Client & Wilaya</th>
                    <th className="p-3.5 text-start">Total COD</th>
                    <th className="p-3.5 text-start">Statut</th>
                    <th className="p-3.5 text-start">Confirmé par Acheteur</th>
                    <th className="p-3.5 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {buyInventoryOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="p-3.5 font-mono font-semibold">
                        {order.order_number}
                      </td>
                      <td className="p-3.5">
                        <div className="font-medium">
                          {order.first_name} {order.last_name} ({order.phone})
                        </div>
                        <div className="text-[11px] text-neutral-500">
                          {order.wilaya_code} {order.wilaya_name} •{' '}
                          {order.delivery_mode === 'stop_desk'
                            ? 'Stop Desk'
                            : 'Domicile'}
                        </div>
                      </td>
                      <td className="p-3.5 font-medium">
                        {formatPrice(order.total_da, 'fr')}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`text-[10px] uppercase tracking-[0.12em] px-2 py-0.5 border ${
                            order.status === 'received'
                              ? 'border-emerald-700 text-emerald-700 bg-emerald-50'
                              : order.status === 'rejected'
                              ? 'border-crimson text-crimson bg-red-50'
                              : 'border-noir text-noir'
                          }`}
                        >
                          {order.status}
                        </span>
                      </td>
                      <td className="p-3.5">
                        {order.buyer_confirmed_received ? (
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                            <CheckCircle2 className="w-4 h-4" />
                            Received by the Buyer
                          </span>
                        ) : (
                          <span className="text-neutral-400">En attente</span>
                        )}
                      </td>
                      <td className="p-3.5 text-end space-x-2 whitespace-nowrap">
                        {order.status === 'dispatched' && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleOrderAction(order.id, 'received')
                              }
                              className="px-3 py-1.5 bg-noir text-white text-[10px] uppercase tracking-[0.12em]"
                            >
                              Received
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleOrderAction(order.id, 'reject')
                              }
                              className="px-3 py-1.5 border border-crimson text-crimson text-[10px] uppercase tracking-[0.12em]"
                            >
                              Rejected
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. PRODUCT INVENTORY & PHOTO MANAGEMENT */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold tracking-[0.16em] uppercase">
                Catalogue & Gestion des Photos
              </h2>
              <button
                type="button"
                onClick={() => setCreatingProduct(true)}
                className="flex items-center gap-1.5 bg-noir text-white text-[11px] tracking-[0.14em] uppercase px-4 py-2.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nouveau Produit</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((p) => {
                const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
                return (
                  <div
                    key={p.id}
                    className="bg-white border border-hairline flex gap-4 p-4"
                  >
                    <div className="w-20 h-28 bg-studio shrink-0 overflow-hidden">
                      <img
                        src={p.images[0] || '/images/blazer-black.svg'}
                        alt={p.name_fr}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="text-xs font-medium truncate">
                          {p.name_fr}
                        </div>
                        <div className="text-[11px] text-neutral-500 mt-0.5">
                          Vente: {formatPrice(p.sale_price_da ?? p.price_da, 'fr')} •
                          COGS: {formatPrice(p.cogs_da, 'fr')}
                        </div>
                        <div className="text-[11px] mt-1">
                          Stock total:{' '}
                          <strong
                            className={
                              totalStock === 0 ? 'text-crimson' : 'text-noir'
                            }
                          >
                            {totalStock} pcs
                          </strong>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setEditingProduct(p)}
                          className="px-3 py-1 border border-noir text-[10px] uppercase tracking-[0.12em] hover:bg-noir hover:text-white"
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          className="p-1.5 text-neutral-400 hover:text-crimson"
                          aria-label="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 5. OUT OF STOCK PRODUCTS */}
        {activeTab === 'outofstock' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-sm font-semibold tracking-[0.16em] uppercase">
                Produits & Tailles en Rupture (0 Stock)
              </h2>
              <p className="text-xs text-neutral-500">
                Réapprovisionnez rapidement par taille (+5 pièces).
              </p>
            </div>

            {outOfStockProducts.length === 0 ? (
              <div className="bg-white border border-hairline p-12 text-center text-xs text-neutral-500">
                Toutes les variantes sont en stock.
              </div>
            ) : (
              <div className="space-y-3">
                {outOfStockProducts.map((p) => {
                  const zeroVariants = p.variants.filter((v) => v.stock === 0);
                  return (
                    <div
                      key={p.id}
                      className="bg-white border border-hairline p-5 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <img
                          src={p.images[0] || '/images/blazer-black.svg'}
                          alt={p.name_fr}
                          className="w-12 h-16 object-cover bg-studio"
                        />
                        <div>
                          <div className="text-xs font-semibold">{p.name_fr}</div>
                          <div className="text-[11px] text-crimson">
                            {zeroVariants.length} variante(s) à 0 stock
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {zeroVariants.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => handleRestock(v.id, 5)}
                            className="flex items-center gap-1.5 border border-noir px-3 py-1.5 text-[11px] hover:bg-noir hover:text-white transition-colors"
                          >
                            <Package className="w-3 h-3" />
                            <span>
                              {v.color_name_fr} ({v.size}) : + Add 5 Pieces
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 6. SETTINGS */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl bg-white border border-hairline p-6 sm:p-8 space-y-5"
          >
            <h2 className="text-sm font-semibold tracking-[0.16em] uppercase border-b border-hairline pb-3">
              Paramètres de la Boutique & Tarifs
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                  Nom de la Marque
                </label>
                <input
                  value={settingsForm.brand_name || ''}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, brand_name: e.target.value }))
                  }
                  className="w-full h-10 px-3 border border-hairline text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                  Code PIN Propriétaire (6 chiffres)
                </label>
                <input
                  maxLength={6}
                  pattern="\d{6}"
                  value={settingsForm.owner_pin || ''}
                  onChange={(e) =>
                    setSettingsForm((s) => ({
                      ...s,
                      owner_pin: e.target.value.replace(/\D/g, '').slice(0, 6),
                    }))
                  }
                  className="w-full h-10 px-3 border border-hairline text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                  Numéro WhatsApp Commandes
                </label>
                <input
                  value={settingsForm.whatsapp_number || ''}
                  onChange={(e) =>
                    setSettingsForm((s) => ({
                      ...s,
                      whatsapp_number: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 border border-hairline text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                  Téléphone Support Client
                </label>
                <input
                  value={settingsForm.support_phone || ''}
                  onChange={(e) =>
                    setSettingsForm((s) => ({
                      ...s,
                      support_phone: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 border border-hairline text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                  Tarif Base Stop Desk (DA)
                </label>
                <input
                  type="number"
                  value={settingsForm.stop_desk_fee_da ?? 400}
                  onChange={(e) =>
                    setSettingsForm((s) => ({
                      ...s,
                      stop_desk_fee_da: Number(e.target.value),
                    }))
                  }
                  className="w-full h-10 px-3 border border-hairline text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                  Tarif Base Domicile (DA)
                </label>
                <input
                  type="number"
                  value={settingsForm.home_delivery_fee_da ?? 600}
                  onChange={(e) =>
                    setSettingsForm((s) => ({
                      ...s,
                      home_delivery_fee_da: Number(e.target.value),
                    }))
                  }
                  className="w-full h-10 px-3 border border-hairline text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] tracking-[0.14em] uppercase text-neutral-500 mb-1">
                  Pénalité Retour / Refus (DA)
                </label>
                <input
                  type="number"
                  value={settingsForm.return_penalty_da ?? 500}
                  onChange={(e) =>
                    setSettingsForm((s) => ({
                      ...s,
                      return_penalty_da: Number(e.target.value),
                    }))
                  }
                  className="w-full h-10 px-3 border border-hairline text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="h-11 px-8 bg-noir text-white text-xs tracking-[0.16em] uppercase font-medium hover:bg-neutral-800 disabled:opacity-50"
            >
              {savingSettings ? 'Enregistrement...' : 'Sauvegarder les Paramètres'}
            </button>
          </form>
        )}
      </main>

      {(creatingProduct || editingProduct) && (
        <ProductEditorModal
          product={editingProduct}
          onClose={() => {
            setCreatingProduct(false);
            setEditingProduct(null);
          }}
          onSaved={() => {
            fetchDashboard();
            showToast('Catalogue mis à jour');
          }}
        />
      )}
    </div>
  );
}
