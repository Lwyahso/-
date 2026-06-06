'use client';

// ============================================
// 订单详情 — 5分钟倒计时 + 条件操作
// ============================================

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Card, Typography, Descriptions, Table, Tag, Button, Space, Spin, Breadcrumb, message, Popconfirm } from 'antd';
import type { OrderInfo } from '@/types';

const { Title, Text } = Typography;

const statusMap: Record<string, { label: string; color: string }> = {
  PENDING_PAYMENT: { label: '待付款', color: 'orange' },
  PAID: { label: '待发货', color: 'blue' },
  SHIPPED: { label: '已发货', color: 'cyan' },
  COMPLETED: { label: '已完成', color: 'green' },
  CANCELED: { label: '已取消', color: 'default' },
  REFUNDED: { label: '已退款', color: 'purple' },
};

function getCountdown(createdAt: string): { text: string; expired: boolean } {
  const created = new Date(createdAt).getTime();
  const deadline = created + 5 * 60 * 1000;
  const remaining = deadline - Date.now();
  if (remaining <= 0) return { text: '已超时', expired: true };
  const m = Math.floor(remaining / 60000);
  const s = Math.floor((remaining % 60000) / 1000);
  return { text: `${m}分${s}秒`, expired: false };
}

export default function OrderDetailPage() {
  const params = useParams();
  const [order, setOrder] = useState<OrderInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchOrder = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/orders/${params.id}`);
      const data = await res.json();
      if (data.success) setOrder(data.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchOrder(); }, [params.id]);

  const handleCancel = async () => {
    const res = await fetch(`/api/v1/orders/${params.id}/cancel`, { method: 'POST' });
    const data = await res.json();
    if (data.success) { message.success('已取消'); fetchOrder(); }
    else message.error(data.error?.message);
  };

  const handlePay = async () => {
    const res = await fetch(`/api/v1/orders/${params.id}/pay`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method: 'ALIPAY' }),
    });
    const data = await res.json();
    if (data.success) {
      if (data.data?.autoPaid) { message.success('支付成功'); fetchOrder(); }
      else if (data.data?.payUrl) window.open(data.data.payUrl, '_blank');
    }
  };

  const handleConfirm = async () => {
    await fetch(`/api/v1/orders/${params.id}/confirm`, { method: 'POST' });
    message.success('已确认收货');
    fetchOrder();
  };

  const handleRebuy = async () => {
    const res = await fetch(`/api/v1/orders/${params.id}/rebuy`, { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      const { useCartStore } = await import('@/stores/cartStore');
      for (const item of (order?.items || [])) {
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

  const handleDelete = async () => {
    await fetch(`/api/v1/orders/${params.id}/delete`, { method: 'POST' });
    message.success('已删除');
    window.location.href = '/user/orders';
  };

  if (loading) return <Spin style={{ display: 'block', marginTop: 100 }} />;
  if (!order) return <Card><Title level={4}>订单不存在</Title><Link href="/user/orders">返回</Link></Card>;

  const statusInfo = statusMap[order.status] || { label: order.status, color: 'default' };
  const addr = order.shippingAddress;
  const isPending = order.status === 'PENDING_PAYMENT';
  const cd = isPending ? getCountdown(order.createdAt) : null;
  const expired = cd?.expired ?? true;

  const itemColumns = [
    {
      title: '商品',
      render: (_: any, record: any) => (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ width: 48, height: 48, background: '#f0f0f0', borderRadius: 4 }} />
          <div>
            <Text>{record.productName}</Text>
            <br />
            <Text type="secondary" style={{ fontSize: 12 }}>
              {Object.values(record.skuSpecs || {}).join(' / ')}
            </Text>
          </div>
        </div>
      ),
    },
    { title: '单价', dataIndex: 'price', render: (v: number) => `¥${Number(v).toFixed(2)}` },
    { title: '数量', dataIndex: 'quantity' },
    {
      title: '小计', dataIndex: 'totalPrice',
      render: (v: number) => <Text strong style={{ color: '#ff4d4f' }}>¥{Number(v).toFixed(2)}</Text>,
    },
  ];

  return (
    <Card
      title={
        <Breadcrumb items={[{ title: <Link href="/user/orders">我的订单</Link> }, { title: order.orderNo }]} />
      }
      extra={
        <Space>
          {isPending && !expired && (
            <>
              <Button type="primary" onClick={handlePay}>立即付款</Button>
              <Popconfirm title="确定取消?" onConfirm={handleCancel}>
                <Button danger>取消</Button>
              </Popconfirm>
            </>
          )}
          {isPending && expired && (
            <Button onClick={handleRebuy}>再次购买</Button>
          )}
          {order.status === 'SHIPPED' && (
            <Button type="primary" onClick={handleConfirm}>确认收货</Button>
          )}
          {(isPending && expired) || order.status === 'CANCELED' || order.status === 'COMPLETED' ? (
            <Popconfirm title="确定删除?" onConfirm={handleDelete}>
              <Button danger>删除</Button>
            </Popconfirm>
          ) : null}
        </Space>
      }
    >
      <Space style={{ marginBottom: 16 }}>
        <Tag color={statusInfo.color} style={{ fontSize: 14 }}>{statusInfo.label}</Tag>
        {cd && !cd.expired && <Text type="danger" strong>剩余 {cd.text} 自动关闭</Text>}
        {cd && cd.expired && <Text type="secondary">支付已超时</Text>}
      </Space>

      <Descriptions bordered column={{ xs: 1, sm: 2 }} style={{ marginBottom: 24 }}>
        <Descriptions.Item label="订单号">{order.orderNo}</Descriptions.Item>
        <Descriptions.Item label="下单时间">{new Date(order.createdAt).toLocaleString('zh-CN')}</Descriptions.Item>
        <Descriptions.Item label="收货人">{addr?.receiver}</Descriptions.Item>
        <Descriptions.Item label="电话">{addr?.phone}</Descriptions.Item>
        <Descriptions.Item label="地址" span={2}>{addr?.province} {addr?.city} {addr?.district} {addr?.detail}</Descriptions.Item>
        <Descriptions.Item label="金额">¥{Number(order.payAmount).toFixed(2)}</Descriptions.Item>
        <Descriptions.Item label="支付方式">{order.paymentMethod === 'ALIPAY' ? '支付宝' : order.paymentMethod === 'WECHAT' ? '微信' : '-'}</Descriptions.Item>
        {order.expressCompany && <Descriptions.Item label="快递">{order.expressCompany} ({order.expressNo})</Descriptions.Item>}
        {order.remark && <Descriptions.Item label="备注" span={2}>{order.remark}</Descriptions.Item>}
      </Descriptions>

      <Title level={5}>商品清单</Title>
      <Table
        columns={itemColumns} dataSource={order.items || []} rowKey="id" pagination={false}
        summary={() => (
          <Table.Summary.Row>
            <Table.Summary.Cell index={0} colSpan={3} align="right"><Text strong>合计：</Text></Table.Summary.Cell>
            <Table.Summary.Cell index={1}>
              <Text strong style={{ color: '#ff4d4f', fontSize: 16 }}>¥{Number(order.payAmount).toFixed(2)}</Text>
            </Table.Summary.Cell>
          </Table.Summary.Row>
        )}
      />
    </Card>
  );
}
