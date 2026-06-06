// ============================================
// 种子数据 — 初始分类、品牌、商品、管理员
// ============================================

import { prisma } from '../src/lib/prisma';
import { hash } from 'bcryptjs';
import { stringifyJsonFields } from '../src/lib/utils';
import { createHash } from 'node:crypto';

const SECRET = '2639488462';
function md5(s: string) { return createHash('md5').update(s).digest('hex'); }
// 与客户端 hashPassword 一致：MD5(密钥 + MD5(密码))
function hashPwd(pwd: string) { return md5(SECRET + md5(pwd)); }

async function main() {
  console.log('🌱 开始播种数据...');

  // ============================================
  // 1. 创建管理员
  // ============================================
  const adminPassword = await hash(hashPwd('admin123'), 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@pc-mall.com' },
    update: {},
    create: {
      email: 'admin@pc-mall.com',
      passwordHash: adminPassword,
      name: '系统管理员',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });
  console.log(`✅ 管理员: ${admin.email} / admin123`);

  // 测试用户
  const userPassword = await hash(hashPwd('123456'), 12);
  await prisma.user.upsert({
    where: { email: 'test@pc-mall.com' },
    update: {},
    create: {
      email: 'test@pc-mall.com',
      passwordHash: userPassword,
      name: '测试用户',
      role: 'CUSTOMER',
      status: 'ACTIVE',
    },
  });
  console.log('✅ 测试用户: test@pc-mall.com / 123456');

  // ============================================
  // 2. 创建分类树
  // ============================================
  const categoryData = [
    { name: 'CPU', slug: 'cpu', icon: '🔲', children: [
      { name: 'Intel CPU', slug: 'intel-cpu' },
      { name: 'AMD CPU', slug: 'amd-cpu' },
    ]},
    { name: '显卡', slug: 'gpu', icon: '🎮', children: [
      { name: 'NVIDIA 显卡', slug: 'nvidia-gpu' },
      { name: 'AMD 显卡', slug: 'amd-gpu' },
    ]},
    { name: '主板', slug: 'motherboard', icon: '📟', children: [
      { name: 'Intel 主板', slug: 'intel-motherboard' },
      { name: 'AMD 主板', slug: 'amd-motherboard' },
    ]},
    { name: '内存', slug: 'memory', icon: '📏' },
    { name: '硬盘', slug: 'storage', icon: '💾', children: [
      { name: 'SSD 固态硬盘', slug: 'ssd' },
      { name: 'HDD 机械硬盘', slug: 'hdd' },
    ]},
    { name: '电源', slug: 'psu', icon: '🔌' },
    { name: '机箱', slug: 'case', icon: '🖥️' },
    { name: '散热器', slug: 'cooler', icon: '❄️', children: [
      { name: '风冷散热', slug: 'air-cooler' },
      { name: '水冷散热', slug: 'liquid-cooler' },
    ]},
    { name: '外设', slug: 'peripherals', icon: '🖱️', children: [
      { name: '键盘', slug: 'keyboard' },
      { name: '鼠标', slug: 'mouse' },
      { name: '显示器', slug: 'monitor' },
    ]},
    { name: '整机', slug: 'prebuilt', icon: '💻' },
  ];

  const categories: Record<string, string> = {};

  for (const cat of categoryData) {
    const { children, ...catInfo } = cat;
    const created = await prisma.category.upsert({
      where: { slug: catInfo.slug },
      update: catInfo,
      create: { ...catInfo, level: 1, sort: 0 },
    });
    categories[catInfo.slug] = created.id;

    if (children) {
      for (const child of children) {
        const childCreated = await prisma.category.upsert({
          where: { slug: child.slug },
          update: { ...child, parentId: created.id },
          create: { ...child, parentId: created.id, level: 2, sort: 0 },
        });
        categories[child.slug] = childCreated.id;
      }
    }
  }
  console.log(`✅ 分类: ${Object.keys(categories).length} 个`);

  // ============================================
  // 3. 创建品牌
  // ============================================
  const brandData = [
    { name: 'Intel', slug: 'intel', description: '全球领先的半导体公司' },
    { name: 'AMD', slug: 'amd', description: '高性能计算领导者' },
    { name: 'NVIDIA', slug: 'nvidia', description: 'GPU 发明者' },
    { name: 'ASUS', slug: 'asus', description: '华硕品质，坚若磐石' },
    { name: 'MSI', slug: 'msi', description: '微星科技' },
    { name: 'Gigabyte', slug: 'gigabyte', description: '技嘉科技' },
    { name: 'Corsair', slug: 'corsair', description: '海盗船，高端外设与组件' },
    { name: 'Samsung', slug: 'samsung', description: '三星电子' },
    { name: 'WD', slug: 'wd', description: '西部数据' },
    { name: 'Seagate', slug: 'seagate', description: '希捷科技' },
    { name: 'Kingston', slug: 'kingston', description: '金士顿' },
    { name: 'Cooler Master', slug: 'cooler-master', description: '酷冷至尊' },
  ];

  const brands: Record<string, string> = {};
  for (const b of brandData) {
    const created = await prisma.brand.upsert({
      where: { slug: b.slug },
      update: b,
      create: b,
    });
    brands[b.slug] = created.id;
  }
  console.log(`✅ 品牌: ${brandData.length} 个`);

  // ============================================
  // 4. 创建示例商品
  // ============================================
  const productSeedData = [
    {
      category: 'intel-cpu',
      brand: 'intel',
      name: 'Intel Core i9-14900K',
      slug: 'intel-core-i9-14900k',
      isHot: true, isNew: true,
      attrs: [
        { attrName: '核心数', attrValue: '24核32线程' },
        { attrName: '基础频率', attrValue: '3.2 GHz' },
        { attrName: '最大频率', attrValue: '6.0 GHz' },
        { attrName: '接口类型', attrValue: 'LGA1700' },
        { attrName: 'TDP', attrValue: '125W' },
      ],
      skus: [{ skuCode: 'I9-14900K-BOX', specs: { '版本': '盒装' }, price: 4999, marketPrice: 5299, stock: 50 }],
    },
    {
      category: 'amd-cpu',
      brand: 'amd',
      name: 'AMD Ryzen 7 7800X3D',
      slug: 'amd-ryzen-7-7800x3d',
      isHot: true, isNew: false,
      attrs: [
        { attrName: '核心数', attrValue: '8核16线程' },
        { attrName: '基础频率', attrValue: '4.2 GHz' },
        { attrName: '最大频率', attrValue: '5.0 GHz' },
        { attrName: '接口类型', attrValue: 'AM5' },
        { attrName: 'TDP', attrValue: '120W' },
      ],
      skus: [{ skuCode: 'R7-7800X3D-BOX', specs: { '版本': '盒装' }, price: 2599, marketPrice: 2899, stock: 30 }],
    },
    {
      category: 'nvidia-gpu',
      brand: 'nvidia',
      name: 'GeForce RTX 4090 24GB',
      slug: 'rtx-4090-24g',
      isHot: true, isNew: false,
      attrs: [
        { attrName: '显存', attrValue: '24GB GDDR6X' },
        { attrName: 'CUDA核心', attrValue: '16384' },
        { attrName: '接口', attrValue: 'PCIe 4.0 x16' },
        { attrName: 'TDP', attrValue: '450W' },
      ],
      skus: [{ skuCode: 'RTX4090-ASUS', specs: { '品牌': 'ASUS' }, price: 14999, marketPrice: 16999, stock: 10 }],
    },
    {
      category: 'nvidia-gpu',
      brand: 'nvidia',
      name: 'GeForce RTX 4070 Ti SUPER 16GB',
      slug: 'rtx-4070-ti-super',
      isHot: false, isNew: true,
      attrs: [
        { attrName: '显存', attrValue: '16GB GDDR6X' },
        { attrName: 'CUDA核心', attrValue: '8448' },
        { attrName: '接口', attrValue: 'PCIe 4.0 x16' },
        { attrName: 'TDP', attrValue: '285W' },
      ],
      skus: [{ skuCode: 'RTX4070TIS-MS', specs: { '品牌': 'MSI' }, price: 6399, marketPrice: 6899, stock: 20 }],
    },
    {
      category: 'intel-motherboard',
      brand: 'asus',
      name: 'ASUS ROG MAXIMUS Z790 HERO',
      slug: 'asus-rog-z790-hero',
      isHot: true,
      attrs: [
        { attrName: '芯片组', attrValue: 'Z790' },
        { attrName: '接口', attrValue: 'LGA1700' },
        { attrName: '内存类型', attrValue: 'DDR5' },
        { attrName: '内存插槽', attrValue: '4' },
        { attrName: '最大内存', attrValue: '192GB' },
      ],
      skus: [{ skuCode: 'Z790-HERO', specs: { '版本': '标准版' }, price: 5299, marketPrice: 5699, stock: 15 }],
    },
    {
      category: 'memory',
      brand: 'kingston',
      name: 'Kingston FURY Beast DDR5 32GB (16GB×2) 6000MHz',
      slug: 'kingston-ddr5-32gb-6000',
      isHot: true, isNew: true,
      attrs: [
        { attrName: '容量', attrValue: '32GB (16GB×2)' },
        { attrName: '频率', attrValue: '6000 MHz' },
        { attrName: '类型', attrValue: 'DDR5' },
        { attrName: '时序', attrValue: 'CL36' },
      ],
      skus: [
        { skuCode: 'KF560C36BBEK2-32-BLK', specs: { '颜色': '黑色' }, price: 899, marketPrice: 999, stock: 40 },
        { skuCode: 'KF560C36BBEK2-32-WHT', specs: { '颜色': '白色' }, price: 929, marketPrice: 1029, stock: 25 },
      ],
    },
    {
      category: 'ssd',
      brand: 'samsung',
      name: 'Samsung 990 PRO 2TB NVMe M.2 SSD',
      slug: 'samsung-990pro-2tb',
      isHot: true, isNew: true,
      attrs: [
        { attrName: '容量', attrValue: '2TB' },
        { attrName: '接口', attrValue: 'M.2 NVMe PCIe 4.0' },
        { attrName: '读取速度', attrValue: '7450 MB/s' },
        { attrName: '写入速度', attrValue: '6900 MB/s' },
      ],
      skus: [
        { skuCode: 'MZ-V9P2T0BW-HS', specs: { '版本': '带散热片' }, price: 1399, marketPrice: 1599, stock: 60 },
        { skuCode: 'MZ-V9P2T0BW', specs: { '版本': '无散热片' }, price: 1299, marketPrice: 1499, stock: 45 },
      ],
    },
    {
      category: 'psu',
      brand: 'corsair',
      name: 'Corsair RM1000e 1000W 金牌全模组',
      slug: 'corsair-rm1000e',
      isHot: false, isNew: true,
      attrs: [
        { attrName: '功率', attrValue: '1000W' },
        { attrName: '认证', attrValue: '80Plus Gold' },
        { attrName: '模组', attrValue: '全模组' },
      ],
      skus: [{ skuCode: 'CP-9020264-CN', specs: { '版本': '标准版' }, price: 999, marketPrice: 1199, stock: 35 }],
    },
    {
      category: 'case',
      brand: 'cooler-master',
      name: 'Cooler Master MasterBox TD500 Mesh 中塔机箱',
      slug: 'coolermaster-td500-mesh',
      isHot: false,
      attrs: [
        { attrName: '类型', attrValue: '中塔ATX' },
        { attrName: '最大显卡长度', attrValue: '410mm' },
        { attrName: 'CPU散热器限高', attrValue: '165mm' },
      ],
      skus: [
        { skuCode: 'TD500-MESH-BK', specs: { '颜色': '黑色' }, price: 449, marketPrice: 549, stock: 25 },
        { skuCode: 'TD500-MESH-WH', specs: { '颜色': '白色' }, price: 469, marketPrice: 569, stock: 20 },
      ],
    },
    {
      category: 'air-cooler',
      brand: 'cooler-master',
      name: 'Cooler Master Hyper 212 风冷散热器',
      slug: 'coolermaster-hyper212',
      isHot: false,
      attrs: [
        { attrName: '类型', attrValue: '塔式风冷' },
        { attrName: '风扇尺寸', attrValue: '120mm' },
        { attrName: '支持接口', attrValue: 'LGA1700/AM5' },
      ],
      skus: [{ skuCode: 'RR-212S-20PK-R2', specs: { '版本': '黑色版' }, price: 199, marketPrice: 259, stock: 80 }],
    },
  ];

  for (const pd of productSeedData) {
    const { category, brand, attrs, skus, ...productData } = pd;

    const product = await prisma.product.upsert({
      where: { slug: productData.slug },
      update: {
        ...productData,
        categoryId: categories[category],
        brandId: brands[brand],
        status: 'PUBLISHED',
      },
      create: {
        ...productData,
        categoryId: categories[category],
        brandId: brands[brand],
        status: 'PUBLISHED',
        images: '[]',
      },
    });

    // 创建属性
    if (attrs) {
      await prisma.productAttribute.deleteMany({ where: { productId: product.id } });
      await prisma.productAttribute.createMany({
        data: attrs.map((a, i) => ({
          productId: product.id,
          attrName: a.attrName,
          attrValue: a.attrValue,
          sort: i,
        })),
      });
    }

    // 创建 SKU（specs 是 JSON 字段，需序列化）
    for (const sku of skus) {
      const skuData = stringifyJsonFields({ ...sku, productId: product.id, stockWarning: 10 });
      await prisma.productSku.upsert({
        where: { skuCode: sku.skuCode },
        update: skuData as any,
        create: skuData as any,
      });
    }
  }
  console.log(`✅ 示例商品: ${productSeedData.length} 个`);

  // ============================================
  // 5. 兼容规则示例
  // ============================================
  const ruleData = [
    {
      categoryId1: categories['intel-cpu'] || categories['cpu'],
      categoryId2: categories['intel-motherboard'] || categories['motherboard'],
      ruleType: 'SOCKET_MATCH',
      description: 'Intel CPU 插槽必须与主板插槽匹配（LGA1700）',
      requiredSpec: { socket: 'LGA1700' },
    },
    {
      categoryId1: categories['amd-cpu'] || categories['cpu'],
      categoryId2: categories['amd-motherboard'] || categories['motherboard'],
      ruleType: 'SOCKET_MATCH',
      description: 'AMD CPU 插槽必须与主板插槽匹配（AM5）',
      requiredSpec: { socket: 'AM5' },
    },
    {
      categoryId1: categories['motherboard'],
      categoryId2: categories['memory'],
      ruleType: 'MEMORY_TYPE',
      description: '主板内存类型必须与内存类型一致（DDR4/DDR5）',
      requiredSpec: { memoryType: 'DDR5' },
    },
  ];

  for (const rule of ruleData) {
    if (rule.categoryId1 && rule.categoryId2) {
      await prisma.compatibilityRule.create({
        data: stringifyJsonFields(rule) as any,
      });
    }
  }
  console.log(`✅ 兼容规则: ${ruleData.length} 条`);

  // ============================================
  // 6. 运费模板（默认）
  // ============================================
  await prisma.shippingTemplate.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      name: '默认运费模板',
      description: '全国包邮，满199免运费',
      rules: JSON.stringify({
        default: { firstWeight: 1, firstPrice: 15, additionalWeight: 1, additionalPrice: 5 },
        freeThreshold: 199,
      }),
      isDefault: true,
    },
  });
  console.log('✅ 运费模板');

  console.log('\n🎉 数据播种完成！');
  console.log('   管理员: admin@pc-mall.com / admin123');
  console.log('   测试用户: test@pc-mall.com / 123456');
}

main()
  .catch((e) => {
    console.error('❌ 播种失败:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
