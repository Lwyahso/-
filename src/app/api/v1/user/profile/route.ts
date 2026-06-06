// ============================================
// GET /api/v1/user/profile — 获取个人信息
// PUT /api/v1/user/profile — 更新个人信息
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAuthSession } from '@/lib/auth';
import { guardRateLimit } from '@/lib/guard';
import { apiSuccess, apiError, handleApiError } from '@/lib/utils';
import { hash, compare } from 'bcryptjs';
import { z } from 'zod';

const updateProfileSchema = z.object({
  name: z.string().min(1).max(50).optional(),
  phone: z.string().regex(/^1[3-9]\d{9}$/).optional().nullable(),
  avatar: z.string().optional().nullable(),
});

export async function GET() {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return apiError('UNAUTHORIZED', '请先登录', 401);
  }

  const blocked = await guardRateLimit(request); if (blocked) return blocked;
  try {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        avatar: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    if (!user) {
      return apiError('NOT_FOUND', '用户不存在', 404);
    }

    return apiSuccess(user);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return apiError('UNAUTHORIZED', '请先登录', 401);
  }

  const blocked = await guardRateLimit(request); if (blocked) return blocked;
  try {
    const body = await request.json();
    const data = updateProfileSchema.parse(body);

    const user = await prisma.user.update({
      where: { id: session.user.id },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        avatar: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    return apiSuccess(user, '个人信息已更新');
  } catch (error) {
    return handleApiError(error);
  }
}
