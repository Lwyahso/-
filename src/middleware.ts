// ============================================
// NextAuth 中间件 — 路由保护
// ============================================

import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth.token;

    // 管理后台路由 — 必须 ADMIN 角色
    if (pathname.startsWith('/admin')) {
      if (!token || token.role !== 'ADMIN') {
        // 非管理员重定向到首页
        return NextResponse.redirect(new URL('/auth/login?error=unauthorized', req.url));
      }
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized({ token, req }) {
        const { pathname } = req.nextUrl;

        // 需要登录的路由
        if (
          pathname.startsWith('/checkout') ||
          pathname.startsWith('/user') ||
          pathname.startsWith('/admin')
        ) {
          return !!token;
        }

        return true;
      },
    },
  }
);

// 匹配需要保护的路由
export const config = {
  matcher: ['/checkout/:path*', '/user/:path*', '/admin/:path*'],
};
