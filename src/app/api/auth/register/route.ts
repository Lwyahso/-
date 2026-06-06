// POST /api/auth/register
import { hash } from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { registerSchema } from '@/lib/validations';
import { apiSuccess, apiError, handleApiError } from '@/lib/utils';
import { checkRateLimit } from '@/lib/redis';

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
  const { allowed } = await checkRateLimit('global', ip, 5, 60);
  if (!allowed) return apiError('RATE_LIMITED', '操作频繁，请稍后', 429);

  try {
    const body = await request.json();
    const data = registerSchema.parse(body);
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) return apiError('EMAIL_EXISTS', '该邮箱已注册', 409);

    const user = await prisma.user.create({
      data: { email: data.email, passwordHash: await hash(data.password, 12), name: data.name, phone: data.phone || null },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });
    return apiSuccess(user, '注册成功');
  } catch (error) {
    return handleApiError(error);
  }
}
