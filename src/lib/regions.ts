// ============================================
// 中国省市区完整数据 — 基于 china-area-data
// 涵盖 34 个省、300+ 市、2800+ 区县
// ============================================

import areaData from 'china-area-data';

export interface RegionOption {
  value: string;
  label: string;
  children?: RegionOption[];
}

// china-area-data 结构：
// '86' → { '110000': '北京市', '120000': '天津市', ... }  省级
// '110000' → { '110100': '北京市' }                       市级
// '110100' → { '110101': '东城区', '110102': '西城区', ... } 区县级

function buildTree(): RegionOption[] {
  const data = areaData as Record<string, Record<string, string>>;
  const provinces: RegionOption[] = [];

  // 遍历省级
  for (const [provinceCode, provinceName] of Object.entries(data['86'] || {})) {
    const cities: RegionOption[] = [];
    const cityMap = data[provinceCode];

    if (cityMap) {
      for (const [cityCode, cityName] of Object.entries(cityMap)) {
        const districts: RegionOption[] = [];
        const districtMap = data[cityCode];

        if (districtMap) {
          for (const [_dCode, districtName] of Object.entries(districtMap)) {
            districts.push({ value: districtName, label: districtName });
          }
        }

        // 没有区县数据的就当自身是一个区
        if (districts.length === 0) {
          districts.push({ value: cityName, label: cityName });
        }

        cities.push({
          value: cityName,
          label: cityName,
          children: districts,
        });
      }
    }

    // 直辖市没有子城市
    if (cities.length === 0) {
      cities.push({
        value: provinceName,
        label: provinceName,
        children: [{ value: provinceName, label: provinceName }],
      });
    }

    provinces.push({
      value: provinceName,
      label: provinceName,
      children: cities,
    });
  }

  return provinces;
}

let cached: RegionOption[] | null = null;
export function getRegions(): RegionOption[] {
  if (!cached) cached = buildTree();
  return cached;
}

export default getRegions();
