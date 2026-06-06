import { guardRateLimit } from '@/lib/guard';
// ============================================
// Admin Single User API
// PATCH /api/v1/admin/users/[id] — 修改用户状态
// ============================================

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerAdminSession } from '@/lib/auth';
import { apiSuccess, apiError, handleApiError } from '@/lib/utils';
import { z } from 'zod';

const updateUserSchema = z.object({
  status: z.enum(['ACTIVE', 'DISABLED']).optional(),
  role: z.enum(['ADMIN', 'CUSTOMER']).optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerAdminSession();
  if (!session) return apiError('FORBIDDEN', '无权限', 403);

  const blocked = await guardRateLimit(request as any); if (blocked) return blocked;
  try {
    const body = await request.json();
    const data = updateUserSchema.parse(body);

    const user = await prisma.user.update({
      where: { id: params.id },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    return apiSuccess(user, '用户已更新');
  } catch (error) {
    return handleApiError(error);
  }
}
