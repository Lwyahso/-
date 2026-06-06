// ============================================
// Zod 校验 Schema
// ============================================

import { z } from 'zod';

// ============================================
// 认证相关
// ============================================

export const registerSchema = z.object({
  email: z
    .string()
    .email('请输入有效的邮箱地址')
    .max(255, '邮箱最多 255 个字符'),
  password: z
    .string()
    .min(6, '密码至少 6 位')
    .max(100, '密码最多 100 位'),
  name: z
    .string()
    .min(1, '请输入姓名')
    .max(50, '姓名最多 50 个字符'),
  phone: z
    .string()
    .regex(/^1[3-9]\d{9}$/, '请输入有效的手机号')
    .optional()
    .or(z.literal('')),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
  password: z.string().min(1, '请输入密码'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, '请输入当前密码'),
  newPassword: z.string().min(6, '新密码至少 6 位').max(100),
});

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

// ============================================
// 用户地址
// ============================================

export const addressSchema = z.object({
  receiver: z.string().min(1, '请输入收货人姓名').max(50),
  phone: z.string().regex(/^1[3-9]\d{9}$/, '请输入有效的手机号'),
  province: z.string().min(1, '请选择省份'),
  city: z.string().min(1, '请选择城市'),
  district: z.string().min(1, '请选择区/县'),
  detail: z.string().min(1, '请输入详细地址').max(200),
  isDefault: z.boolean().optional().default(false),
});

export type AddressInput = z.infer<typeof addressSchema>;

// ============================================
// 订单
// ============================================

export const createOrderSchema = z.object({
  addressId: z.string().uuid('无效的地址 ID'),
  items: z
    .array(
      z.object({
        skuId: z.string().uuid('无效的 SKU ID'),
        quantity: z.number().int().min(1, '数量至少为 1').max(99, '数量最多 99'),
      })
    )
    .min(1, '请至少选择一件商品'),
  couponId: z.string().uuid().optional(),
  remark: z.string().max(500, '备注最多 500 字').optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

// ============================================
// 商品查询
// ============================================

export const productQuerySchema = z.object({
  categoryId: z.string().uuid().optional(),
  brandId: z.string().uuid().optional(),
  keyword: z.string().max(100).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  sort: z.enum(['price_asc', 'price_desc', 'sales', 'newest']).optional().default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export type ProductQueryInput = z.infer<typeof productQuerySchema>;

// ============================================
// 商品管理（Admin）
// ============================================

export const createProductSchema = z.object({
  name: z.string().min(1, '请输入商品名称').max(200),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/, 'Slug 只能包含小写字母、数字和连字符'),
  categoryId: z.string().uuid('请选择分类'),
  brandId: z.string().uuid('请选择品牌'),
  description: z.string().optional(),
  mainImage: z.string().url().optional().or(z.literal('')),
  images: z.array(z.string()).optional().default([]),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional().default('DRAFT'),
  isHot: z.boolean().optional().default(false),
  isNew: z.boolean().optional().default(false),
  seoTitle: z.string().max(200).optional(),
  seoDescription: z.string().max(500).optional(),
  // SKU 列表
  skus: z
    .array(
      z.object({
        skuCode: z.string().min(1),
        specs: z.record(z.string(), z.string()),
        price: z.coerce.number().min(0.01, '价格必须大于 0'),
        marketPrice: z.coerce.number().min(0).optional(),
        stock: z.coerce.number().int().min(0).optional().default(0),
        stockWarning: z.coerce.number().int().min(1).optional().default(10),
        image: z.string().optional(),
        isDefault: z.boolean().optional().default(false),
      })
    )
    .min(1, '至少需要一个 SKU'),
  // 属性列表
  attributes: z
    .array(
      z.object({
        attrName: z.string().min(1),
        attrValue: z.string().min(1),
      })
    )
    .optional()
    .default([]),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;

// ============================================
// 分类 & 品牌
// ============================================

export const createCategorySchema = z.object({
  name: z.string().min(1, '请输入分类名称').max(100),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/, 'Slug 只能包含小写字母、数字和连字符'),
  parentId: z.string().uuid().optional().nullable(),
  sort: z.coerce.number().int().optional().default(0),
  icon: z.string().optional(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export const createBrandSchema = z.object({
  name: z.string().min(1, '请输入品牌名称').max(100),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/, 'Slug 只能包含小写字母、数字和连字符'),
  logo: z.string().optional(),
  description: z.string().max(500).optional(),
});

export type CreateBrandInput = z.infer<typeof createBrandSchema>;
