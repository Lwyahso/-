'use client';

// ============================================
// 个人信息页面
// ============================================

import React, { useState, useEffect } from 'react';
import { Card, Form, Input, Button, message, Spin } from 'antd';
import { useSession } from 'next-auth/react';

export default function ProfilePage() {
  const { update } = useSession();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [form] = Form.useForm();

  useEffect(() => {
    fetch('/api/v1/user/profile')
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.data) {
          form.setFieldsValue(data.data);
        }
      })
      .finally(() => setFetching(false));
  }, [form]);

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (data.success) {
        message.success('个人信息已更新');
        update();
      } else {
        message.error(data.error?.message || '更新失败');
      }
    } catch {
      message.error('更新失败');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <Spin style={{ display: 'block', marginTop: 100 }} />;

  return (
    <Card title="个人信息">
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        style={{ maxWidth: 480 }}
      >
        <Form.Item label="邮箱" name="email">
          <Input disabled />
        </Form.Item>
        <Form.Item
          label="姓名"
          name="name"
          rules={[{ required: true, message: '请输入姓名' }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          label="手机号"
          name="phone"
          rules={[{ pattern: /^1[3-9]\d{9}$/, message: '请输入有效手机号' }]}
        >
          <Input placeholder="请输入手机号" />
        </Form.Item>
        <Form.Item label="角色" name="role">
          <Input disabled />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading}>
            保存修改
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
}
