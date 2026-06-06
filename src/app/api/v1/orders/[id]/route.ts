import { guardRateLimit } from '@/lib/guard';
// ============================================
// GET    /api/v1/orders/[id] — 订单详情
// POST   /api/v1/orders/[id]/pay — 获取支付参数
// POST   /api/v1/orders/[id]/cancel — 取消订单
// POST   /api/v1/orders/[id]/confirm — 确认收货
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAuthSession } from '@/lib/auth';
import { apiSuccess, apiError, handleApiError, parseJsonFields } from '@/lib/utils';
import { createAlipayPayment, createWechatPayment } from '@/lib/payment';
import { restoreStock } from '@/lib/redis';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return apiError('UNAUTHORIZED', '请先登录', 401);
  }

  const blocked = await guardRateLimit(_request); if (blocked) return blocked;
  try {
    const order = await prisma.order.findFirst({
      where: { id: params.id, userId: session.user.id },
      include: {
        items: {
          select: {
            id: true,
            productName: true,
            productImage: true,
            price: true,
            quantity: true,
            totalPrice: true,
            skuSpecs: true,
            productId: true,
            skuId: true,
          },
        },
        payments: true,
      },
    });

    if (!order) {
      return apiError('NOT_FOUND', '订单不存在', 404);
    }

    return apiSuccess(parseJsonFields({
      ...order,
      totalAmount: Number(order.totalAmount),
      discountAmount: Number(order.discountAmount),
      payAmount: Number(order.payAmount),
      items: order.items.map((i) => ({
        ...i,
        price: Number(i.price),
        totalPrice: Number(i.totalPrice),
      })),
    }));
  } catch (error) {
    return handleApiError(error);
  }
}

// ============================================
// 支付辅助 Handler
// ============================================

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return apiError('UNAUTHORIZED', '请先登录', 401);
  }

  const action = request.nextUrl.pathname.split('/').pop();
  // 路径: /api/v1/orders/[id]/pay 或 /cancel 或 /confirm

  const blocked = await guardRateLimit(_request); if (blocked) return blocked;
  try {
    const order = await prisma.order.findFirst({
      where: { id: params.id, userId: session.user.id },
    });

    if (!order) {
      return apiError('NOT_FOUND', '订单不存在', 404);
    }

    if (request.nextUrl.pathname.endsWith('/pay')) {
      if (order.status !== 'PENDING_PAYMENT') {
        return apiError('INVALID_STATUS', '当前订单状态不可支付', 400);
      }

      const body = await request.json().catch(() => ({}));
      const method = body.method || 'ALIPAY';

      // 生成支付参数
      const payParams =
        method === 'ALIPAY'
          ? await createAlipayPayment(
              order.orderNo,
              Number(order.payAmount),
              `装机吧订单-${order.orderNo}`
            )
          : await createWechatPayment(
              order.orderNo,
              Number(order.payAmount),
              `装机吧订单-${order.orderNo}`
            );

      // 创建支付记录
      await prisma.orderPayment.create({
        data: {
          orderId: order.id,
          method: method as 'ALIPAY' | 'WECHAT',
          amount: order.payAmount,
          status: 'PENDING',
        },
      });

      // 沙箱模式：自动完成支付
      if (
        (method === 'ALIPAY' && process.env.ALIPAY_APP_ID === 'sandbox_app_id') ||
        (method === 'WECHAT' && process.env.WECHAT_APP_ID === 'sandbox_app_id')
      ) {
        // 模拟支付成功
        await prisma.order.update({
          where: { id: order.id },
          data: {
            status: 'PAID',
            paymentMethod: method as 'ALIPAY' | 'WECHAT',
            paymentTime: new Date(),
            paidAt: new Date(),
          },
        });

        await prisma.orderPayment.updateMany({
          where: { orderId: order.id, method: method as 'ALIPAY' | 'WECHAT' },
          data: {
            status: 'SUCCESS',
            transactionId: `mock_${Date.now()}`,
            paidAt: new Date(),
          },
        });

        return apiSuccess({ ...payParams, autoPaid: true }, '沙箱模式：支付自动完成');
      }

      return apiSuccess(payParams, '请完成支付');
    }

    if (request.nextUrl.pathname.endsWith('/cancel')) {
      if (order.status !== 'PENDING_PAYMENT') {
        return apiError('INVALID_STATUS', '当前订单状态不可取消', 400);
      }

      // 5分钟超时不可取消
      const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
      if (order.createdAt < fiveMinAgo) {
        return apiError('EXPIRED', '订单已超过 5 分钟，无法取消', 400);
      }

      // 恢复库存
      const orderItems = await prisma.orderItem.findMany({
        where: { orderId: order.id },
        select: { skuId: true, quantity: true },
      });

      await restoreStock(
        orderItems.map((i) => ({ skuId: i.skuId, quantity: i.quantity }))
      );

      await prisma.order.update({
        where: { id: order.id },
        data: { status: 'CANCELED', canceledAt: new Date() },
      });

      return apiSuccess(null, '订单已取消');
    }

    if (request.nextUrl.pathname.endsWith('/confirm')) {
      if (order.status !== 'SHIPPED') {
        return apiError('INVALID_STATUS', '当前订单状态不可确认收货', 400);
      }

      await prisma.order.update({
        where: { id: order.id },
        data: { status: 'COMPLETED', finishedAt: new Date() },
      });

      return apiSuccess(null, '已确认收货');
    }

    // 再次购买 — 检查库存后重新加入购物车
    if (request.nextUrl.pathname.endsWith('/rebuy')) {
      const orderItems = await prisma.orderItem.findMany({
        where: { orderId: order.id },
        include: { sku: { select: { id: true, stock: true, price: true, specs: true } } },
      });

      // 逐项检查库存
      for (const item of orderItems) {
        if (item.sku.stock < item.quantity) {
          return apiError('INSUFFICIENT_STOCK', `「${item.productName}」库存不足（剩余 ${item.sku.stock} 件）`, 400);
        }
      }

      // 库存充足，全部加入购物车
      for (const item of orderItems) {
        const { addCartItem } = await import('@/lib/redis');
        await addCartItem(session.user.id, item.skuId, item.quantity);
      }

      return apiSuccess(orderItems.map((i) => ({
        skuId: i.skuId,
        productId: i.productId,
        productName: i.productName,
        price: Number(i.price),
        quantity: i.quantity,
      })), '已加入购物车');
    }

    // 删除订单（软标记）
    if (request.nextUrl.pathname.endsWith('/delete')) {
      // 只有超时未支付或已取消/已完成的订单可删除
      if (order.status === 'PENDING_PAYMENT') {
        const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
        if (order.createdAt >= fiveMinAgo) {
          return apiError('NOT_EXPIRED', '订单仍在支付有效期内，请先取消', 400);
        }
      }
      await prisma.order.update({
        where: { id: order.id },
        data: { status: 'CANCELED', remark: order.remark + ' [用户已删除]' },
      });
      return apiSuccess(null, '已删除');
    }

    return apiError('NOT_FOUND', '未知操作', 404);
  } catch (error) {
    return handleApiError(error);
  }
}
