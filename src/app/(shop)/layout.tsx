// ============================================
// 前台商城布局 — Header + Content + Footer
// ============================================

import Header from '@/components/shop/Header';
import Footer from '@/components/shop/Footer';

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />
      <main style={{ flex: 1, background: '#f5f5f5' }} className="page-enter">{children}</main>
      <Footer />
    </div>
  );
}
