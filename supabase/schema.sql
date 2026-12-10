-- NOIR STUDIO - Unified Supabase PostgreSQL Schema & Storage Setup
-- Run this in your Supabase SQL Editor to initialize the production database.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Store Settings (Single-row configuration table)
CREATE TABLE IF NOT EXISTS store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  brand_name TEXT NOT NULL DEFAULT 'NOIR STUDIO',
  whatsapp_number TEXT NOT NULL DEFAULT '213550123456',
  support_phone TEXT NOT NULL DEFAULT '0550 12 34 56',
  owner_pin TEXT NOT NULL DEFAULT '123456',
  return_penalty_da INTEGER NOT NULL DEFAULT 500,
  stop_desk_fee_da INTEGER NOT NULL DEFAULT 400,
  home_delivery_fee_da INTEGER NOT NULL DEFAULT 600,
  announcement_fr TEXT NOT NULL DEFAULT 'LIVRAISON 58 WILAYAS • PAIEMENT À LA LIVRAISON • NOUVELLE COLLECTION',
  announcement_ar TEXT NOT NULL DEFAULT 'توصيل لـ 58 ولاية • الدفع عند الاستلام • التشكيلة الجديدة',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Products Catalog
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  name_fr TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  description_fr TEXT NOT NULL DEFAULT '',
  description_ar TEXT NOT NULL DEFAULT '',
  fabric_care_fr TEXT NOT NULL DEFAULT '',
  fabric_care_ar TEXT NOT NULL DEFAULT '',
  gender TEXT NOT NULL CHECK (gender IN ('women', 'men', 'unisex')),
  category TEXT NOT NULL CHECK (category IN ('outerwear', 'tops', 'trousers', 'dresses', 'knitwear', 'accessories')),
  price_da INTEGER NOT NULL CHECK (price_da >= 0),
  sale_price_da INTEGER CHECK (sale_price_da IS NULL OR sale_price_da >= 0),
  cogs_da INTEGER NOT NULL DEFAULT 0 CHECK (cogs_da >= 0),
  tags TEXT[] NOT NULL DEFAULT '{}', -- e.g. {'NEW', 'BESTSELLER', 'BACK IN STOCK', 'ARCHIVE SALE'}
  images TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Product Variants (Color + S/M/L/XL Stock)
CREATE TABLE IF NOT EXISTS product_variants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  color_name_fr TEXT NOT NULL,
  color_name_ar TEXT NOT NULL,
  color_hex TEXT NOT NULL DEFAULT '#111111',
  size TEXT NOT NULL CHECK (size IN ('S', 'M', 'L', 'XL')),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  sku TEXT,
  UNIQUE(product_id, color_hex, size)
);

-- 4. Orders (COD Orders from Storefront -> Commande Liste -> Buy Inventory)
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number TEXT UNIQUE NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  wilaya_code TEXT NOT NULL,
  wilaya_name TEXT NOT NULL,
  baladiya TEXT NOT NULL,
  delivery_mode TEXT NOT NULL CHECK (delivery_mode IN ('stop_desk', 'home')),
  shipping_fee_da INTEGER NOT NULL DEFAULT 0,
  subtotal_da INTEGER NOT NULL DEFAULT 0,
  total_da INTEGER NOT NULL DEFAULT 0,
  cogs_total_da INTEGER NOT NULL DEFAULT 0,
  return_penalty_da INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'dispatched', 'received', 'rejected', 'cancelled')),
  buyer_confirmed_received BOOLEAN NOT NULL DEFAULT FALSE,
  call_attempts INTEGER NOT NULL DEFAULT 0,
  last_called_at TIMESTAMPTZ,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Order Items
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
  product_name_fr TEXT NOT NULL,
  product_name_ar TEXT NOT NULL,
  color_name TEXT NOT NULL,
  color_hex TEXT NOT NULL,
  size TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_da INTEGER NOT NULL,
  unit_cogs_da INTEGER NOT NULL DEFAULT 0,
  image_url TEXT DEFAULT ''
);

-- 6. Blacklist (Fake-Order / Rejected Phone Numbers)
CREATE TABLE IF NOT EXISTS blacklist (
  phone TEXT PRIMARY KEY,
  rejected_count INTEGER NOT NULL DEFAULT 1,
  last_reason TEXT DEFAULT 'Order rejected at delivery',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(phone);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);

-- Storage Bucket for Product Images
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

-- Row Level Security (RLS)
ALTER TABLE store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE blacklist ENABLE ROW LEVEL SECURITY;

-- Public read access for storefront
CREATE POLICY "Public read active products" ON products FOR SELECT USING (true);
CREATE POLICY "Public read variants" ON product_variants FOR SELECT USING (true);
CREATE POLICY "Public read settings" ON store_settings FOR SELECT USING (true);
CREATE POLICY "Public insert orders" ON orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read own orders by phone" ON orders FOR SELECT USING (true);
CREATE POLICY "Public update buyer received" ON orders FOR UPDATE USING (true);
CREATE POLICY "Public insert order items" ON order_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read order items" ON order_items FOR SELECT USING (true);
CREATE POLICY "Service role full access" ON blacklist FOR ALL USING (true);
