// ============================================
// GET  /api/v1/user/addresses — 地址列表
// POST /api/v1/user/addresses — 创建地址
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAuthSession } from '@/lib/auth';
import { addressSchema } from '@/lib/validations';
import { guardRateLimit } from '@/lib/guard';
import { apiSuccess, apiError, handleApiError } from '@/lib/utils';

export async function GET() {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return apiError('UNAUTHORIZED', '请先登录', 401);
  }

  const blocked = await guardRateLimit(request); if (blocked) return blocked;
  try {
    const addresses = await prisma.userAddress.findMany({
      where: { userId: session.user.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });

    return apiSuccess(addresses);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return apiError('UNAUTHORIZED', '请先登录', 401);
  }

  const blocked = await guardRateLimit(request); if (blocked) return blocked;
  try {
    const body = await request.json();
    const data = addressSchema.parse(body);

    // 如果设为默认，先取消其他默认
    if (data.isDefault) {
      await prisma.userAddress.updateMany({
        where: { userId: session.user.id },
        data: { isDefault: false },
      });
    }

    const address = await prisma.userAddress.create({
      data: {
        ...data,
        userId: session.user.id,
      },
    });

    return apiSuccess(address, '地址已添加');
  } catch (error) {
    return handleApiError(error);
  }
}
