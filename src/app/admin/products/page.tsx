'use client';

// ============================================
// 管理后台 — 商品管理
// ============================================

import React, { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Space,
  Tag,
  Input,
  Select,
  Row,
  Col,
  Typography,
  Modal,
  Form,
  InputNumber,
  Switch,
  Popconfirm,
  message,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined } from '@ant-design/icons';

const { Title } = Typography;

const statusOptions = [
  { value: '', label: '全部状态' },
  { value: 'DRAFT', label: '草稿' },
  { value: 'PUBLISHED', label: '已上架' },
  { value: 'ARCHIVED', label: '已下架' },
];

const statusMap: Record<string, { label: string; color: string }> = {
  DRAFT: { label: '草稿', color: 'default' },
  PUBLISHED: { label: '已上架', color: 'green' },
  ARCHIVED: { label: '已下架', color: 'red' },
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [form] = Form.useForm();
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: '10' });
      if (keyword) params.set('keyword', keyword);
      if (status) params.set('status', status);
      const res = await fetch(`/api/v1/admin/products?${params}`);
      const data = await res.json();
      if (data.success) {
        setProducts(data.data);
        setTotal(data.pagination?.total || 0);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchOptions = async () => {
    const [catRes, brandRes] = await Promise.all([
      fetch('/api/v1/admin/categories'),
      fetch('/api/v1/admin/brands'),
    ]);
    const cats = await catRes.json();
    const brands = await brandRes.json();
    if (cats.data) setCategories(cats.data);
    if (brands.data) setBrands(brands.data);
  };

  useEffect(() => { fetchProducts(); }, [page, status]);
  useEffect(() => { fetchOptions(); }, []);

  const handleSave = async (values: any) => {
    try {
      const url = editingProduct
        ? `/api/v1/admin/products/${editingProduct.id}`
        : '/api/v1/admin/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (data.success) {
        message.success(editingProduct ? '已更新' : '已创建');
        setModalOpen(false);
        form.resetFields();
        setEditingProduct(null);
        fetchProducts();
      } else {
        message.error(data.error?.message || '保存失败');
      }
    } catch {
      message.error('保存失败');
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/v1/admin/products/${id}`, { method: 'DELETE' });
    message.success('已删除');
    fetchProducts();
  };

  const columns = [
    { title: '商品名称', dataIndex: 'name', ellipsis: true },
    {
      title: '分类',
      dataIndex: ['category', 'name'],
      width: 100,
    },
    {
      title: '品牌',
      dataIndex: ['brand', 'name'],
      width: 80,
    },
    {
      title: '最低价',
      width: 100,
      render: (_: any, record: any) => {
        const prices = record.skus?.map((s: any) => Number(s.price)) || [];
        return prices.length ? `¥${Math.min(...prices).toFixed(2)}` : '-';
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (s: string) => {
        const info = statusMap[s] || { label: s, color: 'default' };
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: '操作',
      width: 160,
      render: (_: any, record: any) => (
        <Space size="small">
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => {
              setEditingProduct(record);
              form.setFieldsValue(record);
              setModalOpen(true);
            }}
          />
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>商品管理</Title>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditingProduct(null);
            form.resetFields();
            setModalOpen(true);
          }}
        >
          新增商品
        </Button>
      </Row>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}>
          <Input
            placeholder="搜索商品名称"
            prefix={<SearchOutlined />}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onPressEnter={() => { setPage(1); fetchProducts(); }}
          />
        </Col>
        <Col span={4}>
          <Select
            style={{ width: '100%' }}
            options={statusOptions}
            value={status}
            onChange={(v) => { setStatus(v); setPage(1); }}
          />
        </Col>
      </Row>

      <Table
        columns={columns}
        dataSource={products}
        rowKey="id"
        loading={loading}
        pagination={{
          current: page,
          total,
          pageSize: 10,
          onChange: (p) => setPage(p),
        }}
      />

      <Modal
        title={editingProduct ? '编辑商品' : '新增商品'}
        open={modalOpen}
        onCancel={() => { setModalOpen(false); setEditingProduct(null); }}
        footer={null}
        width={640}
        destroyOnClose
      >
        <Form layout="vertical" form={form} onFinish={handleSave}>
          <Form.Item name="name" label="商品名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="slug" label="URL Slug" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="categoryId" label="分类" rules={[{ required: true }]}>
                <Select options={categories.map((c: any) => ({ value: c.id, label: c.name }))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="brandId" label="品牌" rules={[{ required: true }]}>
                <Select options={brands.map((b: any) => ({ value: b.id, label: b.name }))} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="mainImage" label="主图 URL">
            <Input />
          </Form.Item>
          <Form.Item name="description" label="商品描述（HTML）">
            <Input.TextArea rows={4} />
          </Form.Item>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="status" label="状态" initialValue="DRAFT">
                <Select options={statusOptions.filter((o) => o.value)} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="isHot" label="热销" valuePropName="checked" initialValue={false}>
                <Switch />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="isNew" label="新品" valuePropName="checked" initialValue={false}>
                <Switch />
              </Form.Item>
            </Col>
          </Row>
          <Button type="primary" htmlType="submit" block>
            保存
          </Button>
        </Form>
      </Modal>
    </div>
  );
}
