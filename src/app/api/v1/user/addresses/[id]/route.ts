import { guardRateLimit } from '@/lib/guard';
// ============================================
// PUT    /api/v1/user/addresses/[id] — 更新地址
// DELETE /api/v1/user/addresses/[id] — 删除地址
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAuthSession } from '@/lib/auth';
import { addressSchema } from '@/lib/validations';
import { apiSuccess, apiError, handleApiError } from '@/lib/utils';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return apiError('UNAUTHORIZED', '请先登录', 401);
  }

  const blocked = await guardRateLimit(request as any); if (blocked) return blocked;
  try {
    const body = await request.json();
    const data = addressSchema.parse(body);

    // 验证地址归属于当前用户
    const existing = await prisma.userAddress.findFirst({
      where: { id: params.id, userId: session.user.id },
    });
    if (!existing) {
      return apiError('NOT_FOUND', '地址不存在', 404);
    }

    if (data.isDefault) {
      await prisma.userAddress.updateMany({
        where: { userId: session.user.id },
        data: { isDefault: false },
      });
    }

    const address = await prisma.userAddress.update({
      where: { id: params.id },
      data,
    });

    return apiSuccess(address, '地址已更新');
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return apiError('UNAUTHORIZED', '请先登录', 401);
  }

  const blocked = await guardRateLimit(request as any); if (blocked) return blocked;
  try {
    const existing = await prisma.userAddress.findFirst({
      where: { id: params.id, userId: session.user.id },
    });
    if (!existing) {
      return apiError('NOT_FOUND', '地址不存在', 404);
    }

    await prisma.userAddress.delete({ where: { id: params.id } });

    return apiSuccess(null, '地址已删除');
  } catch (error) {
    return handleApiError(error);
  }
}
