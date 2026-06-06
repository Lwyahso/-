'use client';

// ============================================
// 商品列表页 — CSR（筛选交互复杂）
// ============================================

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Card,
  Row,
  Col,
  Select,
  Slider,
  Button,
  Spin,
  Pagination,
  Typography,
  Breadcrumb,
  Empty,
} from 'antd';
import type { ApiResponse, ProductInfo, CategoryInfo, BrandInfo } from '@/types';

const { Text } = Typography;

export default function ProductListPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<ProductInfo[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [brands, setBrands] = useState<BrandInfo[]>([]);

  const currentCategoryId = searchParams.get('categoryId') || '';
  const currentBrandId = searchParams.get('brandId') || '';
  const currentKeyword = searchParams.get('keyword') || '';
  const currentSort = searchParams.get('sort') || 'newest';
  const currentPage = parseInt(searchParams.get('page') || '1');
  const currentMinPrice = parseInt(searchParams.get('minPrice') || '0');
  const currentMaxPrice = parseInt(searchParams.get('maxPrice') || '0');

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (currentCategoryId) params.set('categoryId', currentCategoryId);
      if (currentBrandId) params.set('brandId', currentBrandId);
      if (currentKeyword) params.set('keyword', currentKeyword);
      params.set('sort', currentSort);
      params.set('page', String(currentPage));
      params.set('pageSize', '20');
      if (currentMinPrice > 0) params.set('minPrice', String(currentMinPrice));
      if (currentMaxPrice > 0) params.set('maxPrice', String(currentMaxPrice));

      const res = await fetch(`/api/v1/products?${params.toString()}`);
      const data: ApiResponse<ProductInfo[]> = await res.json();
      if (data.success && data.data) {
        setProducts(data.data);
        setTotal(data.pagination?.total || 0);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [currentCategoryId, currentBrandId, currentKeyword, currentSort, currentPage, currentMinPrice, currentMaxPrice]);

  const fetchFilters = useCallback(async () => {
    try {
      const [catRes, brandRes] = await Promise.all([
        fetch('/api/v1/categories'),
        fetch('/api/v1/brands'),
      ]);
      const cats: ApiResponse<CategoryInfo[]> = await catRes.json();
      const brands: ApiResponse<BrandInfo[]> = await brandRes.json();
      if (cats.data) setCategories(cats.data);
      if (brands.data) setBrands(brands.data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    fetchFilters();
  }, [fetchFilters]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const updateParams = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([k, v]) => {
      if (v) params.set(k, v);
      else params.delete(k);
    });
    if (updates.page === undefined && !('page' in updates)) {
      params.set('page', '1'); // reset page on filter change
    }
    router.push(`/products?${params.toString()}`);
  };

  const getPriceRange = (product: ProductInfo) => {
    const price = (product as any).price;
    const maxPrice = (product as any).maxPrice;
    if (!price) return '暂无报价';
    if (price === maxPrice || !maxPrice) return `¥${Number(price).toFixed(2)}`;
    return `¥${Number(price).toFixed(2)} - ¥${Number(maxPrice).toFixed(2)}`;
  };

  return (
    <div className="page-container">
      <Breadcrumb
        items={[{ title: <Link href="/">首页</Link> }, { title: '商品列表' }]}
        style={{ marginBottom: 16 }}
      />

      <Row gutter={24}>
        {/* 左侧筛选 */}
        <Col xs={24} md={6}>
          <Card title="筛选条件" size="small" style={{ marginBottom: 16 }}>
            {/* 分类 */}
            <div style={{ marginBottom: 16 }}>
              <Text strong>商品分类</Text>
              <div style={{ marginTop: 8 }}>
                <Button
                  type={!currentCategoryId ? 'primary' : 'default'}
                  size="small"
                  onClick={() => updateParams({ categoryId: '' })}
                  style={{ margin: '2px' }}
                >
                  全部
                </Button>
                {categories.map((cat) => (
                  <Button
                    key={cat.id}
                    type={currentCategoryId === cat.id ? 'primary' : 'default'}
                    size="small"
                    onClick={() => updateParams({ categoryId: cat.id })}
                    style={{ margin: '2px' }}
                  >
                    {cat.name}
                  </Button>
                ))}
              </div>
            </div>

            {/* 品牌 */}
            <div style={{ marginBottom: 16 }}>
              <Text strong>品牌</Text>
              <div style={{ marginTop: 8, maxHeight: 200, overflow: 'auto' }}>
                <Button
                  type={!currentBrandId ? 'primary' : 'default'}
                  size="small"
                  onClick={() => updateParams({ brandId: '' })}
                  style={{ margin: '2px' }}
                >
                  全部
                </Button>
                {brands.map((brand) => (
                  <Button
                    key={brand.id}
                    type={currentBrandId === brand.id ? 'primary' : 'default'}
                    size="small"
                    onClick={() => updateParams({ brandId: brand.id })}
                    style={{ margin: '2px' }}
                  >
                    {brand.name}
                  </Button>
                ))}
              </div>
            </div>

            {/* 价格区间 */}
            <div>
              <Text strong>价格区间</Text>
              <div style={{ marginTop: 8, padding: '0 8px' }}>
                <Slider
                  range
                  min={0}
                  max={50000}
                  step={100}
                  defaultValue={[currentMinPrice || 0, currentMaxPrice || 50000]}
                  tooltip={{ formatter: (v?: number) => v !== undefined ? `¥${v}` : '' }}
                  onAfterChange={(vals) => {
                    updateParams({
                      minPrice: vals[0] > 0 ? String(vals[0]) : '',
                      maxPrice: vals[1] < 50000 ? String(vals[1]) : '',
                    });
                  }}
                />
              </div>
            </div>
          </Card>
        </Col>

        {/* 右侧商品列表 */}
        <Col xs={24} md={18}>
          {/* 排序和结果统计 */}
          <Card size="small" style={{ marginBottom: 16 }}>
            <Row justify="space-between" align="middle">
              <Col>
                {currentKeyword && (
                  <Text>
                    搜索 &ldquo;{currentKeyword}&rdquo; 的结果：共 {total} 个商品
                  </Text>
                )}
                {!currentKeyword && <Text>共 {total} 个商品</Text>}
              </Col>
              <Col>
                <Select
                  value={currentSort}
                  onChange={(v) => updateParams({ sort: v })}
                  style={{ width: 140 }}
                  options={[
                    { value: 'newest', label: '最新上架' },
                    { value: 'sales', label: '销量优先' },
                    { value: 'price_asc', label: '价格从低到高' },
                    { value: 'price_desc', label: '价格从高到低' },
                  ]}
                />
              </Col>
            </Row>
          </Card>

          {/* 商品列表 */}
          <Spin spinning={loading}>
            {products.length > 0 ? (
              <Row gutter={[16, 16]}>
                {products.map((product) => (
                  <Col xs={24} sm={12} lg={8} key={product.id}>
                    <Link href={`/product/${product.slug}`}>
                      <Card
                        hoverable
                        className="product-card"
                        cover={
                          <div
                            style={{
                              height: 200,
                              background: product.mainImage
                                ? `url(${product.mainImage}) center/cover no-repeat`
                                : '#f0f0f0',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              position: 'relative',
                            }}
                          >
                            {!product.mainImage && (
                              <Text type="secondary" style={{ fontSize: 48 }}>🖼️</Text>
                            )}
                            {(product as any).totalStock <= 0 && (
                              <div
                                style={{
                                  position: 'absolute',
                                  top: 0,
                                  left: 0,
                                  right: 0,
                                  bottom: 0,
                                  background: 'rgba(0,0,0,0.5)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: '#fff',
                                  fontSize: 18,
                                  fontWeight: 700,
                                }}
                              >
                                暂时缺货
                              </div>
                            )}
                          </div>
                        }
                      >
                        <Card.Meta
                          title={product.name}
                          description={
                            <>
                              <div className="price-primary">{getPriceRange(product)}</div>
                              {(product as any).marketPrice && (
                                <span className="price-market">
                                  ¥{Number((product as any).marketPrice).toFixed(2)}
                                </span>
                              )}
                              {product.isNew && (
                                <Text type="success" style={{ marginLeft: 8 }}>
                                  NEW
                                </Text>
                              )}
                              {product.isHot && (
                                <Text type="danger" style={{ marginLeft: 4 }}>
                                  HOT
                                </Text>
                              )}
                            </>
                          }
                        />
                      </Card>
                    </Link>
                  </Col>
                ))}
              </Row>
            ) : (
              !loading && <Empty description="暂无商品" />
            )}
          </Spin>

          {/* 分页 */}
          {total > 20 && (
            <div style={{ textAlign: 'center', marginTop: 24 }}>
              <Pagination
                current={currentPage}
                total={total}
                pageSize={20}
                showSizeChanger={false}
                onChange={(page) => updateParams({ page: String(page) })}
              />
            </div>
          )}
        </Col>
      </Row>
    </div>
  );
}
