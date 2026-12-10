import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  AdminKPIs,
  BlacklistEntry,
  CreateOrderInput,
  Order,
  OrderItem,
  Product,
  ProductVariant,
  StoreSettings,
} from '../types';
import {
  INITIAL_BLACKLIST,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  LocalDbSchema,
} from './seed-data';

function resolveDbFilePath(): string {
  if (process.env.NOIR_DB_PATH) {
    return process.env.NOIR_DB_PATH;
  }
  let dir = process.cwd();
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(dir, 'packages', 'shared'))) {
      return path.join(dir, '.noir-db', 'store.json');
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return path.join(process.cwd(), '.noir-db', 'store.json');
}

function readDb(): LocalDbSchema {
  const filePath = resolveDbFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(filePath)) {
    const initial: LocalDbSchema = {
      settings: INITIAL_SETTINGS,
      products: INITIAL_PRODUCTS,
      orders: INITIAL_ORDERS,
      blacklist: INITIAL_BLACKLIST,
    };
    fs.writeFileSync(filePath, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw) as LocalDbSchema;
}

function writeDb(data: LocalDbSchema): void {
  const filePath = resolveDbFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-().]/g, '').trim();
}

export const localDb = {
  async getSettings(): Promise<StoreSettings> {
    return readDb().settings;
  },

  async updateSettings(patch: Partial<StoreSettings>): Promise<StoreSettings> {
    const db = readDb();
    db.settings = {
      ...db.settings,
      ...patch,
      id: 1,
      updated_at: new Date().toISOString(),
    };
    writeDb(db);
    return db.settings;
  },

  async getProducts(includeInactive = false): Promise<Product[]> {
    const db = readDb();
    return includeInactive ? db.products : db.products.filter((p) => p.is_active);
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    const db = readDb();
    return db.products.find((p) => p.slug === slug) ?? null;
  },

  async createProduct(
    input: Omit<Product, 'id' | 'created_at' | 'updated_at' | 'variants'> & {
      variants: Omit<ProductVariant, 'id' | 'product_id'>[];
    }
  ): Promise<Product> {
    const db = readDb();
    const now = new Date().toISOString();
    const productId = `prod-${crypto.randomUUID().slice(0, 8)}`;
    const product: Product = {
      ...input,
      id: productId,
      created_at: now,
      updated_at: now,
      variants: input.variants.map((v) => ({
        ...v,
        id: `var-${crypto.randomUUID().slice(0, 8)}`,
        product_id: productId,
      })),
    };
    db.products.unshift(product);
    writeDb(db);
    return product;
  },

  async updateProduct(
    id: string,
    input: Partial<Omit<Product, 'id' | 'created_at' | 'variants'>> & {
      variants?: (Omit<ProductVariant, 'product_id'> & { id?: string })[];
    }
  ): Promise<Product | null> {
    const db = readDb();
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const existing = db.products[idx];
    const updatedVariants: ProductVariant[] = input.variants
      ? input.variants.map((v) => ({
          ...v,
          id: v.id || `var-${crypto.randomUUID().slice(0, 8)}`,
          product_id: id,
        }))
      : existing.variants;

    db.products[idx] = {
      ...existing,
      ...input,
      id,
      variants: updatedVariants,
      updated_at: new Date().toISOString(),
    };
    writeDb(db);
    return db.products[idx];
  },

  async deleteProduct(id: string): Promise<boolean> {
    const db = readDb();
    const len = db.products.length;
    db.products = db.products.filter((p) => p.id !== id);
    if (db.products.length === len) return false;
    writeDb(db);
    return true;
  },

  async restockVariant(variantId: string, addAmount: number): Promise<Product | null> {
    const db = readDb();
    for (const product of db.products) {
      const variant = product.variants.find((v) => v.id === variantId);
      if (variant) {
        variant.stock = Math.max(0, variant.stock + addAmount);
        product.updated_at = new Date().toISOString();
        writeDb(db);
        return product;
      }
    }
    return null;
  },

  async createOrder(input: CreateOrderInput): Promise<Order> {
    const db = readDb();
    const now = new Date().toISOString();
    const orderId = `ord-${crypto.randomUUID().slice(0, 8)}`;
    const orderNumber = `NS-${Math.floor(1000 + Math.random() * 9000)}`;

    let subtotal = 0;
    let cogsTotal = 0;
    const orderItems: OrderItem[] = [];

    for (const item of input.items) {
      const product = db.products.find((p) => p.id === item.product_id);
      if (!product) throw new Error('Product not found');
      const variant = product.variants.find((v) => v.id === item.variant_id);
      if (!variant) throw new Error('Variant not found');
      if (variant.stock < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name_fr} (${variant.size})`);
      }

      const unitPrice = product.sale_price_da ?? product.price_da;
      subtotal += unitPrice * item.quantity;
      cogsTotal += product.cogs_da * item.quantity;

      orderItems.push({
        id: `oi-${crypto.randomUUID().slice(0, 8)}`,
        order_id: orderId,
        product_id: product.id,
        variant_id: variant.id,
        product_name_fr: product.name_fr,
        product_name_ar: product.name_ar,
        color_name: variant.color_name_fr,
        color_hex: variant.color_hex,
        size: variant.size,
        quantity: item.quantity,
        unit_price_da: unitPrice,
        unit_cogs_da: product.cogs_da,
        image_url: product.images[0] || '',
      });
    }

    const shippingFee =
      input.delivery_mode === 'stop_desk'
        ? db.settings.stop_desk_fee_da
        : db.settings.home_delivery_fee_da;

    const order: Order = {
      id: orderId,
      order_number: orderNumber,
      first_name: input.first_name.trim(),
      last_name: input.last_name.trim(),
      phone: normalizePhone(input.phone),
      wilaya_code: input.wilaya_code,
      wilaya_name: input.wilaya_name,
      baladiya: input.baladiya.trim(),
      delivery_mode: input.delivery_mode,
      shipping_fee_da: shippingFee,
      subtotal_da: subtotal,
      total_da: subtotal + shippingFee,
      cogs_total_da: cogsTotal,
      return_penalty_da: 0,
      status: 'pending',
      buyer_confirmed_received: false,
      call_attempts: 0,
      last_called_at: null,
      notes: input.notes || '',
      created_at: now,
      updated_at: now,
      items: orderItems,
    };

    db.orders.unshift(order);
    writeDb(db);
    return order;
  },

  async getOrdersByPhone(phone: string): Promise<Order[]> {
    const db = readDb();
    const target = normalizePhone(phone);
    if (!target) return [];
    return db.orders.filter((o) => normalizePhone(o.phone) === target);
  },

  async markOrderReceivedByBuyer(orderId: string): Promise<Order | null> {
    const db = readDb();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) return null;
    order.buyer_confirmed_received = true;
    if (order.status === 'dispatched' || order.status === 'confirmed') {
      order.status = 'received';
    }
    order.updated_at = new Date().toISOString();
    writeDb(db);
    return order;
  },

  async getAllOrders(): Promise<Order[]> {
    const db = readDb();
    return [...db.orders].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  },

  async logCallAttempt(orderId: string): Promise<Order | null> {
    const db = readDb();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) return null;
    order.call_attempts += 1;
    order.last_called_at = new Date().toISOString();
    order.updated_at = order.last_called_at;
    writeDb(db);
    return order;
  },

  async confirmOrder(orderId: string): Promise<Order | null> {
    const db = readDb();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) return null;
    if (order.status !== 'pending') return order;

    // Deduct variant stock atomically
    for (const item of order.items) {
      if (!item.product_id || !item.variant_id) continue;
      const product = db.products.find((p) => p.id === item.product_id);
      const variant = product?.variants.find((v) => v.id === item.variant_id);
      if (variant) {
        variant.stock = Math.max(0, variant.stock - item.quantity);
      }
    }

    order.status = 'dispatched';
    order.updated_at = new Date().toISOString();
    writeDb(db);
    return order;
  },

  async markOrderAdminReceived(orderId: string): Promise<Order | null> {
    const db = readDb();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) return null;
    order.status = 'received';
    order.buyer_confirmed_received = true;
    order.updated_at = new Date().toISOString();
    writeDb(db);
    return order;
  },

  async rejectOrder(orderId: string, reason = 'Colis refusé / Retour client'): Promise<Order | null> {
    const db = readDb();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) return null;

    // Restore variant stock if order was already dispatched/confirmed
    if (order.status === 'dispatched' || order.status === 'confirmed') {
      for (const item of order.items) {
        if (!item.product_id || !item.variant_id) continue;
        const product = db.products.find((p) => p.id === item.product_id);
        const variant = product?.variants.find((v) => v.id === item.variant_id);
        if (variant) {
          variant.stock += item.quantity;
        }
      }
    }

    order.status = 'rejected';
    order.return_penalty_da = db.settings.return_penalty_da;
    order.updated_at = new Date().toISOString();

    // Flag phone on blacklist
    const phone = normalizePhone(order.phone);
    const existingBl = db.blacklist.find((b) => normalizePhone(b.phone) === phone);
    if (existingBl) {
      existingBl.rejected_count += 1;
      existingBl.last_reason = reason;
      existingBl.updated_at = new Date().toISOString();
    } else {
      db.blacklist.push({
        phone,
        rejected_count: 1,
        last_reason: reason,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }

    writeDb(db);
    return order;
  },

  async getBlacklist(): Promise<BlacklistEntry[]> {
    return readDb().blacklist;
  },

  async getAdminKPIs(): Promise<AdminKPIs> {
    const db = readDb();
    const receivedOrders = db.orders.filter((o) => o.status === 'received');
    const rejectedOrders = db.orders.filter((o) => o.status === 'rejected');
    const dispatchedOrders = db.orders.filter(
      (o) => o.status === 'dispatched' || o.status === 'confirmed'
    );
    const pendingOrders = db.orders.filter((o) => o.status === 'pending');

    const grossRevenueDa = receivedOrders.reduce((acc, o) => acc + o.subtotal_da, 0);
    const totalCogsDa = receivedOrders.reduce((acc, o) => acc + o.cogs_total_da, 0);
    const totalReturnPenaltiesDa = rejectedOrders.reduce(
      (acc, o) => acc + (o.return_penalty_da || db.settings.return_penalty_da),
      0
    );
    const netProfitDa = grossRevenueDa - totalCogsDa - totalReturnPenaltiesDa;

    const totalHandled = receivedOrders.length + rejectedOrders.length;
    const returnRatePercent =
      totalHandled > 0 ? Math.round((rejectedOrders.length / totalHandled) * 1000) / 10 : 0;

    const outOfStockProductsCount = db.products.filter((p) => {
      const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
      return totalStock === 0;
    }).length;

    return {
      grossRevenueDa,
      netProfitDa,
      totalCogsDa,
      totalReturnPenaltiesDa,
      returnRatePercent,
      pendingCallsCount: pendingOrders.length,
      dispatchedCount: dispatchedOrders.length,
      receivedCount: receivedOrders.length,
      rejectedCount: rejectedOrders.length,
      outOfStockProductsCount,
    };
  },
};
