'use client';

// ============================================
// 商品详情页
// ============================================

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Row,
  Col,
  Card,
  Image,
  Typography,
  Tag,
  Button,
  InputNumber,
  Breadcrumb,
  Spin,
  Table,
  message,
} from 'antd';
import {
  ShoppingCartOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import type { ApiResponse, SkuInfo, AttributeInfo } from '@/types';

const { Title, Text } = Typography;

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const slug = params.slug as string;

  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSku, setSelectedSku] = useState<SkuInfo | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedSpecs, setSelectedSpecs] = useState<Record<string, string>>({});

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/v1/products/${slug}`);
        const data: ApiResponse<any> = await res.json();
        if (data.success && data.data) {
          setProduct(data.data);
          // 默认选中 default SKU 或第一个
          const defaultSku = data.data.skus?.find((s: SkuInfo) => s.isDefault) || data.data.skus?.[0];
          if (defaultSku) {
            setSelectedSku(defaultSku);
            setSelectedSpecs(defaultSku.specs || {});
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [slug]);

  // 根据规格选择匹配 SKU
  const handleSpecChange = (groupName: string, value: string) => {
    const newSpecs = { ...selectedSpecs, [groupName]: value };
    setSelectedSpecs(newSpecs);

    // 找到匹配的 SKU
    const matched = product?.skus?.find((sku: SkuInfo) =>
      Object.entries(newSpecs).every(
        ([k, v]) => sku.specs[k] === v
      )
    );
    if (matched) {
      setSelectedSku(matched);
      setQuantity(1);
    }
  };

  // 判断规格值是否可选（存在对应 SKU）
  const isSpecAvailable = (groupName: string, value: string): boolean => {
    const testSpecs = { ...selectedSpecs, [groupName]: value };
    return product?.skus?.some((sku: SkuInfo) =>
      Object.entries(testSpecs).every(([k, v]) => {
        if (!v) return true;
        return sku.specs[k] === v;
      })
    ) ?? false;
  };

  // 写入本地 Zustand store（结算页依赖此数据）
  const addToLocalCart = async () => {
    const { useCartStore } = await import('@/stores/cartStore');
    useCartStore.getState().addItem({
      skuId: selectedSku!.id,
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      mainImage: product.mainImage,
      specs: selectedSku!.specs,
      price: Number(selectedSku!.price),
      quantity,
      stock: selectedSku!.stock,
      selected: true,
    });
  };

  // 加入购物车
  const handleAddToCart = async () => {
    if (!selectedSku) {
      message.warning('请选择规格');
      return;
    }
    if (selectedSku.stock <= 0) {
      message.warning('该商品暂时缺货');
      return;
    }

    // 始终写入本地 store（结算页依赖 Zustand）
    await addToLocalCart();
    message.success('已加入购物车');

    // 登录用户额外同步到服务端
    if (session?.user) {
      try {
        await fetch('/api/v1/cart/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ skuId: selectedSku.id, quantity }),
        });
      } catch {
        // 服务端同步失败不影响本地使用
      }
    }
  };

  // 立即购买
  const handleBuyNow = async () => {
    if (!selectedSku || selectedSku.stock <= 0) {
      message.warning('请选择有效的规格');
      return;
    }
    await handleAddToCart();
    router.push('/checkout');
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="page-container" style={{ textAlign: 'center', padding: 100 }}>
        <Title level={3}>商品不存在或已下架</Title>
        <Link href="/products">返回商品列表</Link>
      </div>
    );
  }

  const images = product.mainImage
    ? [product.mainImage, ...(product.images || [])]
    : [];

  const attributeColumns = [
    { title: '参数名', dataIndex: 'attrName', key: 'attrName', width: 120 },
    { title: '参数值', dataIndex: 'attrValue', key: 'attrValue' },
  ];

  return (
    <div className="page-container">
      <Breadcrumb
        items={[
          { title: <Link href="/">首页</Link> },
          { title: <Link href={`/products?categoryId=${product.categoryId}`}>{product.category?.name}</Link> },
          { title: product.name },
        ]}
        style={{ marginBottom: 16 }}
      />

      {/* 商品基本信息 */}
      <Card style={{ marginBottom: 24 }}>
        <Row gutter={[32, 24]}>
          {/* 图片 */}
          <Col xs={24} md={10}>
            {images.length > 0 ? (
              <Image.PreviewGroup>
                <Image
                  src={images[0]}
                  alt={product.name}
                  style={{ width: '100%', borderRadius: 8 }}
                  fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
                />
                <Row gutter={[8, 8]} style={{ marginTop: 8 }}>
                  {images.slice(1, 5).map((img: string, i: number) => (
                    <Col span={6} key={i}>
                      <Image
                        src={img}
                        preview={{ mask: null }}
                        style={{ borderRadius: 4, cursor: 'pointer' }}
                        height={60}
                        fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
                      />
                    </Col>
                  ))}
                </Row>
              </Image.PreviewGroup>
            ) : (
              <div
                style={{
                  width: '100%',
                  height: 400,
                  background: '#f0f0f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 8,
                }}
              >
                <Text type="secondary" style={{ fontSize: 64 }}>🖼️</Text>
              </div>
            )}
          </Col>

          {/* 商品信息 */}
          <Col xs={24} md={14}>
            <Title level={4} style={{ marginBottom: 8 }}>
              {product.isNew && <Tag color="green">新品</Tag>}
              {product.isHot && <Tag color="red">热销</Tag>}
              {product.name}
            </Title>

            <div style={{ marginBottom: 16 }}>
              <Text type="secondary">品牌：</Text>
              <Text>{product.brand?.name}</Text>
              <Text type="secondary" style={{ marginLeft: 16 }}>分类：</Text>
              <Text>{product.category?.name}</Text>
            </div>

            {/* 价格 */}
            <div
              style={{
                background: '#fff7f7',
                padding: 16,
                borderRadius: 8,
                marginBottom: 16,
              }}
            >
              <Text type="secondary">售价</Text>
              <div className="price-primary" style={{ fontSize: 28 }}>
                ¥{selectedSku ? Number(selectedSku.price).toFixed(2) : '--'}
              </div>
              {selectedSku?.marketPrice && Number(selectedSku.marketPrice) > Number(selectedSku.price) && (
                <>
                  <span className="price-market">
                    ¥{Number(selectedSku.marketPrice).toFixed(2)}
                  </span>
                  <Tag color="red" style={{ marginLeft: 8 }}>
                    省¥{(Number(selectedSku.marketPrice) - Number(selectedSku.price)).toFixed(2)}
                  </Tag>
                </>
              )}
              <div style={{ marginTop: 4 }}>
                <Text type="secondary">
                  库存：
                  {selectedSku ? (
                    selectedSku.stock > 0 ? (
                      <Text type="success">{selectedSku.stock} 件</Text>
                    ) : (
                      <Text type="danger">暂时缺货</Text>
                    )
                  ) : (
                    '请选择规格'
                  )}
                </Text>
              </div>
            </div>

            {/* SKU 选择器 */}
            {product.specGroups?.map((group: any) => (
              <div key={group.id} style={{ marginBottom: 16 }}>
                <Text strong style={{ marginRight: 12 }}>
                  {group.name}：
                </Text>
                {group.values?.map((v: any) => {
                  const available = isSpecAvailable(group.name, v.value);
                  return (
                    <Tag
                      key={v.id}
                      color={selectedSpecs[group.name] === v.value ? 'blue' : undefined}
                      style={{
                        cursor: available ? 'pointer' : 'not-allowed',
                        opacity: available ? 1 : 0.4,
                      }}
                      onClick={() => available && handleSpecChange(group.name, v.value)}
                    >
                      {v.value}
                    </Tag>
                  );
                })}
              </div>
            ))}

            {/* 没有规格组时，显示 SKU 列表 */}
            {(!product.specGroups || product.specGroups.length === 0) && product.skus?.length > 1 && (
              <div style={{ marginBottom: 16 }}>
                <Text strong style={{ marginRight: 12 }}>
                  规格：
                </Text>
                {product.skus.map((sku: SkuInfo) => (
                  <Tag
                    key={sku.id}
                    color={selectedSku?.id === sku.id ? 'blue' : undefined}
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      setSelectedSku(sku);
                      setSelectedSpecs(sku.specs || {});
                    }}
                  >
                    {Object.values(sku.specs).join(' / ')}
                    {' - '}¥{Number(sku.price).toFixed(2)}
                  </Tag>
                ))}
              </div>
            )}

            {/* 数量选择 */}
            <div style={{ marginBottom: 24 }}>
              <Text strong style={{ marginRight: 12 }}>
                数量：
              </Text>
              <InputNumber
                min={1}
                max={selectedSku?.stock || 99}
                value={quantity}
                onChange={(v) => setQuantity(v || 1)}
              />
            </div>

            {/* 操作按钮 */}
            <Button
              type="primary"
              size="large"
              icon={<ShoppingCartOutlined />}
              onClick={handleAddToCart}
              disabled={!selectedSku || selectedSku.stock <= 0}
              style={{ marginRight: 12 }}
            >
              加入购物车
            </Button>
            <Button
              type="primary"
              danger
              size="large"
              icon={<ThunderboltOutlined />}
              onClick={handleBuyNow}
              disabled={!selectedSku || selectedSku.stock <= 0}
            >
              立即购买
            </Button>
          </Col>
        </Row>
      </Card>

      {/* 商品参数 */}
      {product.attributes?.length > 0 && (
        <Card title="规格参数" style={{ marginBottom: 24 }}>
          <Table
            columns={attributeColumns}
            dataSource={product.attributes.map((a: AttributeInfo, i: number) => ({
              key: i,
              ...a,
            }))}
            pagination={false}
            size="small"
          />
        </Card>
      )}

      {/* 商品详情（富文本） */}
      {product.description && (
        <Card title="商品详情">
          <div
            className="rich-content"
            dangerouslySetInnerHTML={{ __html: product.description }}
          />
        </Card>
      )}
    </div>
  );
}
