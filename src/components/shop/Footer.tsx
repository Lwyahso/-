'use client';

// ============================================
// 前台公共 Footer
// ============================================

import React from 'react';
import { Layout, Row, Col, Typography, Space } from 'antd';

const { Text, Link } = Typography;

export default function Footer() {
  return (
    <Layout.Footer style={{ background: '#001529', color: '#fff', padding: '40px 24px 20px' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <Row gutter={[48, 24]}>
          <Col xs={24} sm={12} md={6}>
            <h3 style={{ color: '#fff', marginBottom: 16 }}>购物指南</h3>
            <Space orientation="vertical">
              <Link style={{ color: '#rgba(255,255,255,0.65)' }}>购物流程</Link>
              <Link style={{ color: '#rgba(255,255,255,0.65)' }}>会员介绍</Link>
              <Link style={{ color: '#rgba(255,255,255,0.65)' }}>常见问题</Link>
            </Space>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <h3 style={{ color: '#fff', marginBottom: 16 }}>配送方式</h3>
            <Space orientation="vertical">
              <Link style={{ color: '#rgba(255,255,255,0.65)' }}>上门自提</Link>
              <Link style={{ color: '#rgba(255,255,255,0.65)' }}>快递运输</Link>
              <Link style={{ color: '#rgba(255,255,255,0.65)' }}>物流查询</Link>
            </Space>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <h3 style={{ color: '#fff', marginBottom: 16 }}>支付方式</h3>
            <Space orientation="vertical">
              <Text style={{ color: 'rgba(255,255,255,0.65)' }}>支付宝支付</Text>
              <Text style={{ color: 'rgba(255,255,255,0.65)' }}>微信支付</Text>
            </Space>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <h3 style={{ color: '#fff', marginBottom: 16 }}>售后服务</h3>
            <Space orientation="vertical">
              <Link style={{ color: '#rgba(255,255,255,0.65)' }}>退换货政策</Link>
              <Link style={{ color: '#rgba(255,255,255,0.65)' }}>退换货流程</Link>
              <Link style={{ color: '#rgba(255,255,255,0.65)' }}>联系客服</Link>
            </Space>
          </Col>
        </Row>
        <div
          style={{
            borderTop: '1px solid rgba(255,255,255,0.1)',
            marginTop: 32,
            paddingTop: 20,
            textAlign: 'center',
          }}
        >
          <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: 13 }}>
            © 2026 装机吧 PC-Mall. All Rights Reserved. 仅供学习与商业用途参考。
          </Text>
        </div>
      </div>
    </Layout.Footer>
  );
}
