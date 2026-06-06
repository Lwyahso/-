'use client';

// ============================================
// 收货地址管理
// ============================================

import React, { useState, useEffect } from 'react';
import {
  Card,
  Button,
  List,
  Typography,
  Space,
  Tag,
  Modal,
  Form,
  Input,
  Cascader,
  message,
  Popconfirm,
  Empty,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import type { AddressInfo } from '@/types';
import regions from '@/lib/regions';

const { Text } = Typography;

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<AddressInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<AddressInfo | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  const fetchAddresses = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/user/addresses');
      const data = await res.json();
      if (data.success) setAddresses(data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const handleSave = async (values: any) => {
    setSubmitting(true);
    const region = values.region || [];
    const payload = {
      ...values,
      province: region[0] || '',
      city: region[1] || '',
      district: region[2] || '',
      region: undefined,
    };
    try {
      const url = editingAddress
        ? `/api/v1/user/addresses/${editingAddress.id}`
        : '/api/v1/user/addresses';
      const method = editingAddress ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        message.success(editingAddress ? '地址已更新' : '地址已添加');
        setModalOpen(false);
        form.resetFields();
        setEditingAddress(null);
        fetchAddresses();
      } else {
        message.error(data.error?.message || '保存失败');
      }
    } catch {
      message.error('保存失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/user/addresses/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        message.success('地址已删除');
        fetchAddresses();
      }
    } catch {
      message.error('删除失败');
    }
  };

  const openEdit = (addr: AddressInfo) => {
    setEditingAddress(addr);
    form.setFieldsValue({
      ...addr,
      region: [addr.province, addr.city, addr.district],
    });
    setModalOpen(true);
  };

  const openNew = () => {
    setEditingAddress(null);
    form.resetFields();
    setModalOpen(true);
  };

  return (
    <Card
      title="收货地址"
      extra={
        <Button type="primary" icon={<PlusOutlined />} onClick={openNew}>
          新增地址
        </Button>
      }
    >
      {!loading && addresses.length === 0 ? (
        <Empty description="暂无收货地址" />
      ) : (
        <List
          loading={loading}
          dataSource={addresses}
          renderItem={(addr) => (
            <List.Item
              actions={[
                <Button
                  key="edit"
                  type="link"
                  icon={<EditOutlined />}
                  onClick={() => openEdit(addr)}
                >
                  编辑
                </Button>,
                <Popconfirm
                  key="delete"
                  title="确定删除该地址？"
                  onConfirm={() => handleDelete(addr.id)}
                >
                  <Button type="link" danger icon={<DeleteOutlined />}>
                    删除
                  </Button>
                </Popconfirm>,
              ]}
            >
              <List.Item.Meta
                title={
                  <Space>
                    <Text strong>{addr.receiver}</Text>
                    <Text>{addr.phone}</Text>
                    {addr.isDefault && <Tag color="red">默认</Tag>}
                  </Space>
                }
                description={
                  <Text type="secondary">
                    {addr.province} {addr.city} {addr.district} {addr.detail}
                  </Text>
                }
              />
            </List.Item>
          )}
        />
      )}

      <Modal
        title={editingAddress ? '编辑地址' : '新增地址'}
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingAddress(null);
        }}
        footer={null}
        destroyOnClose
      >
        <Form layout="vertical" onFinish={handleSave} form={form}>
          <Form.Item name="receiver" label="收货人" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="phone"
            label="联系电话"
            rules={[{ required: true, pattern: /^1[3-9]\d{9}$/, message: '请输入有效手机号' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="region" label="所在地区" rules={[{ required: true, message: '请选择省市区' }]}>
            <Cascader
              options={regions}
              placeholder="请选择省 / 市 / 区"
              showSearch={{ filter: (input, path) =>
                path.some((o) => String(o.label).includes(input))
              }}
              changeOnSelect
            />
          </Form.Item>
          <Form.Item name="detail" label="详细地址" rules={[{ required: true }]}>
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="isDefault" valuePropName="checked">
            {/* Using checkbox-like approach */}
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={submitting} block>
            保存
          </Button>
        </Form>
      </Modal>
    </Card>
  );
}
