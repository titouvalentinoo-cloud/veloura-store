import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  AdminKPIs,
  BlacklistEntry,
  CreateOrderInput,
  Order,
  Product,
  ProductVariant,
  StoreSettings,
} from '../types';
import { normalizePhone } from './local-adapter';

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function getSupabaseClient(): SupabaseClient {
  if (cachedClient) return cachedClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  cachedClient = createClient(url, key, {
    auth: { persistSession: false },
  });
  return cachedClient;
}

export const supabaseDb = {
  async getSettings(): Promise<StoreSettings> {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('store_settings')
      .select('*')
      .eq('id', 1)
      .single();
    if (error) throw error;
    return data as StoreSettings;
  },

  async updateSettings(patch: Partial<StoreSettings>): Promise<StoreSettings> {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('store_settings')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', 1)
      .select('*')
      .single();
    if (error) throw error;
    return data as StoreSettings;
  },

  async getProducts(includeInactive = false): Promise<Product[]> {
    const sb = getSupabaseClient();
    let query = sb
      .from('products')
      .select('*, variants:product_variants(*)')
      .order('created_at', { ascending: false });
    if (!includeInactive) {
      query = query.eq('is_active', true);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as Product[];
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('products')
      .select('*, variants:product_variants(*)')
      .eq('slug', slug)
      .maybeSingle();
    if (error) throw error;
    return (data as Product) ?? null;
  },

  async createProduct(
    input: Omit<Product, 'id' | 'created_at' | 'updated_at' | 'variants'> & {
      variants: Omit<ProductVariant, 'id' | 'product_id'>[];
    }
  ): Promise<Product> {
    const sb = getSupabaseClient();
    const { variants, ...productFields } = input;
    const { data: prod, error } = await sb
      .from('products')
      .insert(productFields)
      .select('*')
      .single();
    if (error) throw error;

    if (variants.length > 0) {
      const { error: varErr } = await sb.from('product_variants').insert(
        variants.map((v) => ({
          ...v,
          product_id: prod.id,
        }))
      );
      if (varErr) throw varErr;
    }

    const created = await this.getProductBySlug(prod.slug);
    return created!;
  },

  async updateProduct(
    id: string,
    input: Partial<Omit<Product, 'id' | 'created_at' | 'variants'>> & {
      variants?: (Omit<ProductVariant, 'product_id'> & { id?: string })[];
    }
  ): Promise<Product | null> {
    const sb = getSupabaseClient();
    const { variants, ...fields } = input;
    const { data: prod, error } = await sb
      .from('products')
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;

    if (variants) {
      await sb.from('product_variants').delete().eq('product_id', id);
      if (variants.length > 0) {
        const { error: varErr } = await sb.from('product_variants').insert(
          variants.map(({ id: _vid, ...v }) => ({
            ...v,
            product_id: id,
          }))
        );
        if (varErr) throw varErr;
      }
    }

    return this.getProductBySlug(prod.slug);
  },

  async deleteProduct(id: string): Promise<boolean> {
    const sb = getSupabaseClient();
    const { error } = await sb.from('products').delete().eq('id', id);
    if (error) throw error;
    return true;
  },

  async restockVariant(variantId: string, addAmount: number): Promise<Product | null> {
    const sb = getSupabaseClient();
    const { data: variant, error } = await sb
      .from('product_variants')
      .select('*')
      .eq('id', variantId)
      .single();
    if (error || !variant) return null;

    await sb
      .from('product_variants')
      .update({ stock: Math.max(0, variant.stock + addAmount) })
      .eq('id', variantId);

    const { data: prod } = await sb
      .from('products')
      .select('slug')
      .eq('id', variant.product_id)
      .single();
    return prod ? this.getProductBySlug(prod.slug) : null;
  },

  async createOrder(input: CreateOrderInput): Promise<Order> {
    const sb = getSupabaseClient();
    const settings = await this.getSettings();
    const products = await this.getProducts(true);

    let subtotal = 0;
    let cogsTotal = 0;
    const itemRows: Omit<Order['items'][number], 'id' | 'order_id'>[] = [];

    for (const item of input.items) {
      const product = products.find((p) => p.id === item.product_id);
      if (!product) throw new Error('Product not found');
      const variant = product.variants.find((v) => v.id === item.variant_id);
      if (!variant) throw new Error('Variant not found');
      if (variant.stock < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name_fr} (${variant.size})`);
      }

      const unitPrice = product.sale_price_da ?? product.price_da;
      subtotal += unitPrice * item.quantity;
      cogsTotal += product.cogs_da * item.quantity;

      itemRows.push({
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
        ? settings.stop_desk_fee_da
        : settings.home_delivery_fee_da;

    const orderNumber = `NS-${Math.floor(1000 + Math.random() * 9000)}`;
    const { data: order, error } = await sb
      .from('orders')
      .insert({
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
        notes: input.notes || '',
      })
      .select('*')
      .single();
    if (error) throw error;

    const { data: insertedItems, error: itemsErr } = await sb
      .from('order_items')
      .insert(itemRows.map((r) => ({ ...r, order_id: order.id })))
      .select('*');
    if (itemsErr) throw itemsErr;

    return { ...order, items: insertedItems ?? [] } as Order;
  },

  async getOrdersByPhone(phone: string): Promise<Order[]> {
    const sb = getSupabaseClient();
    const target = normalizePhone(phone);
    if (!target) return [];
    const { data, error } = await sb
      .from('orders')
      .select('*, items:order_items(*)')
      .eq('phone', target)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as Order[];
  },

  async markOrderReceivedByBuyer(orderId: string): Promise<Order | null> {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('orders')
      .update({
        buyer_confirmed_received: true,
        status: 'received',
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId)
      .select('*, items:order_items(*)')
      .single();
    if (error) throw error;
    return data as Order;
  },

  async getAllOrders(): Promise<Order[]> {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('orders')
      .select('*, items:order_items(*)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as Order[];
  },

  async logCallAttempt(orderId: string): Promise<Order | null> {
    const sb = getSupabaseClient();
    const { data: current } = await sb
      .from('orders')
      .select('call_attempts')
      .eq('id', orderId)
      .single();
    const { data, error } = await sb
      .from('orders')
      .update({
        call_attempts: (current?.call_attempts ?? 0) + 1,
        last_called_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId)
      .select('*, items:order_items(*)')
      .single();
    if (error) throw error;
    return data as Order;
  },

  async confirmOrder(orderId: string): Promise<Order | null> {
    const sb = getSupabaseClient();
    const { data: order } = await sb
      .from('orders')
      .select('*, items:order_items(*)')
      .eq('id', orderId)
      .single();
    if (!order || order.status !== 'pending') return order as Order | null;

    for (const item of order.items ?? []) {
      if (!item.variant_id) continue;
      const { data: v } = await sb
        .from('product_variants')
        .select('stock')
        .eq('id', item.variant_id)
        .single();
      if (v) {
        await sb
          .from('product_variants')
          .update({ stock: Math.max(0, v.stock - item.quantity) })
          .eq('id', item.variant_id);
      }
    }

    const { data: updated, error } = await sb
      .from('orders')
      .update({ status: 'dispatched', updated_at: new Date().toISOString() })
      .eq('id', orderId)
      .select('*, items:order_items(*)')
      .single();
    if (error) throw error;
    return updated as Order;
  },

  async markOrderAdminReceived(orderId: string): Promise<Order | null> {
    return this.markOrderReceivedByBuyer(orderId);
  },

  async rejectOrder(orderId: string, reason = 'Colis refusé / Retour client'): Promise<Order | null> {
    const sb = getSupabaseClient();
    const settings = await this.getSettings();
    const { data: order } = await sb
      .from('orders')
      .select('*, items:order_items(*)')
      .eq('id', orderId)
      .single();
    if (!order) return null;

    if (order.status === 'dispatched' || order.status === 'confirmed') {
      for (const item of order.items ?? []) {
        if (!item.variant_id) continue;
        const { data: v } = await sb
          .from('product_variants')
          .select('stock')
          .eq('id', item.variant_id)
          .single();
        if (v) {
          await sb
            .from('product_variants')
            .update({ stock: v.stock + item.quantity })
            .eq('id', item.variant_id);
        }
      }
    }

    const { data: updated, error } = await sb
      .from('orders')
      .update({
        status: 'rejected',
        return_penalty_da: settings.return_penalty_da,
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId)
      .select('*, items:order_items(*)')
      .single();
    if (error) throw error;

    const phone = normalizePhone(order.phone);
    const { data: bl } = await sb
      .from('blacklist')
      .select('*')
      .eq('phone', phone)
      .maybeSingle();

    if (bl) {
      await sb
        .from('blacklist')
        .update({
          rejected_count: bl.rejected_count + 1,
          last_reason: reason,
          updated_at: new Date().toISOString(),
        })
        .eq('phone', phone);
    } else {
      await sb.from('blacklist').insert({
        phone,
        rejected_count: 1,
        last_reason: reason,
      });
    }

    return updated as Order;
  },

  async getBlacklist(): Promise<BlacklistEntry[]> {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('blacklist').select('*');
    if (error) throw error;
    return (data ?? []) as BlacklistEntry[];
  },

  async getAdminKPIs(): Promise<AdminKPIs> {
    const [orders, products, settings] = await Promise.all([
      this.getAllOrders(),
      this.getProducts(true),
      this.getSettings(),
    ]);

    const receivedOrders = orders.filter((o) => o.status === 'received');
    const rejectedOrders = orders.filter((o) => o.status === 'rejected');
    const dispatchedOrders = orders.filter(
      (o) => o.status === 'dispatched' || o.status === 'confirmed'
    );
    const pendingOrders = orders.filter((o) => o.status === 'pending');

    const grossRevenueDa = receivedOrders.reduce((acc, o) => acc + o.subtotal_da, 0);
    const totalCogsDa = receivedOrders.reduce((acc, o) => acc + o.cogs_total_da, 0);
    const totalReturnPenaltiesDa = rejectedOrders.reduce(
      (acc, o) => acc + (o.return_penalty_da || settings.return_penalty_da),
      0
    );
    const netProfitDa = grossRevenueDa - totalCogsDa - totalReturnPenaltiesDa;
    const totalHandled = receivedOrders.length + rejectedOrders.length;
    const returnRatePercent =
      totalHandled > 0 ? Math.round((rejectedOrders.length / totalHandled) * 1000) / 10 : 0;

    const outOfStockProductsCount = products.filter((p) => {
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
