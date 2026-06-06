// POST /api/v1/orders — 创建订单
// GET  /api/v1/orders — 订单列表
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAuthSession } from '@/lib/auth';
import { createOrderSchema } from '@/lib/validations';
import { apiSuccess, apiPaginatedSuccess, apiError, handleApiError, generateOrderNo } from '@/lib/utils';
import { deductStock, syncStocksToRedis } from '@/lib/redis';
import { parseJsonFields } from '@/lib/utils';
import { createAlipayPayment } from '@/lib/payment';
import { checkRateLimit } from '@/lib/redis';

export async function POST(request: NextRequest) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) return apiError('UNAUTHORIZED', '请先登录', 401);

  const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
  const { allowed } = await checkRateLimit('global', ip, 5, 60);
  if (!allowed) return apiError('RATE_LIMITED', '操作频繁，请稍后', 429);

  try {
    const body = await request.json();
    const { addressId, items, remark } = createOrderSchema.parse(body);

    const address = await prisma.userAddress.findFirst({ where: { id: addressId, userId: session.user.id } });
    if (!address) return apiError('NOT_FOUND', '收货地址不存在', 404);

    const skuIds = items.map((i) => i.skuId);
    const skus = await prisma.productSku.findMany({
      where: { id: { in: skuIds } },
      include: { product: { select: { id: true, name: true, slug: true, mainImage: true, status: true } } },
    });
    if (skus.length !== items.length) return apiError('NOT_FOUND', '部分商品不存在', 404);
    for (const sku of skus) {
      if ((sku.product as any).status !== 'PUBLISHED') return apiError('PRODUCT_UNAVAILABLE', `「${sku.product.name}」已下架`, 400);
    }

    const orderItems = items.map((item) => {
      const sku = skus.find((s) => s.id === item.skuId)!;
      return {
        skuId: sku.id, productId: sku.productId, productName: sku.product.name,
        skuSpecs: typeof sku.specs === 'string' ? sku.specs : JSON.stringify(sku.specs),
        price: Number(sku.price), quantity: item.quantity, totalPrice: Number(sku.price) * item.quantity,
        productImage: sku.product.mainImage || sku.image,
      };
    });
    const totalAmount = orderItems.reduce((sum, i) => sum + i.totalPrice, 0);

    await syncStocksToRedis(skus.map((s) => ({ skuId: s.id, stock: s.stock })));
    const stockResult = await deductStock(items.map((i) => ({ skuId: i.skuId, quantity: i.quantity })));
    if (!stockResult.ok) return apiError('INSUFFICIENT_STOCK', `SKU ${stockResult.skuId} 库存不足`, 400);

    const orderNo = generateOrderNo();
    const order = await prisma.order.create({
      data: {
        userId: session.user.id, orderNo, totalAmount, discountAmount: 0, payAmount: totalAmount,
        shippingAddress: JSON.stringify({ receiver: address.receiver, phone: address.phone, province: address.province, city: address.city, district: address.district, detail: address.detail }),
        remark, items: { create: orderItems },
      },
      include: { items: true },
    });

    for (const item of items) {
      const { removeCartItem } = await import('@/lib/redis');
      await removeCartItem(session.user.id, item.skuId);
    }

    const payParams = await createAlipayPayment(orderNo, totalAmount, `装机吧订单-${orderNo}`);
    const paymentExpiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    return apiSuccess(parseJsonFields({
      id: order.id, orderNo: order.orderNo, totalAmount: Number(order.totalAmount),
      payAmount: Number(order.payAmount), payUrl: payParams.payUrl, paymentExpiresAt, createdAt: order.createdAt,
    }), '下单成功');
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(request: NextRequest) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) return apiError('UNAUTHORIZED', '请先登录', 401);

  try {
    const { searchParams } = request.nextUrl;
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const pageSize = Math.min(50, Math.max(1, parseInt(searchParams.get('pageSize') || '10')));
    const status = searchParams.get('status');
    const where: any = { userId: session.user.id };
    if (status) where.status = status;

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize,
        include: { items: { select: { id: true, productName: true, productImage: true, price: true, quantity: true, totalPrice: true, skuSpecs: true, productId: true, skuId: true } } },
      }),
      prisma.order.count({ where }),
    ]);
    const data = orders.map((o) => ({ ...o, totalAmount: Number(o.totalAmount), discountAmount: Number(o.discountAmount), payAmount: Number(o.payAmount), items: o.items.map((i) => ({ ...i, price: Number(i.price), totalPrice: Number(i.totalPrice) })) }));
    return apiPaginatedSuccess(parseJsonFields(data), { page, pageSize, total });
  } catch (error) {
    return handleApiError(error);
  }
}
