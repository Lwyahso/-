'use client';

// ============================================
// 管理后台 — 用户管理
// ============================================

import React, { useState, useEffect } from 'react';
import { Table, Tag, Typography, Input, Button, Space, Popconfirm, message, Select } from 'antd';
import { SearchOutlined } from '@ant-design/icons';

const { Title } = Typography;

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: '10' });
    if (keyword) params.set('keyword', keyword);
    const res = await fetch(`/api/v1/admin/users?${params}`);
    const data = await res.json();
    if (data.success) {
      setUsers(data.data);
      setTotal(data.pagination?.total || 0);
    }
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, [page]);

  const handleStatusChange = async (userId: string, status: string) => {
    const res = await fetch(`/api/v1/admin/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (data.success) {
      message.success('已更新');
      fetchUsers();
    }
  };

  const columns = [
    { title: '邮箱', dataIndex: 'email' },
    { title: '姓名', dataIndex: 'name' },
    { title: '手机', dataIndex: 'phone', render: (v: string) => v || '-' },
    {
      title: '角色',
      dataIndex: 'role',
      render: (role: string) => (
        <Tag color={role === 'ADMIN' ? 'blue' : 'default'}>
          {role === 'ADMIN' ? '管理员' : '普通用户'}
        </Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: (status: string, record: any) => (
        <Select
          size="small"
          value={status}
          style={{ width: 100 }}
          onChange={(v) => handleStatusChange(record.id, v)}
          options={[
            { value: 'ACTIVE', label: '正常' },
            { value: 'DISABLED', label: '已禁用' },
          ]}
        />
      ),
    },
    { title: '订单数', dataIndex: ['_count', 'orders'] },
    {
      title: '注册时间',
      dataIndex: 'createdAt',
      render: (v: string) => new Date(v).toLocaleString('zh-CN'),
    },
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>用户管理</Title>

      <Space style={{ marginBottom: 16 }}>
        <Input
          placeholder="搜索邮箱/姓名"
          prefix={<SearchOutlined />}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onPressEnter={() => { setPage(1); fetchUsers(); }}
          style={{ width: 300 }}
        />
        <Button type="primary" onClick={() => { setPage(1); fetchUsers(); }}>搜索</Button>
      </Space>

      <Table
        columns={columns}
        dataSource={users}
        rowKey="id"
        loading={loading}
        pagination={{ current: page, total, pageSize: 10, onChange: (p) => setPage(p) }}
      />
    </div>
  );
}
