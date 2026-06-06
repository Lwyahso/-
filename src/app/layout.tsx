// ============================================
// 根布局
// ============================================

import type { Metadata } from 'next';
import Providers from './providers';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: '装机吧 — 在线选购电脑配件与整机',
    template: '%s | 装机吧',
  },
  description: '装机吧在线商城 — 正品保障，一站配齐您的电脑。支持 DIY 装机、兼容性检查、在线支付。',
  keywords: ['装机吧', '电脑配件', 'DIY装机', 'CPU', '显卡', '主板', '在线商城'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
