'use client';

import React from 'react';
import Link from 'next/link';
import { Card, Typography, Tag } from 'antd';
import { priceRange } from '@/lib/utils';
import type { ProductInfo, SkuInfo } from '@/types';

const { Text } = Typography;

interface Props {
  product: ProductInfo & {
    skus?: SkuInfo[];
    totalStock?: number;
    price?: number;
    marketPrice?: number | null;
  };
}

export default function ProductCard({ product }: Props) {
  const totalStock = product.totalStock ?? product.skus?.reduce((s, sku) => s + sku.stock, 0) ?? 0;

  return (
    <Link href={`/product/${product.slug}`}>
      <div className="product-card-3d card-shine card-glow" style={{ borderRadius: 8 }}>
        <Card
          hoverable
          styles={{ body: { padding: '12px 16px' } }}
          cover={
            <div
              style={{
                height: 200,
                background: product.mainImage
                  ? `url(${product.mainImage}) center/cover no-repeat`
                  : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {!product.mainImage && (
                <Text style={{ fontSize: 48, color: '#fff', opacity: 0.6 }}>🖥️</Text>
              )}
              {/* 缺货遮罩 */}
              {totalStock <= 0 && (
                <div
                  style={{
                    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.5)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', fontSize: 18, fontWeight: 700,
                  }}
                >
                  暂时缺货
                </div>
              )}
              {/* 标签 */}
              <div style={{ position: 'absolute', top: 8, left: 8, display: 'flex', gap: 4 }}>
                {product.isNew && <Tag color="green">新品</Tag>}
                {product.isHot && <Tag color="red">热销</Tag>}
              </div>
            </div>
          }
        >
          <Card.Meta
            title={
              <Text ellipsis style={{ maxWidth: '100%' }}>
                {product.name}
              </Text>
            }
            description={
              <div>
                <div className="price-primary">
                  {product.price
                    ? `¥${Number(product.price).toFixed(2)}`
                    : product.skus
                      ? priceRange(product.skus)
                      : '暂无报价'}
                </div>
                {product.marketPrice && Number(product.marketPrice) > 0 && (
                  <span className="price-market">
                    ¥{Number(product.marketPrice).toFixed(2)}
                  </span>
                )}
              </div>
            }
          />
        </Card>
      </div>
    </Link>
  );
}
