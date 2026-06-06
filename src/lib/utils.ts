// ============================================
// 通用工具函数
// ============================================

// SQLite 中以 String 存储 JSON 的字段名
const JSON_FIELDS = new Set([
  'images', 'specs', 'shippingAddress', 'skuSpecs',
  'rawData', 'items', 'requiredSpec', 'rules',
]);

/** 递归解析对象中的 JSON 字符串字段（处理嵌套数组如 items: [{...}]） */
export function parseJsonFields<T>(data: T): T {
  if (!data || typeof data !== 'object') return data;
  if (Array.isArray(data)) { for (const item of data) parseJsonFields(item); return data; }
  const obj = data as Record<string, unknown>;
  for (const key of JSON_FIELDS) {
    if (typeof obj[key] === 'string') {
      try { obj[key] = JSON.parse(obj[key] as string); } catch { /* keep */ }
    }
  }
  // 递归一层处理嵌套对象和数组（如 items: [{ skuSpecs: ... }]）
  for (const val of Object.values(obj)) {
    if (Array.isArray(val)) {
      for (const item of val) parseJsonFields(item);
    }
  }
  return data;
}

/** 序列化对象中的 JSON 对象字段为字符串（处理嵌套数组） */
export function stringifyJsonFields<T>(data: T): T {
  if (!data || typeof data !== 'object') return data;
  if (Array.isArray(data)) { for (const item of data) stringifyJsonFields(item); return data; }
  const obj = data as Record<string, unknown>;
  for (const key of JSON_FIELDS) {
    const val = obj[key];
    if (val !== undefined && val !== null && typeof val === 'object') {
      obj[key] = JSON.stringify(val);
    }
  }
  // 递归一层处理嵌套数组
  for (const val of Object.values(obj)) {
    if (Array.isArray(val)) {
      for (const item of val) stringifyJsonFields(item);
    }
  }
  return data;
}

import { ZodError } from 'zod';

/**
 * 生成订单号：YYYYMMDDHHmmss + 6位随机数字
 */
export function generateOrderNo(): string {
  const now = new Date();
  const y = now.getFullYear().toString();
  const m = (now.getMonth() + 1).toString().padStart(2, '0');
  const d = now.getDate().toString().padStart(2, '0');
  const h = now.getHours().toString().padStart(2, '0');
  const min = now.getMinutes().toString().padStart(2, '0');
  const s = now.getSeconds().toString().padStart(2, '0');
  const rand = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
  return `${y}${m}${d}${h}${min}${s}${rand}`;
}

/**
 * 生成 Slug（中文转拼音简化版 — 实际项目建议使用 pinyin 库）
 * 这里做简单的 slugify
 */
export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

/**
 * 生成唯一 Slug（追加随机后缀）
 */
export function uniqueSlug(text: string): string {
  const base = slugify(text) || 'item';
  const suffix = Math.random().toString(36).substring(2, 8);
  return `${base}-${suffix}`;
}

/**
 * 价格格式化（分→元，保留两位小数）
 */
export function formatPrice(price: number | string | { toString(): string }): string {
  const num = typeof price === 'number' ? price : parseFloat(String(price));
  if (isNaN(num)) return '0.00';
  return num.toFixed(2);
}

/**
 * 提取 SKU 最低价
 */
export function getMinPrice(
  skus: { price: number | string | { toString(): string } }[]
): number {
  if (!skus || skus.length === 0) return 0;
  return Math.min(...skus.map((s) => parseFloat(String(s.price)) || 0));
}

/**
 * 提取 SKU 最高价
 */
export function getMaxPrice(
  skus: { price: number | string | { toString(): string } }[]
): number {
  if (!skus || skus.length === 0) return 0;
  return Math.max(...skus.map((s) => parseFloat(String(s.price)) || 0));
}

/**
 * 价格区间显示
 */
export function priceRange(skus: { price: number | string | { toString(): string } }[]): string {
  const min = getMinPrice(skus);
  const max = getMaxPrice(skus);
  if (min === max) return `¥${formatPrice(min)}`;
  return `¥${formatPrice(min)} - ¥${formatPrice(max)}`;
}

/**
 * API 统一成功响应
 */
export function apiSuccess<T>(data: T, message?: string, extra?: Record<string, unknown>) {
  return Response.json(
    { success: true, data, message, ...extra },
    { status: 200 }
  );
}

/**
 * API 分页成功响应
 */
export function apiPaginatedSuccess<T>(
  data: T[],
  pagination: { page: number; pageSize: number; total: number }
) {
  return Response.json({
    success: true,
    data,
    pagination: {
      ...pagination,
      totalPages: Math.ceil(pagination.total / pagination.pageSize),
    },
  });
}

/**
 * API 统一错误响应
 */
export function apiError(
  code: string,
  message: string,
  status: number = 400,
  details?: unknown
) {
  return Response.json(
    { success: false, error: { code, message, details } },
    { status }
  );
}

/**
 * 处理 Prisma 错误并返回统一响应
 */
export function handlePrismaError(error: unknown): Response {
  const anyError = error as { code?: string; message?: string };
  if (anyError.code === 'P2002') {
    return apiError('DUPLICATE', '该数据已存在，请勿重复创建', 409);
  }
  if (anyError.code === 'P2025') {
    return apiError('NOT_FOUND', '数据未找到', 404);
  }
  console.error('[Prisma Error]', error);
  return apiError('INTERNAL_ERROR', '服务器内部错误', 500);
}

/**
 * 处理 Zod 校验错误
 */
export function handleZodError(error: ZodError): Response {
  const details = error.issues.map((e) => ({
    field: e.path.join('.'),
    message: e.message,
  }));
  return Response.json(
    { success: false, error: { code: 'VALIDATION_ERROR', message: '输入参数校验失败', details } },
    { status: 422 }
  );
}

/**
 * 通用 API 错误处理包装器
 */
export function handleApiError(error: unknown): Response {
  if (error instanceof ZodError) {
    return handleZodError(error);
  }
  if ((error as { code?: string })?.code) {
    return handlePrismaError(error);
  }
  console.error('[API Error]', error);
  return apiError('INTERNAL_ERROR', '服务器内部错误', 500);
}

/**
 * 分页助手
 */
export function getPaginationParams(searchParams: URLSearchParams) {
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '20', 10) || 20));
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}
