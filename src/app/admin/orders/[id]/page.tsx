'use client';

// ============================================
// 管理后台 — 订单详情
// ============================================

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Card, Descriptions, Table, Tag, Typography, Spin, Breadcrumb } from 'antd';

const { Title, Text } = Typography;

const statusMap: Record<string, { label: string; color: string }> = {
  PENDING_PAYMENT: { label: '待付款', color: 'orange' },
  PAID: { label: '待发货', color: 'blue' },
  SHIPPED: { label: '已发货', color: 'cyan' },
  COMPLETED: { label: '已完成', color: 'green' },
  CANCELED: { label: '已取消', color: 'default' },
  REFUNDED: { label: '已退款', color: 'purple' },
};

export default function AdminOrderDetailPage() {
  const params = useParams();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/v1/admin/orders/${params.id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) setOrder(data.data);
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) return <Spin style={{ display: 'block', marginTop: 100 }} />;
  if (!order) return <Title level={4}>订单不存在</Title>;

  const addr = order.shippingAddress;
  const statusInfo = statusMap[order.status] || { label: order.status, color: 'default' };

  const columns = [
    { title: '商品', dataIndex: 'productName' },
    { title: '规格', dataIndex: 'skuSpecs', render: (v: any) => Object.values(v || {}).join(' / ') },
    { title: '单价', dataIndex: 'price', render: (v: number) => `¥${Number(v).toFixed(2)}` },
    { title: '数量', dataIndex: 'quantity' },
    { title: '小计', dataIndex: 'totalPrice', render: (v: number) => `¥${Number(v).toFixed(2)}` },
  ];

  return (
    <div>
      <Breadcrumb items={[{ title: <Link href="/admin/orders">订单管理</Link> }, { title: order.orderNo }]} style={{ marginBottom: 16 }} />
      <Card>
        <Tag color={statusInfo.color} style={{ marginBottom: 16, fontSize: 14 }}>{statusInfo.label}</Tag>

        <Descriptions bordered column={{ xs: 1, sm: 2 }} style={{ marginBottom: 24 }}>
          <Descriptions.Item label="订单号">{order.orderNo}</Descriptions.Item>
          <Descriptions.Item label="用户">{order.user?.email} ({order.user?.name})</Descriptions.Item>
          <Descriptions.Item label="收货人">{addr?.receiver}</Descriptions.Item>
          <Descriptions.Item label="电话">{addr?.phone}</Descriptions.Item>
          <Descriptions.Item label="地址" span={2}>{addr?.province} {addr?.city} {addr?.district} {addr?.detail}</Descriptions.Item>
          <Descriptions.Item label="支付金额">¥{Number(order.payAmount).toFixed(2)}</Descriptions.Item>
          <Descriptions.Item label="支付方式">{order.paymentMethod === 'ALIPAY' ? '支付宝' : order.paymentMethod === 'WECHAT' ? '微信支付' : '-'}</Descriptions.Item>
          {order.expressCompany && <Descriptions.Item label="快递">{order.expressCompany} ({order.expressNo})</Descriptions.Item>}
          <Descriptions.Item label="下单时间">{new Date(order.createdAt).toLocaleString('zh-CN')}</Descriptions.Item>
          {order.remark && <Descriptions.Item label="备注" span={2}>{order.remark}</Descriptions.Item>}
        </Descriptions>

        <Title level={5}>商品清单</Title>
        <Table columns={columns} dataSource={order.items || []} rowKey="id" pagination={false} />
      </Card>
    </div>
  );
}
