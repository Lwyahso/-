// ============================================
// GET /api/v1/payments/mock-pay — 沙箱模拟支付页
// ============================================

import { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const orderNo = searchParams.get('orderNo') || '未知订单';
  const amount = searchParams.get('amount') || '0';
  const method = searchParams.get('method') || 'ALIPAY';
  const subject = searchParams.get('subject') || '订单支付';

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>沙箱支付 - 装机吧</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .card {
      background: #fff;
      border-radius: 16px;
      padding: 40px;
      max-width: 420px;
      width: 90%;
      box-shadow: 0 20px 60px rgba(0,0,0,0.2);
      text-align: center;
    }
    .icon { font-size: 64px; margin-bottom: 16px; }
    h1 { font-size: 24px; margin-bottom: 8px; color: #333; }
    .badge { display: inline-block; background: #ff9800; color: #fff; padding: 4px 12px; border-radius: 20px; font-size: 12px; margin-bottom: 16px; }
    .order-info { background: #f5f5f5; border-radius: 8px; padding: 16px; margin: 20px 0; text-align: left; }
    .row { display: flex; justify-content: space-between; margin-bottom: 8px; }
    .label { color: #666; }
    .amount { font-size: 32px; font-weight: 700; color: #ff4d4f; margin: 12px 0; }
    .btn { display: block; width: 100%; padding: 14px; border: none; border-radius: 8px; font-size: 18px; font-weight: 600; cursor: pointer; margin-top: 16px; transition: transform 0.1s; }
    .btn:active { transform: scale(0.98); }
    .btn-pay { background: #1677ff; color: #fff; }
    .btn-cancel { background: #f5f5f5; color: #666; margin-top: 8px; }
    .result { margin-top: 16px; font-size: 14px; }
    .result.success { color: #52c41a; }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">${method === 'ALIPAY' ? '💙' : '💚'}</div>
    <h1>${method === 'ALIPAY' ? '支付宝' : '微信支付'}</h1>
    <span class="badge">🧪 沙箱模拟</span>

    <div class="order-info">
      <div class="row">
        <span class="label">订单号</span>
        <span><strong>${orderNo}</strong></span>
      </div>
      <div class="row">
        <span class="label">商品</span>
        <span>${subject}</span>
      </div>
      <div class="row">
        <span class="label">支付方式</span>
        <span>${method === 'ALIPAY' ? '支付宝' : '微信支付'}</span>
      </div>
    </div>

    <div class="amount">¥${parseFloat(amount).toFixed(2)}</div>

    <button class="btn btn-pay" id="payBtn" onclick="handlePay()">
      确认支付 ¥${parseFloat(amount).toFixed(2)}
    </button>
    <button class="btn btn-cancel" onclick="window.close()">取消</button>

    <div id="result" class="result"></div>
  </div>

  <script>
    async function handlePay() {
      const btn = document.getElementById('payBtn');
      btn.disabled = true;
      btn.textContent = '处理中...';

      // 沙箱模式：模拟 1 秒后支付成功
      const resultEl = document.getElementById('result');
      resultEl.className = 'result success';
      resultEl.textContent = '✅ 支付成功！（沙箱模式）';

      // 通知父页面
      if (window.opener) {
        window.opener.postMessage({ type: 'PAYMENT_SUCCESS', orderNo: '${orderNo}' }, '*');
      }

      // 1.5秒后关闭
      setTimeout(() => {
        window.close();
      }, 1500);
    }
  </script>
</body>
</html>`;

  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
