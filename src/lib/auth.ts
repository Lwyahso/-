// NextAuth v4 — Credentials + JWT + Token 指纹
import NextAuth, { AuthOptions, getServerSession } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { compare } from 'bcryptjs';
import { createHash } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { checkRateLimit } from '@/lib/redis';
import type { UserRole } from '@/types';

declare module 'next-auth' {
  interface User { id: string; role: UserRole; }
  interface Session { user: { id: string; email: string; name: string; role: UserRole; }; }
}

declare module 'next-auth/jwt' {
  interface JWT { id: string; role: UserRole; fp: string; }
}

function md5(s: string) { return createHash('md5').update(s).digest('hex'); }
function makeFp(ip: string, ua: string) { return md5(ip + '|' + ua + '|salt').substring(0, 16); }

let savedFp: string | null = null;
export function getSavedFp() { return savedFp; }

export const authOptions: AuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }, // 客户端已 hash
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) throw new Error('请输入邮箱和密码');

        // 获取客户端 IP（用于限流 + 指纹）
        const ip = (req as any)?.headers?.['x-forwarded-for']?.split(',')[0]?.trim()
          || (req as any)?.headers?.['x-real-ip']
          || (req as any)?.socket?.remoteAddress
          || '127.0.0.1';

        // 登录限流：1分钟5次
        const { allowed } = await checkRateLimit('login', ip, 5, 60);
        if (!allowed) throw new Error('操作频繁，请1分钟后再试');

        const user = await prisma.user.findUnique({ where: { email: credentials.email } });
        if (!user) throw new Error('邮箱或密码错误');
        if (user.status === 'DISABLED') throw new Error('账号已被禁用');

        const isValid = await compare(credentials.password, user.passwordHash);
        if (!isValid) throw new Error('邮箱或密码错误');

        // 生成 Token 指纹（IP + UA）
        const ua = (req as any)?.headers?.['user-agent'] || '';
        savedFp = makeFp(ip, ua);

        return { id: user.id, email: user.email, name: user.name, role: user.role };
      },
    }),
  ],
  session: { strategy: 'jwt', maxAge: 24 * 60 * 60 }, // 24小时
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.fp = savedFp || '';
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        (session as any).fp = token.fp;
      }
      return session;
    },
  },
  pages: { signIn: '/auth/login', error: '/auth/login' },
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };

export async function getServerAuthSession() { return getServerSession(authOptions); }

export async function getServerAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== 'ADMIN') return null;
  return session;
}

/** 校验 Token 指纹是否匹配当前请求 */
export function verifyFingerprint(token: any, req: { headers: Headers }): boolean {
  if (!token?.fp) return false;
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || req.headers.get('x-real-ip') || '127.0.0.1';
  const ua = req.headers.get('user-agent') || '';
  return token.fp === makeFp(ip, ua);
}
