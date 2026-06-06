// ============================================
// 支付接口抽象层
// Phase 1: 沙箱/模拟模式
// ============================================

export interface PaymentParams {
  payUrl?: string;        // 支付宝/微信支付链接
  qrCode?: string;        // 二维码链接
  orderNo: string;
  amount: number;
  method: 'ALIPAY' | 'WECHAT';
}

export interface PaymentNotifyResult {
  success: boolean;
  orderNo: string;
  transactionId: string;
  amount: number;
  rawData: unknown;
}

/**
 * 支付宝网页支付 — 沙箱模式
 * === 商业化注意 ===
 * 上线时替换为 alipay-sdk 真实调用：
 *   const AlipaySdk = require('alipay-sdk').default;
 *   const alipay = new AlipaySdk({ appId, privateKey, alipayPublicKey, ... });
 *   return alipay.exec('alipay.trade.page.pay', { bizContent: {...} });
 */
export async function createAlipayPayment(
  orderNo: string,
  amount: number,
  subject: string
): Promise<PaymentParams> {
  if (process.env.ALIPAY_APP_ID && process.env.ALIPAY_APP_ID !== 'sandbox_app_id') {
    // TODO: 真实支付宝 SDK 集成
    // 此处占位，返回 sandbox 模式
  }

  // 沙箱模式：返回模拟支付页面
  return {
    payUrl: `/api/v1/payments/mock-pay?orderNo=${orderNo}&amount=${amount}&method=ALIPAY&subject=${encodeURIComponent(subject)}`,
    orderNo,
    amount,
    method: 'ALIPAY',
  };
}

/**
 * 微信 JSAPI/Native 支付 — 沙箱模式
 * === 商业化注意 ===
 * 上线时替换为 wechatpay-node-v3 真实调用：
 *   const { Wechatpay } = require('wechatpay-node-v3');
 *   const wxpay = new Wechatpay({ appid, mchid, privateKey, ... });
 *   return wxpay.transactions_native({ ... });
 */
export async function createWechatPayment(
  orderNo: string,
  amount: number,
  description: string
): Promise<PaymentParams> {
  if (process.env.WECHAT_APP_ID && process.env.WECHAT_APP_ID !== 'sandbox_app_id') {
    // TODO: 真实微信支付 SDK 集成
    // 此处占位，返回 sandbox 模式
  }

  // 沙箱模式：返回模拟支付页面
  return {
    payUrl: `/api/v1/payments/mock-pay?orderNo=${orderNo}&amount=${amount}&method=WECHAT&subject=${encodeURIComponent(description)}`,
    orderNo,
    amount,
    method: 'WECHAT',
  };
}

/**
 * 验证支付宝回调签名
 */
export async function verifyAlipayNotify(params: Record<string, string>): Promise<PaymentNotifyResult | null> {
  // 沙箱模式：始终返回成功
  if (!process.env.ALIPAY_PUBLIC_KEY || process.env.ALIPAY_PUBLIC_KEY === 'sandbox_public_key') {
    console.log('[Alipay Mock] Notify received:', params);
    return {
      success: true,
      orderNo: params.out_trade_no || '',
      transactionId: params.trade_no || `mock_txn_${Date.now()}`,
      amount: parseFloat(params.total_amount || '0'),
      rawData: params,
    };
  }
  // TODO: 正式验签逻辑
  return null;
}

/**
 * 验证微信支付回调签名
 */
export async function verifyWechatNotify(body: string, signature: string): Promise<PaymentNotifyResult | null> {
  // 沙箱模式：始终返回成功
  if (!process.env.WECHAT_API_V3_KEY || process.env.WECHAT_API_V3_KEY === 'sandbox_api_v3_key') {
    console.log('[Wechat Mock] Notify received:', body);
    const data = JSON.parse(body);
    return {
      success: true,
      orderNo: data.out_trade_no || '',
      transactionId: data.transaction_id || `mock_txn_${Date.now()}`,
      amount: (data.amount?.total || 0) / 100, // 微信金额单位为分
      rawData: data,
    };
  }
  // TODO: 正式验签逻辑（wechatpay-node-v3 内置验签）
  return null;
}
