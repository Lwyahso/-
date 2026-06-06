// ============================================
// 缓存层 — 开发环境内存实现，生产换 Redis
// 只需改 import 即可切换，API 完全兼容
// ============================================

// ============================================
// 内存存储（替代 Redis）
// ============================================

const store = new Map<string, string>();
const sets = new Map<string, Set<string>>();
const hashes = new Map<string, Map<string, string>>();
const expirations = new Map<string, number>();

function isExpired(key: string): boolean {
  const exp = expirations.get(key);
  if (exp && Date.now() > exp) {
    store.delete(key);
    sets.delete(key);
    hashes.delete(key);
    expirations.delete(key);
    return true;
  }
  return false;
}

// ============================================
// 购物车 Key
// ============================================

export function cartKey(userId: string): string {
  return `cart:${userId}`;
}

export function stockKey(): string {
  return 'inventory:stock';
}

export function rateLimitKey(prefix: string, identifier: string): string {
  return `ratelimit:${prefix}:${identifier}`;
}

// ============================================
// 购物车操作
// ============================================

export interface CartItemData {
  skuId: string;
  quantity: number;
  selected: boolean;
  addedAt: number;
}

export async function getCart(userId: string): Promise<Map<string, CartItemData>> {
  const key = cartKey(userId);
  const hash = hashes.get(key);
  const map = new Map<string, CartItemData>();
  if (hash) {
    const entries = Array.from(hash.entries());
    for (let i = 0; i < entries.length; i++) {
      const [skuId, json] = entries[i];
      try {
        map.set(skuId, JSON.parse(json));
      } catch { /* skip corrupt */ }
    }
  }
  return map;
}

export async function addCartItem(userId: string, skuId: string, quantity: number): Promise<void> {
  const key = cartKey(userId);
  if (!hashes.has(key)) hashes.set(key, new Map());
  const hash = hashes.get(key)!;
  const existing = hash.get(skuId);
  if (existing) {
    const item: CartItemData = JSON.parse(existing);
    item.quantity += quantity;
    hash.set(skuId, JSON.stringify(item));
  } else {
    hash.set(skuId, JSON.stringify({ skuId, quantity, selected: true, addedAt: Date.now() }));
  }
}

export async function updateCartItem(
  userId: string,
  skuId: string,
  updates: { quantity?: number; selected?: boolean }
): Promise<boolean> {
  const key = cartKey(userId);
  const hash = hashes.get(key);
  if (!hash) return false;
  const raw = hash.get(skuId);
  if (!raw) return false;
  const item: CartItemData = JSON.parse(raw);
  if (updates.quantity !== undefined) item.quantity = updates.quantity;
  if (updates.selected !== undefined) item.selected = updates.selected;
  hash.set(skuId, JSON.stringify(item));
  return true;
}

export async function removeCartItem(userId: string, skuId: string): Promise<void> {
  const key = cartKey(userId);
  const hash = hashes.get(key);
  if (hash) hash.delete(skuId);
}

export async function clearCart(userId: string): Promise<void> {
  hashes.delete(cartKey(userId));
}

export async function getCartCount(userId: string): Promise<number> {
  const key = cartKey(userId);
  const hash = hashes.get(key);
  return hash ? hash.size : 0;
}

// ============================================
// 原子库存操作
// ============================================

export async function deductStock(
  items: { skuId: string; quantity: number }[]
): Promise<{ ok: boolean; error?: string; skuId?: string }> {
  const key = stockKey();
  if (!hashes.has(key)) hashes.set(key, new Map());
  const stock = hashes.get(key)!;

  // 检查库存
  for (const item of items) {
    const current = stock.get(item.skuId);
    if (!current || parseInt(current, 10) < item.quantity) {
      return { ok: false, error: 'INSUFFICIENT_STOCK', skuId: item.skuId };
    }
  }

  // 扣减
  for (const item of items) {
    const current = parseInt(stock.get(item.skuId)!, 10);
    stock.set(item.skuId, String(current - item.quantity));
  }

  return { ok: true };
}

export async function restoreStock(
  items: { skuId: string; quantity: number }[]
): Promise<void> {
  const key = stockKey();
  if (!hashes.has(key)) return;
  const stock = hashes.get(key)!;
  for (const item of items) {
    const current = parseInt(stock.get(item.skuId) || '0', 10);
    stock.set(item.skuId, String(current + item.quantity));
  }
}

export async function syncStockToRedis(skuId: string, stock: number): Promise<void> {
  const key = stockKey();
  if (!hashes.has(key)) hashes.set(key, new Map());
  hashes.get(key)!.set(skuId, String(stock));
}

export async function syncStocksToRedis(stocks: { skuId: string; stock: number }[]): Promise<void> {
  const key = stockKey();
  if (!hashes.has(key)) hashes.set(key, new Map());
  const map = hashes.get(key)!;
  for (const s of stocks) {
    map.set(s.skuId, String(s.stock));
  }
}

export async function getCachedStock(skuId: string): Promise<number | null> {
  const key = stockKey();
  const map = hashes.get(key);
  if (!map) return null;
  const val = map.get(skuId);
  return val ? parseInt(val, 10) : null;
}

// ============================================
// 频率限制
// ============================================

export async function checkRateLimit(
  prefix: string,
  identifier: string,
  maxRequests: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number }> {
  const key = rateLimitKey(prefix, identifier);
  const now = Date.now();
  const windowMs = windowSeconds * 1000;

  // 用计数器，不用 Set（Set 按值去重，同时刻请求会被合并）
  let count = parseInt(store.get(key) || '0', 10);
  const start = parseInt(store.get(`${key}:start`) || String(now), 10);

  if (now - start > windowMs) {
    // 窗口过期，重置
    count = 0;
    store.set(`${key}:start`, String(now));
  }

  if (count >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }

  count++;
  store.set(key, String(count));
  return { allowed: true, remaining: maxRequests - count };
}

export async function getRateLimitTTL(_prefix: string, _identifier: string): Promise<number> {
  return 60;
}

// ============================================
// Redis 兼容层 — 对外暴露
// ============================================

// 兼容 ioredis 的默认导出，实际不连接任何外部服务
const redisCompat = {
  status: 'ready' as const,
  connect: async () => {},
  hgetall: async (key: string) => {
    const hash = hashes.get(key);
    const result: Record<string, string> = {};
    if (hash) for (const [k, v] of hash) result[k] = v;
    return result;
  },
  hget: async (key: string, field: string) => {
    const hash = hashes.get(key);
    return hash ? (hash.get(field) ?? null) : null;
  },
  hset: async (key: string, ...args: string[]) => {
    if (!hashes.has(key)) hashes.set(key, new Map());
    const hash = hashes.get(key)!;
    for (let i = 0; i < args.length; i += 2) {
      hash.set(args[i], args[i + 1]);
    }
    return args.length / 2;
  },
  hdel: async (key: string, ...fields: string[]) => {
    const hash = hashes.get(key);
    if (!hash) return 0;
    let count = 0;
    for (const f of fields) {
      if (hash.delete(f)) count++;
    }
    return count;
  },
  hlen: async (key: string) => {
    const hash = hashes.get(key);
    return hash ? hash.size : 0;
  },
  del: async (...keys: string[]) => {
    let count = 0;
    for (const k of keys) {
      if (hashes.delete(k) || store.delete(k) || sets.delete(k)) count++;
      expirations.delete(k);
    }
    return count;
  },
  incr: async (key: string) => {
    const val = (parseInt(store.get(key) || '0', 10) + 1);
    store.set(key, String(val));
    return val;
  },
  expire: async (_key: string, _seconds: number) => 1,
  ttl: async (_key: string) => 60,
  eval: async (_script: string, _numKeys: number, ...args: string[]) => {
    // 内存版 Lua 脚本执行（兼容 deductStock/restoreStock 的调用模式）
    const stockKey = args[0];
    const items = JSON.parse(args[1]);

    // 判断是扣减还是恢复
    const isDeduct = _script.includes('HINCRBY') && _script.includes('INSUFFICIENT_STOCK');
    const result = isDeduct
      ? await deductStock(items)
      : (await restoreStock(items), { ok: true });
    return JSON.stringify(result);
  },
};

export const redis = redisCompat;

export async function connectRedis(): Promise<void> {
  console.log('[Cache] Using in-memory cache (dev mode)');
}
