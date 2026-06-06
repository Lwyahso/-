'use client';

// ============================================
// 购物车页面
// ============================================

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Card,
  Table,
  Button,
  InputNumber,
  Checkbox,
  Typography,
  Space,
  Empty,
  Popconfirm,
  Breadcrumb,
  message,
} from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { useCartStore } from '@/stores/cartStore';
import type { CartItemDisplay } from '@/types';

const { Title, Text } = Typography;

export default function CartPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const {
    items,
    setItems,
    updateQuantity,
    toggleSelected,
    toggleAllSelected,
    removeItem,
    removeSelected,
    getSelectedItems,
    getTotalPrice,
  } = useCartStore();

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // 登录时同步购物车
  useEffect(() => {
    if (session?.user) {
      fetch('/api/v1/cart')
        .then((r) => r.json())
        .then((data) => {
          if (data.success && data.data) {
            setItems(data.data);
          }
        });
    }
  }, [session, setItems]);

  const allSelected = items.length > 0 && items.every((i) => i.selected);
  const selectedItems = getSelectedItems();
  const totalPrice = getTotalPrice();

  const handleCheckout = () => {
    if (selectedItems.length === 0) {
      message.warning('请选择要结算的商品');
      return;
    }
    if (!session?.user) {
      message.info('请先登录');
      router.push('/auth/login?callbackUrl=/cart');
      return;
    }
    router.push('/checkout');
  };

  const columns = [
    {
      title: (
        <Checkbox
          checked={allSelected}
          onChange={(e) => toggleAllSelected(e.target.checked)}
        />
      ),
      width: 50,
      render: (_: any, record: CartItemDisplay) => (
        <Checkbox
          checked={record.selected}
          onChange={() => toggleSelected(record.skuId)}
        />
      ),
    },
    {
      title: '商品信息',
      render: (_: any, record: CartItemDisplay) => (
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div
            style={{
              width: 80,
              height: 80,
              background: record.mainImage
                ? `url(${record.mainImage}) center/cover no-repeat`
                : '#f0f0f0',
              borderRadius: 4,
              flexShrink: 0,
            }}
          />
          <div>
            <Link href={`/product/${record.productSlug}`}>
              <Text strong>{record.productName}</Text>
            </Link>
            <br />
            <Text type="secondary" style={{ fontSize: 12 }}>
              {Object.values(record.specs).join(' / ')}
            </Text>
          </div>
        </div>
      ),
    },
    {
      title: '单价',
      width: 120,
      render: (_: any, record: CartItemDisplay) => (
        <Text strong style={{ color: '#ff4d4f' }}>
          ¥{record.price.toFixed(2)}
        </Text>
      ),
    },
    {
      title: '数量',
      width: 120,
      render: (_: any, record: CartItemDisplay) => (
        <InputNumber
          min={1}
          max={record.stock}
          value={record.quantity}
          onChange={(v) => {
            if (v) updateQuantity(record.skuId, v);
            // 同步到 API
            if (session?.user) {
              fetch(`/api/v1/cart/items/${record.skuId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ quantity: v }),
              });
            }
          }}
        />
      ),
    },
    {
      title: '小计',
      width: 120,
      render: (_: any, record: CartItemDisplay) => (
        <Text strong style={{ color: '#ff4d4f' }}>
          ¥{(record.price * record.quantity).toFixed(2)}
        </Text>
      ),
    },
    {
      title: '操作',
      width: 80,
      render: (_: any, record: CartItemDisplay) => (
        <Popconfirm
          title="确定删除该商品？"
          onConfirm={() => {
            removeItem(record.skuId);
            if (session?.user) {
              fetch(`/api/v1/cart/items/${record.skuId}`, { method: 'DELETE' });
            }
          }}
        >
          <Button type="text" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    },
  ];

  if (!mounted) return null;

  return (
    <div className="page-container">
      <Breadcrumb
        items={[{ title: <Link href="/">首页</Link> }, { title: '购物车' }]}
        style={{ marginBottom: 16 }}
      />

      <Card>
        <Title level={4}>我的购物车</Title>

        {items.length === 0 ? (
          <Empty description="购物车是空的">
            <Link href="/products">
              <Button type="primary">去逛逛</Button>
            </Link>
          </Empty>
        ) : (
          <>
            <Table
              columns={columns}
              dataSource={items}
              rowKey={(record) => record.skuId}
              pagination={false}
              scroll={{ x: 800 }}
            />

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 24,
                paddingTop: 16,
                borderTop: '1px solid #f0f0f0',
              }}
            >
              <Space>
                <Button
                  danger
                  onClick={() => {
                    removeSelected();
                    if (session?.user) {
                      selectedItems.forEach((item) => {
                        fetch(`/api/v1/cart/items/${item.skuId}`, { method: 'DELETE' });
                      });
                    }
                  }}
                  disabled={selectedItems.length === 0}
                >
                  删除选中
                </Button>
              </Space>

              <div style={{ textAlign: 'right' }}>
                <Text>
                  已选 <Text strong>{selectedItems.length}</Text> 件，合计：
                </Text>
                <Text strong style={{ fontSize: 24, color: '#ff4d4f', marginLeft: 8 }}>
                  ¥{totalPrice.toFixed(2)}
                </Text>
                <br />
                <Button
                  type="primary"
                  size="large"
                  onClick={handleCheckout}
                  disabled={selectedItems.length === 0}
                  style={{ marginTop: 8 }}
                >
                  去结算
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
