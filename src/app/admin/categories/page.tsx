'use client';

// ============================================
// 管理后台 — 分类管理
// ============================================

import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Typography, Modal, Form, Input, InputNumber, Select, Popconfirm, message } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';

const { Title } = Typography;

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form] = Form.useForm();

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/categories');
      const data = await res.json();
      if (data.success) setCategories(data.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchCategories(); }, []);

  const handleSave = async (values: any) => {
    try {
      const url = editing
        ? `/api/v1/admin/categories/${editing.id}`
        : '/api/v1/admin/categories';
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) });
      const data = await res.json();
      if (data.success) {
        message.success(editing ? '已更新' : '已创建');
        setModalOpen(false);
        form.resetFields();
        setEditing(null);
        fetchCategories();
      } else { message.error(data.error?.message); }
    } catch { message.error('保存失败'); }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/v1/admin/categories/${id}`, { method: 'DELETE' });
    message.success('已删除');
    fetchCategories();
  };

  const parentOptions = [
    { value: null, label: '顶级分类' },
    ...categories.filter((c) => !c.parentId).map((c: any) => ({ value: c.id, label: c.name })),
  ];

  const columns = [
    { title: '名称', dataIndex: 'name' },
    { title: 'Slug', dataIndex: 'slug' },
    {
      title: '父分类',
      render: (_: any, record: any) => record.parent?.name || '顶级',
    },
    { title: '排序', dataIndex: 'sort', width: 80 },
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
        <Title level={4} style={{ margin: 0 }}>分类管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); form.resetFields(); setModalOpen(true); }}>
          新增分类
        </Button>
      </div>

      <Table columns={columns} dataSource={categories} rowKey="id" loading={loading} pagination={false} />

      <Modal title={editing ? '编辑分类' : '新增分类'} open={modalOpen} onCancel={() => { setModalOpen(false); setEditing(null); }} footer={null} destroyOnClose>
        <Form layout="vertical" form={form} onFinish={handleSave}>
          <Form.Item name="name" label="名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="slug" label="Slug" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="parentId" label="父分类">
            <Select allowClear placeholder="留空为顶级分类" options={parentOptions} />
          </Form.Item>
          <Form.Item name="sort" label="排序" initialValue={0}>
            <InputNumber />
          </Form.Item>
          <Button type="primary" htmlType="submit" block>保存</Button>
        </Form>
      </Modal>
    </div>
  );
}
