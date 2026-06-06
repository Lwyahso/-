'use client';

// ============================================
// 前台公共 Header
// ============================================

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Layout,
  Menu,
  Input,
  Button,
  Badge,
  Dropdown,
  Space,
  Avatar,
  Drawer,
} from 'antd';
import {
  ShoppingCartOutlined,
  UserOutlined,
  SearchOutlined,
  LogoutOutlined,
  OrderedListOutlined,
  HomeOutlined,
  LaptopOutlined,
  SettingOutlined,
  MenuOutlined,
} from '@ant-design/icons';
import { useSession, signOut } from 'next-auth/react';
import { useCartStore } from '@/stores/cartStore';

const { Header: AntHeader } = Layout;

export default function Header() {
  const { data: session } = useSession();
  const router = useRouter();
  const cartCount = useCartStore((s) => s.itemCount);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const userMenuItems = [
    { key: 'profile', icon: <UserOutlined />, label: '个人中心' },
    { key: 'orders', icon: <OrderedListOutlined />, label: '我的订单' },
    { key: 'addresses', icon: <HomeOutlined />, label: '收货地址' },
    { type: 'divider' as const },
    ...(session?.user?.role === 'ADMIN'
      ? [{ key: 'admin', icon: <SettingOutlined />, label: '管理后台' }]
      : []),
    { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', danger: true },
  ];

  const handleUserMenuClick = ({ key }: { key: string }) => {
    switch (key) {
      case 'profile':
        router.push('/user/profile');
        break;
      case 'orders':
        router.push('/user/orders');
        break;
      case 'addresses':
        router.push('/user/addresses');
        break;
      case 'admin':
        router.push('/admin');
        break;
      case 'logout':
        signOut({ callbackUrl: '/' });
        break;
    }
  };

  return (
    <AntHeader
      style={{
        background: '#001529',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}
    >
      {/* Logo */}
      <Link href="/" style={{ display: 'flex', alignItems: 'center', marginRight: 40 }}>
        <LaptopOutlined style={{ fontSize: 28, color: '#1677ff' }} />
        <span style={{ color: '#fff', fontSize: 20, fontWeight: 700, marginLeft: 8 }}>
          装机吧
        </span>
      </Link>

      {/* 搜索栏 — 桌面端 */}
      <div className="hide-mobile" style={{ flex: 1, maxWidth: 480 }}>
        <Input.Search
          placeholder="搜索商品..."
          allowClear
          enterButton={<SearchOutlined />}
          size="large"
          onSearch={(value) => {
            if (value.trim()) {
              router.push(`/products?keyword=${encodeURIComponent(value.trim())}`);
            }
          }}
        />
      </div>

      {/* 右侧操作 */}
      <Space size="large">
        {/* 购物车 */}
        <Badge count={mounted ? cartCount : 0} size="small">
          <Button
            type="text"
            icon={<ShoppingCartOutlined style={{ fontSize: 22, color: '#fff' }} />}
            onClick={() => router.push('/cart')}
          />
        </Badge>

        {/* 用户 */}
        {session?.user ? (
          <Dropdown
            menu={{ items: userMenuItems, onClick: handleUserMenuClick }}
            placement="bottomRight"
          >
            <Space style={{ cursor: 'pointer', color: '#fff' }}>
              <Avatar size="small" icon={<UserOutlined />} />
              <span className="hide-mobile">{session.user.name}</span>
            </Space>
          </Dropdown>
        ) : (
          <Space>
            <Button type="link" style={{ color: '#fff' }} onClick={() => router.push('/auth/login')}>
              登录
            </Button>
            <Button type="primary" ghost onClick={() => router.push('/auth/register')}>
              注册
            </Button>
          </Space>
        )}

        {/* 移动端菜单按钮 */}
        <Button
          type="text"
          icon={<MenuOutlined style={{ color: '#fff' }} />}
          className="hide-desktop"
          onClick={() => setMobileMenuOpen(true)}
        />
      </Space>

      {/* 手机端抽屉菜单 */}
      <Drawer
        title="导航菜单"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        placement="right"
      >
        <Input.Search
          placeholder="搜索商品..."
          allowClear
          onSearch={(value) => {
            if (value.trim()) {
              router.push(`/products?keyword=${encodeURIComponent(value.trim())}`);
              setMobileMenuOpen(false);
            }
          }}
          style={{ marginBottom: 16 }}
        />
      </Drawer>
    </AntHeader>
  );
}
