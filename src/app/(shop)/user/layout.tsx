'use client';

// ============================================
// 用户中心布局 — 侧边导航
// ============================================

import React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Layout, Menu, Typography } from 'antd';
import {
  UserOutlined,
  OrderedListOutlined,
  HomeOutlined,
  LockOutlined,
} from '@ant-design/icons';
import { useSession } from 'next-auth/react';

const { Sider, Content } = Layout;
const { Title } = Typography;

const menuItems = [
  { key: '/user/profile', icon: <UserOutlined />, label: '个人信息' },
  { key: '/user/orders', icon: <OrderedListOutlined />, label: '我的订单' },
  { key: '/user/addresses', icon: <HomeOutlined />, label: '收货地址' },
  { key: '/user/password', icon: <LockOutlined />, label: '修改密码' },
];

export default function UserLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();

  const selectedKey = menuItems.find(
    (item) => pathname === item.key || pathname.startsWith(item.key + '/')
  )?.key || '/user/profile';

  return (
    <div className="page-container">
      <Title level={4} style={{ marginBottom: 24 }}>
        用户中心
      </Title>
      <Layout style={{ background: 'transparent' }}>
        <Sider
          width={200}
          style={{
            background: '#fff',
            borderRadius: 8,
            marginRight: 24,
          }}
          breakpoint="md"
          collapsedWidth={0}
        >
          <div style={{ padding: '16px', borderBottom: '1px solid #f0f0f0' }}>
            <Title level={5} style={{ margin: 0 }}>
              {session?.user?.name || '用户'}
            </Title>
          </div>
          <Menu
            mode="inline"
            selectedKeys={[selectedKey]}
            items={menuItems}
            onClick={({ key }) => router.push(key)}
            style={{ border: 'none' }}
          />
        </Sider>
        <Content style={{ minHeight: 400 }}>{children}</Content>
      </Layout>
    </div>
  );
}
