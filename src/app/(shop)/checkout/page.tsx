'use client';

// ============================================
// 结算页面
// ============================================

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Card,
  Row,
  Col,
  Typography,
  Radio,
  Button,
  Space,
  Table,
  Breadcrumb,
  message,
  Modal,
  Form,
  Input,
  Cascader,
  Divider,
  Empty,
} from 'antd';
import regions from '@/lib/regions';
import { PlusOutlined } from '@ant-design/icons';
import { useCartStore } from '@/stores/cartStore';
import type { AddressInfo, CartItemDisplay } from '@/types';

const { Title, Text } = Typography;

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { getSelectedItems, getTotalPrice, clearCart } = useCartStore();
  const [addresses, setAddresses] = useState<AddressInfo[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [form] = Form.useForm();

  const selectedItems = getSelectedItems();
  const totalPrice = getTotalPrice();
  const shippingFee = totalPrice >= 199 ? 0 : 15; // 满199免运费

  useEffect(() => {
    if (session?.user) {
      fetch('/api/v1/user/addresses')
        .then((r) => r.json())
        .then((data) => {
          if (data.success && data.data) {
            setAddresses(data.data);
            const defaultAddr = data.data.find((a: AddressInfo) => a.isDefault);
            if (defaultAddr) setSelectedAddressId(defaultAddr.id);
            else if (data.data.length > 0) setSelectedAddressId(data.data[0].id);
          }
        });
    }
  }, [session]);

  const handleAddAddress = async (values: any) => {
    const region = values.region || [];
    try {
      const res = await fetch('/api/v1/user/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          province: region[0] || '',
          city: region[1] || '',
          district: region[2] || '',
          region: undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAddresses([...addresses, data.data]);
        setSelectedAddressId(data.data.id);
        setAddressModalOpen(false);
        form.resetFields();
        message.success('地址已添加');
      }
    } catch {
      message.error('添加失败');
    }
  };

  const handleSubmit = async () => {
    if (!selectedAddressId) {
      message.warning('请选择收货地址');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          addressId: selectedAddressId,
          items: selectedItems.map((item) => ({ skuId: item.skuId, quantity: item.quantity })),
        }),
      });

      const data = await res.json();

      if (data.success) {
        clearCart();
        message.success('下单成功，正在跳转支付...');
        // 打开支付页面
        if (data.data.payUrl) {
          window.open(data.data.payUrl, '_blank');
        }
        router.push(`/user/orders/${data.data.id}`);
      } else {
        message.error(data.error?.message || '下单失败');
      }
    } catch {
      message.error('下单失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: '商品',
      render: (_: any, record: CartItemDisplay) => (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div
            style={{
              width: 48,
              height: 48,
              background: record.mainImage
                ? `url(${record.mainImage}) center/cover no-repeat`
                : '#f0f0f0',
              borderRadius: 4,
            }}
          />
          <div>
            <Text>{record.productName}</Text>
            <br />
            <Text type="secondary" style={{ fontSize: 12 }}>
              {Object.values(record.specs).join(' / ')}
            </Text>
          </div>
        </div>
      ),
    },
    {
      title: '单价',
      width: 100,
      render: (_: any, r: CartItemDisplay) => (
        <Text>¥{r.price.toFixed(2)}</Text>
      ),
    },
    {
      title: '数量',
      width: 60,
      render: (_: any, r: CartItemDisplay) => <Text>{r.quantity}</Text>,
    },
    {
      title: '小计',
      width: 100,
      render: (_: any, r: CartItemDisplay) => (
        <Text strong style={{ color: '#ff4d4f' }}>
          ¥{(r.price * r.quantity).toFixed(2)}
        </Text>
      ),
    },
  ];

  if (!session?.user) {
    return (
      <div className="page-container" style={{ textAlign: 'center', padding: 100 }}>
        <Title level={4}>请先登录</Title>
        <Button type="primary" onClick={() => router.push('/auth/login?callbackUrl=/checkout')}>
          去登录
        </Button>
      </div>
    );
  }

  if (selectedItems.length === 0) {
    return (
      <div className="page-container" style={{ textAlign: 'center', padding: 100 }}>
        <Empty description="没有选中的商品">
          <Link href="/cart">
            <Button type="primary">返回购物车</Button>
          </Link>
        </Empty>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Breadcrumb
        items={[
          { title: <Link href="/">首页</Link> },
          { title: <Link href="/cart">购物车</Link> },
          { title: '确认订单' },
        ]}
        style={{ marginBottom: 16 }}
      />

      <Row gutter={24}>
        <Col xs={24} lg={16}>
          {/* 收货地址 */}
          <Card
            title="收货地址"
            extra={
              <Button
                type="link"
                icon={<PlusOutlined />}
                onClick={() => setAddressModalOpen(true)}
              >
                新增地址
              </Button>
            }
            style={{ marginBottom: 16 }}
          >
            {addresses.length === 0 ? (
              <Empty description="暂无收货地址，请添加" />
            ) : (
              <Radio.Group
                value={selectedAddressId}
                onChange={(e) => setSelectedAddressId(e.target.value)}
                style={{ width: '100%' }}
              >
                <Row gutter={[16, 12]}>
                  {addresses.map((addr) => (
                    <Col span={12} key={addr.id}>
                      <Radio value={addr.id}>
                        <div>
                          <Space>
                            <Text strong>{addr.receiver}</Text>
                            <Text>{addr.phone}</Text>
                            {addr.isDefault && (
                              <Text type="danger" style={{ fontSize: 12 }}>
                                默认
                              </Text>
                            )}
                          </Space>
                          <br />
                          <Text type="secondary">
                            {addr.province} {addr.city} {addr.district} {addr.detail}
                          </Text>
                        </div>
                      </Radio>
                    </Col>
                  ))}
                </Row>
              </Radio.Group>
            )}
          </Card>

          {/* 商品清单 */}
          <Card title="商品清单">
            <Table
              columns={columns}
              dataSource={selectedItems}
              rowKey={(r) => r.skuId}
              pagination={false}
            />
          </Card>
        </Col>

        {/* 订单摘要 */}
        <Col xs={24} lg={8}>
          <Card title="订单摘要">
            <div style={{ marginBottom: 12 }}>
              <Row justify="space-between">
                <Text>商品总额</Text>
                <Text>¥{totalPrice.toFixed(2)}</Text>
              </Row>
            </div>
            <div style={{ marginBottom: 12 }}>
              <Row justify="space-between">
                <Text>运费</Text>
                <Text>
                  {shippingFee === 0 ? (
                    <Text type="success">免运费</Text>
                  ) : (
                    `¥${shippingFee.toFixed(2)}`
                  )}
                </Text>
              </Row>
            </div>
            <Divider style={{ margin: '12px 0' }} />
            <div style={{ marginBottom: 16 }}>
              <Row justify="space-between">
                <Text strong style={{ fontSize: 16 }}>
                  应付总额
                </Text>
                <Text strong style={{ fontSize: 20, color: '#ff4d4f' }}>
                  ¥{(totalPrice + shippingFee).toFixed(2)}
                </Text>
              </Row>
            </div>
            <Button
              type="primary"
              size="large"
              block
              loading={submitting}
              onClick={handleSubmit}
            >
              提交订单
            </Button>
          </Card>
        </Col>
      </Row>

      {/* 新增地址弹窗 */}
      <Modal
        title="新增收货地址"
        open={addressModalOpen}
        onCancel={() => setAddressModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form layout="vertical" onFinish={handleAddAddress} form={form}>
          <Form.Item name="receiver" label="收货人" rules={[{ required: true }]}>
            <Input placeholder="请输入收货人姓名" />
          </Form.Item>
          <Form.Item
            name="phone"
            label="联系电话"
            rules={[{ required: true, pattern: /^1[3-9]\d{9}$/, message: '请输入有效手机号' }]}
          >
            <Input placeholder="请输入联系电话" />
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
            <Input.TextArea placeholder="街道、门牌号等" rows={2} />
          </Form.Item>
          <Button type="primary" htmlType="submit" block>
            保存
          </Button>
        </Form>
      </Modal>
    </div>
  );
}
