// ============================================
// 客户端密码哈希 — 纯 JS
// 密码 = MD5(密钥 + MD5(原始密码))
// 服务端存 bcrypt(密码)，服务端永不见明文
// ============================================

const SECRET = '2639488462';

function md5(s: string): string {
  const R = (x: number, n: number) => (x << n) | (x >>> (32 - n));
  const A = (a: number, b: number) => (a + b) | 0;
  function F(q: number, a: number, b: number, c: number, d: number, x: number, s: number, t: number) { return A(R(A(A(a, q), A(x, t)), s), b); }
  function FF(a: number, b: number, c: number, d: number, x: number, s: number, t: number) { return F((b & c) | (~b & d), a, b, x, s, t); }
  function GG(a: number, b: number, c: number, d: number, x: number, s: number, t: number) { return F((b & d) | (c & ~d), a, b, x, s, t); }
  function HH(a: number, b: number, c: number, d: number, x: number, s: number, t: number) { return F(b ^ c ^ d, a, b, x, s, t); }
  function II(a: number, b: number, c: number, d: number, x: number, s: number, t: number) { return F(c ^ (b | ~d), a, b, x, s, t); }
  const bytes = new TextEncoder().encode(s);
  const b: number[] = Array.from(bytes);
  const ol = b.length; b.push(128);
  while (b.length % 64 !== 56) b.push(0);
  for (let i = 0; i < 8; i++) b.push((ol * 8 >>> (i * 8)) & 255);
  const x = new Array(16).fill(0);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (let i = 0; i < b.length; i += 64) {
    for (let j = 0; j < 16; j++) { const o = i + j * 4; x[j] = b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24); }
    let a = a0, bb = b0, c = c0, d = d0;
    a = FF(a, bb, c, d, x[0], 7, 0xd76aa478); d = FF(d, a, bb, c, x[1], 12, 0xe8c7b756); c = FF(c, d, a, bb, x[2], 17, 0x242070db); bb = FF(bb, c, d, a, x[3], 22, 0xc1bdceee);
    a = FF(a, bb, c, d, x[4], 7, 0xf57c0faf); d = FF(d, a, bb, c, x[5], 12, 0x4787c62a); c = FF(c, d, a, bb, x[6], 17, 0xa8304613); bb = FF(bb, c, d, a, x[7], 22, 0xfd469501);
    a = FF(a, bb, c, d, x[8], 7, 0x698098d8); d = FF(d, a, bb, c, x[9], 12, 0x8b44f7af); c = FF(c, d, a, bb, x[10], 17, 0xffff5bb1); bb = FF(bb, c, d, a, x[11], 22, 0x895cd7be);
    a = FF(a, bb, c, d, x[12], 7, 0x6b901122); d = FF(d, a, bb, c, x[13], 12, 0xfd987193); c = FF(c, d, a, bb, x[14], 17, 0xa679438e); bb = FF(bb, c, d, a, x[15], 22, 0x49b40821);
    a = GG(a, bb, c, d, x[1], 5, 0xf61e2562); d = GG(d, a, bb, c, x[6], 9, 0xc040b340); c = GG(c, d, a, bb, x[11], 14, 0x265e5a51); bb = GG(bb, c, d, a, x[0], 20, 0xe9b6c7aa);
    a = GG(a, bb, c, d, x[5], 5, 0xd62f105d); d = GG(d, a, bb, c, x[10], 9, 0x2441453); c = GG(c, d, a, bb, x[15], 14, 0xd8a1e681); bb = GG(bb, c, d, a, x[4], 20, 0xe7d3fbc8);
    a = GG(a, bb, c, d, x[9], 5, 0x21e1cde6); d = GG(d, a, bb, c, x[14], 9, 0xc33707d6); c = GG(c, d, a, bb, x[3], 14, 0xf4d50d87); bb = GG(bb, c, d, a, x[8], 20, 0x455a14ed);
    a = GG(a, bb, c, d, x[13], 5, 0xa9e3e905); d = GG(d, a, bb, c, x[2], 9, 0xfcefa3f8); c = GG(c, d, a, bb, x[7], 14, 0x676f02d9); bb = GG(bb, c, d, a, x[12], 20, 0x8d2a4c8a);
    a = HH(a, bb, c, d, x[5], 4, 0xfffa3942); d = HH(d, a, bb, c, x[8], 11, 0x8771f681); c = HH(c, d, a, bb, x[11], 16, 0x6d9d6122); bb = HH(bb, c, d, a, x[14], 23, 0xfde5380c);
    a = HH(a, bb, c, d, x[1], 4, 0xa4beea44); d = HH(d, a, bb, c, x[4], 11, 0x4bdecfa9); c = HH(c, d, a, bb, x[7], 16, 0xf6bb4b60); bb = HH(bb, c, d, a, x[10], 23, 0xbebfbc70);
    a = HH(a, bb, c, d, x[13], 4, 0x289b7ec6); d = HH(d, a, bb, c, x[0], 11, 0xeaa127fa); c = HH(c, d, a, bb, x[3], 16, 0xd4ef3085); bb = HH(bb, c, d, a, x[6], 23, 0x4881d05);
    a = HH(a, bb, c, d, x[9], 4, 0xd9d4d039); d = HH(d, a, bb, c, x[12], 11, 0xe6db99e5); c = HH(c, d, a, bb, x[15], 16, 0x1fa27cf8); bb = HH(bb, c, d, a, x[2], 23, 0xc4ac5665);
    a = II(a, bb, c, d, x[0], 6, 0xf4292244); d = II(d, a, bb, c, x[7], 10, 0x432aff97); c = II(c, d, a, bb, x[14], 15, 0xab9423a7); bb = II(bb, c, d, a, x[5], 21, 0xfc93a039);
    a = II(a, bb, c, d, x[12], 6, 0x655b59c3); d = II(d, a, bb, c, x[3], 10, 0x8f0ccc92); c = II(c, d, a, bb, x[10], 15, 0xffeff47d); bb = II(bb, c, d, a, x[1], 21, 0x85845dd1);
    a = II(a, bb, c, d, x[8], 6, 0x6fa87e4f); d = II(d, a, bb, c, x[15], 10, 0xfe2ce6e0); c = II(c, d, a, bb, x[6], 15, 0xa3014314); bb = II(bb, c, d, a, x[13], 21, 0x4e0811a1);
    a = II(a, bb, c, d, x[4], 6, 0xf7537e82); d = II(d, a, bb, c, x[11], 10, 0xbd3af235); c = II(c, d, a, bb, x[2], 15, 0x2ad7d2bb); bb = II(bb, c, d, a, x[9], 21, 0xeb86d391);
    a0 = A(a0, a); b0 = A(b0, bb); c0 = A(c0, c); d0 = A(d0, d);
  }
  const H = (n: number) => ('0000000' + (n >>> 0).toString(16)).slice(-8);
  return (H(a0) + H(b0) + H(c0) + H(d0)).toLowerCase();
}

/** 客户端哈希密码 — 服务端永不见明文 */
export function hashPassword(password: string): string {
  return md5(SECRET + md5(password));
}

/** 生成 Token 指纹：MD5(IP + UserAgent) */
export function tokenFingerprint(ip: string, ua: string): string {
  return md5(ip + '|' + ua).substring(0, 16);
}
