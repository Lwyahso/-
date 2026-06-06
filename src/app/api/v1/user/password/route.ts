// ============================================
// PUT /api/v1/user/password — 修改密码
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAuthSession } from '@/lib/auth';
import { changePasswordSchema } from '@/lib/validations';
import { guardRateLimit } from '@/lib/guard';
import { apiSuccess, apiError, handleApiError } from '@/lib/utils';
import { hash, compare } from 'bcryptjs';

export async function PUT(request: NextRequest) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return apiError('UNAUTHORIZED', '请先登录', 401);
  }

  const blocked = await guardRateLimit(request); if (blocked) return blocked;
  try {
    const body = await request.json();
    const { oldPassword, newPassword } = changePasswordSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { passwordHash: true },
    });

    if (!user) {
      return apiError('NOT_FOUND', '用户不存在', 404);
    }

    // 验证旧密码
    const isValid = await compare(oldPassword, user.passwordHash);
    if (!isValid) {
      return apiError('INVALID_PASSWORD', '当前密码错误', 400);
    }

    // 更新密码
    const newHash = await hash(newPassword, 12);
    await prisma.user.update({
      where: { id: session.user.id },
      data: { passwordHash: newHash },
    });

    return apiSuccess(null, '密码已修改');
  } catch (error) {
    return handleApiError(error);
  }
}
