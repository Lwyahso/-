'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, Carousel, Row, Col, Typography, Skeleton } from 'antd';
import ProductCard from './ProductCard';
import type { ApiResponse } from '@/types';

const { Title, Text } = Typography;

const banners = [
  { id: 1, color: '#1677ff', title: '618 年中大促', desc: '全场配件满1999减200' },
  { id: 2, color: '#52c41a', title: 'RTX 50 系列首发', desc: '新一代显卡，性能飞跃' },
  { id: 3, color: '#fa8c16', title: 'DIY 装机特惠', desc: '自选配件，装机更优惠' },
];

export default function HomePage() {
  const [hotProducts, setHotProducts] = useState<any[]>([]);
  const [newProducts, setNewProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [catRes, hotRes, newRes] = await Promise.all([
          fetch('/api/v1/categories'),
          fetch('/api/v1/products?isHot=true&pageSize=8&sort=sales'),
          fetch('/api/v1/products?isNew=true&pageSize=8&sort=newest'),
        ]);
        const [cats, hot, news] = await Promise.all([
          catRes.json(), hotRes.json(), newRes.json(),
        ]);
        if (cats.data) setCategories(cats.data);
        if (hot.data) setHotProducts(hot.data);
        if (news.data) setNewProducts(news.data);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <Skeleton active paragraph={{ rows: 0 }} style={{ height: 360, marginBottom: 24 }} />
        <Row gutter={[12, 12]} justify="center" style={{ marginBottom: 24 }}>
          {[...Array(10)].map((_, i) => (
            <Col key={i}><Skeleton.Avatar active size={64} shape="square" /><Skeleton title={false} paragraph={{ rows: 1 }} /></Col>
          ))}
        </Row>
        <Skeleton active title={{ width: 120 }} paragraph={false} />
        <Row gutter={[16, 16]}>
          {[...Array(4)].map((_, i) => (
            <Col xs={24} sm={12} md={6} key={i}><Card><Skeleton.Image style={{ width: '100%', height: 200 }} /><Skeleton active /></Card></Col>
          ))}
        </Row>
      </div>
    );
  }

  return (
    <div>
      <Carousel autoplay autoplaySpeed={4000} style={{ marginBottom: 24 }}>
        {banners.map((b) => (
          <div key={b.id}>
            <div style={{ height: 360, background: `linear-gradient(135deg, ${b.color}, ${b.color}dd)`, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: '#fff' }}>
              <Title level={2} style={{ color: '#fff', marginBottom: 8 }}>{b.title}</Title>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 18 }}>{b.desc}</Text>
            </div>
          </div>
        ))}
      </Carousel>

      <div className="page-container">
        <Card style={{ marginBottom: 24 }}>
          <Row gutter={[16, 8]} justify="center">
            {categories.map((cat) => (
              <Col key={cat.id}>
                <Link href={`/products?categoryId=${cat.id}`}>
                  <Card size="small" hoverable style={{ width: 100, textAlign: 'center' }} styles={{ body: { padding: '12px 8px' } }}>
                    <div style={{ fontSize: 24, marginBottom: 4 }}>{cat.icon || '🖥️'}</div>
                    <Text strong>{cat.name}</Text>
                  </Card>
                </Link>
              </Col>
            ))}
          </Row>
        </Card>

        <Title level={3} style={{ marginBottom: 16 }}>🔥 热销排行</Title>
        <Row gutter={[16, 16]} style={{ marginBottom: 32 }}>
          {hotProducts.map((p) => (
            <Col xs={24} sm={12} md={6} key={p.id}><ProductCard product={p} /></Col>
          ))}
        </Row>

        <Title level={3} style={{ marginBottom: 16 }}>✨ 新品推荐</Title>
        <Row gutter={[16, 16]}>
          {newProducts.map((p) => (
            <Col xs={24} sm={12} md={6} key={p.id}><ProductCard product={p} /></Col>
          ))}
        </Row>
      </div>
    </div>
  );
}
