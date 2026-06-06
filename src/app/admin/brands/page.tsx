'use client';

// ============================================
// 管理后台 — 品牌管理
// ============================================

import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Typography, Modal, Form, Input, Popconfirm, message } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';

const { Title } = Typography;

export default function AdminBrandsPage() {
  const [brands, setBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form] = Form.useForm();

  const fetchBrands = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/brands');
      const data = await res.json();
      if (data.success) setBrands(data.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchBrands(); }, []);

  const handleSave = async (values: any) => {
    try {
      const url = editing ? `/api/v1/admin/brands/${editing.id}` : '/api/v1/admin/brands';
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) });
      const data = await res.json();
      if (data.success) {
        message.success(editing ? '已更新' : '已创建');
        setModalOpen(false);
        form.resetFields();
        setEditing(null);
        fetchBrands();
      } else { message.error(data.error?.message); }
    } catch { message.error('保存失败'); }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/v1/admin/brands/${id}`, { method: 'DELETE' });
    message.success('已删除');
    fetchBrands();
  };

  const columns = [
    { title: '名称', dataIndex: 'name' },
    { title: 'Slug', dataIndex: 'slug' },
    { title: '商品数', dataIndex: ['_count', 'products'], width: 80 },
    {
      title: '操作',
      width: 160,
      render: (_: any, record: any) => (
        <Space size="small">
          <Button size="small" icon={<EditOutlined />} onClick={() => { setEditing(record); form.setFieldsValue(record); setModalOpen(true); }} />
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>品牌管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); form.resetFields(); setModalOpen(true); }}>
          新增品牌
        </Button>
      </div>

      <Table columns={columns} dataSource={brands} rowKey="id" loading={loading} pagination={false} />

      <Modal title={editing ? '编辑品牌' : '新增品牌'} open={modalOpen} onCancel={() => { setModalOpen(false); setEditing(null); }} footer={null} destroyOnClose>
        <Form layout="vertical" form={form} onFinish={handleSave}>
          <Form.Item name="name" label="名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="slug" label="Slug" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="logo" label="Logo URL">
            <Input />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Button type="primary" htmlType="submit" block>保存</Button>
        </Form>
      </Modal>
    </div>
  );
}
