'use client';

// ============================================
// 我的订单列表 — 5分钟倒计时 + 条件按钮
// ============================================

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Card, Tabs, Table, Tag, Button, Typography, Space, Empty, Spin, message, Popconfirm } from 'antd';
import type { OrderInfo } from '@/types';

const { Text } = Typography;

const statusMap: Record<string, { label: string; color: string }> = {
  PENDING_PAYMENT: { label: '待付款', color: 'orange' },
  PAID: { label: '待发货', color: 'blue' },
  SHIPPED: { label: '已发货', color: 'cyan' },
  COMPLETED: { label: '已完成', color: 'green' },
  CANCELED: { label: '已取消', color: 'default' },
  REFUNDED: { label: '已退款', color: 'purple' },
};

// 计算倒计时文本
function getCountdown(createdAt: string): { text: string; expired: boolean; urgent: boolean } {
  const created = new Date(createdAt).getTime();
  const deadline = created + 5 * 60 * 1000;
  const now = Date.now();
  const remaining = deadline - now;
  if (remaining <= 0) return { text: '已超时', expired: true, urgent: false };
  const m = Math.floor(remaining / 60000);
  const s = Math.floor((remaining % 60000) / 1000);
  return { text: `${m}分${s}秒`, expired: false, urgent: remaining < 60000 };
}

export default function OrderListPage() {
  const [orders, setOrders] = useState<OrderInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('');
  const [, setTick] = useState(0); // 强制刷新倒计时

  // 每秒刷新倒计时
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchOrders = useCallback(async (status?: string) => {
    setLoading(true);
    try {
      const url = status ? `/api/v1/orders?status=${status}&pageSize=50` : '/api/v1/orders?pageSize=50';
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && data.data) setOrders(data.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchOrders(activeTab || undefined); }, [activeTab, fetchOrders]);

  const handleCancel = async (orderId: string) => {
    const res = await fetch(`/api/v1/orders/${orderId}/cancel`, { method: 'POST' });
    const data = await res.json();
    if (data.success) { message.success('已取消'); fetchOrders(activeTab || undefined); }
    else message.error(data.error?.message || '取消失败');
  };

  const handlePay = async (orderId: string) => {
    const res = await fetch(`/api/v1/orders/${orderId}/pay`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method: 'ALIPAY' }),
    });
    const data = await res.json();
    if (data.success) {
      if (data.data?.autoPaid) { message.success('支付成功'); fetchOrders(activeTab || undefined); }
      else if (data.data?.payUrl) window.open(data.data.payUrl, '_blank');
    } else message.error(data.error?.message || '支付失败');
  };

  const handleConfirm = async (orderId: string) => {
    await fetch(`/api/v1/orders/${orderId}/confirm`, { method: 'POST' });
    message.success('已确认收货');
    fetchOrders(activeTab || undefined);
  };

  const handleRebuy = async (orderId: string, orderItems: any[]) => {
    const res = await fetch(`/api/v1/orders/${orderId}/rebuy`, { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      // 同步到 Zustand 本地购物车
      const { useCartStore } = await import('@/stores/cartStore');
      for (const item of orderItems) {
        useCartStore.getState().addItem({
          skuId: item.skuId,
          productId: item.productId,
          productName: item.productName,
          productSlug: '',
          mainImage: item.productImage,
          specs: item.skuSpecs || {},
          price: Number(item.price),
          quantity: item.quantity,
          stock: 99,
          selected: true,
        });
      }
      message.success('已加入购物车');
    } else {
      message.error(data.error?.message || '加入失败');
    }
  };

  const handleDelete = async (orderId: string) => {
    await fetch(`/api/v1/orders/${orderId}/delete`, { method: 'POST' });
    message.success('已删除');
    fetchOrders(activeTab || undefined);
  };

  const columns = [
    {
      title: '订单号', dataIndex: 'orderNo', width: 180,
      render: (text: string, record: OrderInfo) => <Link href={`/user/orders/${record.id}`}>{text}</Link>,
    },
    {
      title: '商品',
      render: (_: any, record: OrderInfo) => (
        <div>
          {record.items?.slice(0, 2).map((item) => (
            <div key={item.id} style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
              <div style={{ width: 40, height: 40, background: '#f0f0f0', borderRadius: 4 }} />
              <div>
                <Text>{item.productName}</Text>
                <Text type="secondary">×{item.quantity}</Text>
              </div>
            </div>
          ))}
          {record.items && record.items.length > 2 && <Text type="secondary">...共{record.items.length}件</Text>}
        </div>
      ),
    },
    {
      title: '金额', dataIndex: 'payAmount', width: 110,
      render: (v: number) => <Text strong style={{ color: '#ff4d4f' }}>¥{Number(v).toFixed(2)}</Text>,
    },
    {
      title: '状态', dataIndex: 'status', width: 100,
      render: (status: string, record: OrderInfo) => {
        const s = statusMap[status] || { label: status, color: 'default' };
        const cd = status === 'PENDING_PAYMENT' ? getCountdown(record.createdAt) : null;
        return (
          <Space direction="vertical" size={0}>
            <Tag color={s.color}>{s.label}</Tag>
            {cd && !cd.expired && (
              <Text type="danger" style={{ fontSize: 11 }} className={cd.urgent ? 'countdown-urgent' : ''}>
                剩余 {cd.text}
              </Text>
            )}
            {cd && cd.expired && <Text type="secondary" style={{ fontSize: 11 }}>已超时</Text>}
          </Space>
        );
      },
    },
    {
      title: '时间', dataIndex: 'createdAt', width: 150,
      render: (v: string) => new Date(v).toLocaleString('zh-CN'),
    },
    {
      title: '操作', width: 220,
      render: (_: any, record: OrderInfo) => {
        const isPending = record.status === 'PENDING_PAYMENT';
        const cd = isPending ? getCountdown(record.createdAt) : null;
        const expired = cd?.expired ?? true;

        return (
          <Space size="small" wrap>
            <Link href={`/user/orders/${record.id}`}><Button size="small">详情</Button></Link>

            {isPending && !expired && (
              <>
                <Button size="small" type="primary" onClick={() => handlePay(record.id)}>付款</Button>
                <Popconfirm title="确定取消?" onConfirm={() => handleCancel(record.id)}>
                  <Button size="small" danger>取消</Button>
                </Popconfirm>
              </>
            )}

            {isPending && expired && (
              <Button size="small" onClick={() => handleRebuy(record.id, record.items || [])}>再次购买</Button>
            )}

            {record.status === 'SHIPPED' && (
              <Button size="small" type="primary" onClick={() => handleConfirm(record.id)}>收货</Button>
            )}

            {(isPending && expired) || record.status === 'CANCELED' || record.status === 'COMPLETED' ? (
              <Popconfirm title="确定删除?" onConfirm={() => handleDelete(record.id)}>
                <Button size="small" danger>删除</Button>
              </Popconfirm>
            ) : null}
          </Space>
        );
      },
    },
  ];

  return (
    <Card title="我的订单">
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          { key: '', label: '全部' },
          { key: 'PENDING_PAYMENT', label: '待付款' },
          { key: 'PAID', label: '待发货' },
          { key: 'SHIPPED', label: '已发货' },
          { key: 'COMPLETED', label: '已完成' },
        ]}
      />
      <Spin spinning={loading}>
        {orders.length > 0 ? (
          <Table columns={columns} dataSource={orders} rowKey="id" pagination={false} scroll={{ x: 1000 }} />
        ) : (
          !loading && <Empty description="暂无订单" />
        )}
      </Spin>
    </Card>
  );
}
