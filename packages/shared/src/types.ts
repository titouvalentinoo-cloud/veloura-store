export type Language = 'fr' | 'ar';
export type Gender = 'women' | 'men' | 'unisex';
export type Category = 'outerwear' | 'tops' | 'trousers' | 'dresses' | 'knitwear' | 'accessories';
export type Size = 'S' | 'M' | 'L' | 'XL';
export type ProductTag = 'NEW' | 'BESTSELLER' | 'BACK IN STOCK' | 'ARCHIVE SALE';
export type DeliveryMode = 'stop_desk' | 'home';
export type OrderStatus = 'pending' | 'confirmed' | 'dispatched' | 'received' | 'rejected' | 'cancelled';

export interface ProductVariant {
  id: string;
  product_id: string;
  color_name_fr: string;
  color_name_ar: string;
  color_hex: string;
  size: Size;
  stock: number;
  sku?: string;
}

export interface Product {
  id: string;
  slug: string;
  name_fr: string;
  name_ar: string;
  description_fr: string;
  description_ar: string;
  fabric_care_fr: string;
  fabric_care_ar: string;
  gender: Gender;
  category: Category;
  price_da: number;
  sale_price_da: number | null;
  cogs_da: number;
  tags: ProductTag[];
  images: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
  variants: ProductVariant[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name_fr: string;
  product_name_ar: string;
  color_name: string;
  color_hex: string;
  size: Size;
  quantity: number;
  unit_price_da: number;
  unit_cogs_da: number;
  image_url: string;
}

export interface Order {
  id: string;
  order_number: string;
  first_name: string;
  last_name: string;
  phone: string;
  wilaya_code: string;
  wilaya_name: string;
  baladiya: string;
  delivery_mode: DeliveryMode;
  shipping_fee_da: number;
  subtotal_da: number;
  total_da: number;
  cogs_total_da: number;
  return_penalty_da: number;
  status: OrderStatus;
  buyer_confirmed_received: boolean;
  call_attempts: number;
  last_called_at: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface BlacklistEntry {
  phone: string;
  rejected_count: number;
  last_reason: string;
  created_at: string;
  updated_at: string;
}

export interface StoreSettings {
  id: number;
  brand_name: string;
  whatsapp_number: string;
  support_phone: string;
  owner_pin: string;
  return_penalty_da: number;
  stop_desk_fee_da: number;
  home_delivery_fee_da: number;
  announcement_fr: string;
  announcement_ar: string;
  updated_at: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  slug: string;
  name_fr: string;
  name_ar: string;
  color_name_fr: string;
  color_name_ar: string;
  color_hex: string;
  size: Size;
  price_da: number;
  cogs_da: number;
  quantity: number;
  maxStock: number;
  image: string;
}

export interface CreateOrderInput {
  first_name: string;
  last_name: string;
  phone: string;
  wilaya_code: string;
  wilaya_name: string;
  baladiya: string;
  delivery_mode: DeliveryMode;
  notes?: string;
  items: {
    product_id: string;
    variant_id: string;
    quantity: number;
  }[];
}

export interface AdminKPIs {
  grossRevenueDa: number;
  netProfitDa: number;
  totalCogsDa: number;
  totalReturnPenaltiesDa: number;
  returnRatePercent: number;
  pendingCallsCount: number;
  dispatchedCount: number;
  receivedCount: number;
  rejectedCount: number;
  outOfStockProductsCount: number;
}
