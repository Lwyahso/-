'use client';

// ============================================
// 购物车侧边抽屉 — 快速预览
// ============================================

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Drawer, List, Button, Typography, Space, Empty, Badge } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { useCartStore } from '@/stores/cartStore';

const { Text, Title } = Typography;

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function CartDrawer({ open, onClose }: Props) {
  const router = useRouter();
  const { data: session } = useSession();
  const { items, removeItem, getTotalPrice, setItems } = useCartStore();

  // 登录时从 API 同步
  useEffect(() => {
    if (session?.user && open) {
      fetch('/api/v1/cart')
        .then((r) => r.json())
        .then((data) => {
          if (data.success && data.data) {
            setItems(data.data);
          }
        });
    }
  }, [session, open, setItems]);

  const totalPrice = getTotalPrice();

  return (
    <Drawer
      title={
        <Space>
          <Title level={5} style={{ margin: 0 }}>
            购物车
          </Title>
          <Badge count={items.length} />
        </Space>
      }
      placement="right"
      open={open}
      onClose={onClose}
      footer={
        items.length > 0 ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <Text>合计：</Text>
              <Text strong style={{ fontSize: 18, color: '#ff4d4f' }}>
                ¥{totalPrice.toFixed(2)}
              </Text>
            </div>
            <Button
              type="primary"
              size="large"
              onClick={() => {
                onClose();
                router.push('/cart');
              }}
            >
              去购物车结算
            </Button>
          </div>
        ) : null
      }
      footerStyle={{ borderTop: '1px solid #f0f0f0' }}
    >
      {items.length === 0 ? (
        <Empty description="购物车是空的" />
      ) : (
        <List
          dataSource={items}
          renderItem={(item) => (
            <List.Item
              actions={[
                <Button
                  key="delete"
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => removeItem(item.skuId)}
                />,
              ]}
            >
              <List.Item.Meta
                avatar={
                  <div
                    style={{
                      width: 60,
                      height: 60,
                      background: item.mainImage
                        ? `url(${item.mainImage}) center/cover no-repeat`
                        : '#f0f0f0',
                      borderRadius: 4,
                    }}
                  />
                }
                title={
                  <Text ellipsis style={{ maxWidth: 200 }}>
                    {item.productName}
                  </Text>
                }
                description={
                  <div>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {Object.values(item.specs).join(' / ')}
                    </Text>
                    <br />
                    <Space>
                      <Text strong style={{ color: '#ff4d4f' }}>
                        ¥{item.price.toFixed(2)}
                      </Text>
                      <Text type="secondary">×{item.quantity}</Text>
                    </Space>
                  </div>
                }
              />
            </List.Item>
          )}
        />
      )}
    </Drawer>
  );
}
