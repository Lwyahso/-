'use client';

// ============================================
// 管理后台 — 订单管理
// ============================================

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Table, Tag, Typography, Select, Input, Row, Col, Button, Modal, Form, message } from 'antd';
import { SearchOutlined } from '@ant-design/icons';

const { Title } = Typography;

const statusMap: Record<string, { label: string; color: string }> = {
  PENDING_PAYMENT: { label: '待付款', color: 'orange' },
  PAID: { label: '待发货', color: 'blue' },
  SHIPPED: { label: '已发货', color: 'cyan' },
  COMPLETED: { label: '已完成', color: 'green' },
  CANCELED: { label: '已取消', color: 'default' },
  REFUNDED: { label: '已退款', color: 'purple' },
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [keyword, setKeyword] = useState('');
  const [shipModalOpen, setShipModalOpen] = useState(false);
  const [shippingOrder, setShippingOrder] = useState<any>(null);
  const [form] = Form.useForm();

  const fetchOrders = async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: '10' });
    if (status) params.set('status', status);
    if (keyword) params.set('keyword', keyword);
    const res = await fetch(`/api/v1/admin/orders?${params}`);
    const data = await res.json();
    if (data.success) {
      setOrders(data.data);
      setTotal(data.pagination?.total || 0);
    }
    setLoading(false);
  };

  useEffect(() => { fetchOrders(); }, [page, status]);

  const handleShip = async (values: any) => {
    if (!shippingOrder) return;
    const res = await fetch(`/api/v1/admin/orders/${shippingOrder.id}/ship`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (data.success) {
      message.success('发货成功');
      setShipModalOpen(false);
      setShippingOrder(null);
      fetchOrders();
    } else {
      message.error(data.error?.message || '发货失败');
    }
  };

  const columns = [
    { title: '订单号', dataIndex: 'orderNo', width: 200, render: (v: string, r: any) => <Link href={`/admin/orders/${r.id}`}>{v}</Link> },
    { title: '用户', render: (_: any, r: any) => r.user?.email || '-' },
    {
      title: '金额',
      dataIndex: 'payAmount',
      render: (v: number) => `¥${Number(v).toFixed(2)}`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: (s: string) => {
        const info = statusMap[s] || { label: s, color: 'default' };
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: '商品',
      render: (_: any, r: any) => r.items?.map((i: any) => `${i.productName}×${i.quantity}`).join(', '),
      ellipsis: true,
    },
    {
      title: '时间',
      dataIndex: 'createdAt',
      render: (v: string) => new Date(v).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      render: (_: any, r: any) => (
        r.status === 'PAID' ? (
          <Button
            size="small"
            type="primary"
            onClick={() => { setShippingOrder(r); form.resetFields(); setShipModalOpen(true); }}
          >
            发货
          </Button>
        ) : null
      ),
    },
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>订单管理</Title>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}>
          <Input
            placeholder="搜索订单号/用户邮箱"
            prefix={<SearchOutlined />}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onPressEnter={() => { setPage(1); fetchOrders(); }}
          />
        </Col>
        <Col span={4}>
          <Select
            style={{ width: '100%' }}
            placeholder="订单状态"
            allowClear
            value={status || undefined}
            onChange={(v) => { setStatus(v || ''); setPage(1); }}
            options={Object.entries(statusMap).map(([k, v]) => ({ value: k, label: v.label }))}
          />
        </Col>
      </Row>

      <Table
        columns={columns}
        dataSource={orders}
        rowKey="id"
        loading={loading}
        pagination={{ current: page, total, pageSize: 10, onChange: (p) => setPage(p) }}
        scroll={{ x: 1000 }}
      />

      <Modal
        title="发货"
        open={shipModalOpen}
        onCancel={() => { setShipModalOpen(false); setShippingOrder(null); }}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleShip}>
          <Form.Item name="expressCompany" label="快递公司" rules={[{ required: true }]}>
            <Input placeholder="如：顺丰速运" />
          </Form.Item>
          <Form.Item name="expressNo" label="快递单号" rules={[{ required: true }]}>
            <Input placeholder="请输入快递单号" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block>确认发货</Button>
        </Form>
      </Modal>
    </div>
  );
}
