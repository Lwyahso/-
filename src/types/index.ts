// ============================================
// 全局 TypeScript 类型定义
// ============================================

// 字符串枚举类型（对应原 Prisma enum，SQLite 用 String）
export type UserRole = 'ADMIN' | 'CUSTOMER';
export type UserStatus = 'ACTIVE' | 'DISABLED';
export type ProductStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type OrderStatus = 'PENDING_PAYMENT' | 'PAID' | 'SHIPPED' | 'COMPLETED' | 'CANCELED' | 'REFUNDED';
export type PaymentMethod = 'ALIPAY' | 'WECHAT';
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';

// 用户
export interface UserInfo {
  id: string;
  email: string;
  name: string;
  avatar?: string | null;
  phone?: string | null;
  role: UserRole;
  status: UserStatus;
}

// 分类
export interface CategoryInfo {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  level: number;
  sort: number;
  icon?: string | null;
  children?: CategoryInfo[];
}

// 品牌
export interface BrandInfo {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
  description?: string | null;
}

// 商品
export interface ProductInfo {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  brandId: string;
  description?: string | null;
  mainImage?: string | null;
  images: string[];
  status: ProductStatus;
  isHot: boolean;
  isNew: boolean;
  salesCount: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
  category?: CategoryInfo;
  brand?: BrandInfo;
  skus?: SkuInfo[];
  attributes?: AttributeInfo[];
  price?: number;
  maxPrice?: number;
  marketPrice?: number | null;
  totalStock?: number;
}

// SKU
export interface SkuInfo {
  id: string;
  productId: string;
  skuCode: string;
  specs: Record<string, string>;
  price: number;
  marketPrice?: number | null;
  stock: number;
  stockWarning: number;
  image?: string | null;
  isDefault: boolean;
}

// 属性
export interface AttributeInfo {
  id: string;
  attrName: string;
  attrValue: string;
  sort: number;
}

// 购物车显示
export interface CartItemDisplay {
  skuId: string;
  productId: string;
  productName: string;
  productSlug: string;
  mainImage?: string | null;
  specs: Record<string, string>;
  price: number;
  quantity: number;
  stock: number;
  selected: boolean;
}

// 地址
export interface AddressInfo {
  id: string;
  receiver: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  detail: string;
  isDefault: boolean;
}

// 订单
export interface OrderInfo {
  id: string;
  orderNo: string;
  status: OrderStatus;
  totalAmount: number;
  discountAmount: number;
  payAmount: number;
  paymentMethod?: PaymentMethod | null;
  paymentTime?: string | null;
  shippingAddress: AddressSnapshot;
  expressCompany?: string | null;
  expressNo?: string | null;
  remark?: string | null;
  paidAt?: string | null;
  shippedAt?: string | null;
  finishedAt?: string | null;
  canceledAt?: string | null;
  createdAt: string;
  items?: OrderItemInfo[];
  payments?: OrderPaymentInfo[];
  user?: { id: string; email: string; name: string };
}

export interface OrderItemInfo {
  id: string;
  productId: string;
  skuId: string;
  productName: string;
  skuSpecs: Record<string, string>;
  price: number;
  quantity: number;
  totalPrice: number;
  productImage?: string | null;
}

export interface OrderPaymentInfo {
  id: string;
  method: PaymentMethod;
  transactionId?: string | null;
  amount: number;
  status: PaymentStatus;
  paidAt?: string | null;
}

export interface AddressSnapshot {
  receiver: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  detail: string;
}

// API 响应
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}
