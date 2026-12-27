import {verifyGoogle} from './gis-sheets-worker.mjs';
import games from '../games/games.json';

// Temporarily lock Mega Combo 31 (set to false to re-enable)
export const COMBO_31_LOCKED = true;

const reply = (data, status = 200) => Response.json(data, {
  status, headers: {'Cache-Control': 'no-store'}
});
export function publicSteamOrder(row) {
  return {
    ...row, id: row.orderId,
    plan: row.gameId === 'combo_31' ? 'combo_31' : 'game_' + row.gameId,
    amount: row.price,
    title: row.gameId === 'combo_31' ? 'Gói Siêu Combo (31 Game Steam AAA)' :
      games.find(game => String(game.id) === String(row.gameId))?.name || 'Game Steam Offline',
    createdAt: row.createdAt?.includes('T') ? row.createdAt : row.createdAt?.replace(' ', 'T') + 'Z'
  };
}

const USER_CARD = 'v2.vlNJUOlkuwpi92MtRWvRqzLoNsC8z%2F02kcf4S7V9kGqecQqee99Ic8%2Bq5CcHEt7AX9aW%2FvG0orQ6vvs3Tnm9zA%3D%3D';
const UPSTREAM_TOKEN = '2af6277dc0091a0f492b10be6e868522674a68558bbe6bb56f7f67b858c909cb';
const UPSTREAM_COOKIE = `userCard=${USER_CARD}; token=${UPSTREAM_TOKEN}`;
const UPSTREAM_ENDPOINT = 'https://a.zuhaox.cn/addons/cms/api/getEmail';
const LICENSE_GAS_URL = 'https://script.google.com/macros/s/AKfycbzsJ4SvFtnCRROeB3SZHNcq65oReT-wlBQJlwF9eG4WUsDI9cJT4JuXLLuH9Y6TYZdRJg/exec';
const LICENSE_BANK = { bank: 'MB', account: '0000125042003', name: 'NGUYEN VAN KIEN' };
const LICENSE_PLANS = { trial_1: 10000, trial_3: 20000, trial_7: 50000, lifetime: 100000 };

async function hydrateLicenseOrder(row) {
  let status = 'PENDING';
  let key = '';
  let amount = Number(row.amount) || LICENSE_PLANS[row.plan] || 100000;
  let plan = Object.hasOwn(LICENSE_PLANS, row.plan) ? row.plan : 'lifetime';
  try {
    const res = await fetch(
      `${LICENSE_GAS_URL}?action=check_order&orderId=${encodeURIComponent(row.order_id)}&token=${encodeURIComponent(row.secret_token)}`,
      { signal: AbortSignal.timeout(8000) }
    );
    const data = await res.json().catch(() => null);
    if (data && (data.success || data.status === 'UNDERPAID')) {
      status = String(data.status || 'PENDING').toUpperCase();
      if (data.key) key = String(data.key);
      if (Number(data.amount) > 0) amount = Number(data.amount);
      if (data.tier && Object.hasOwn(LICENSE_PLANS, data.tier)) plan = data.tier;
      else if (amount === 10000) plan = 'trial_1';
      else if (amount === 20000) plan = 'trial_3';
      else if (amount === 50000) plan = 'trial_7';
      else if (amount === 100000) plan = 'lifetime';
    }
  } catch {}
  const createdAt = row.created_at?.includes('T') ? row.created_at : String(row.created_at || '').replace(' ', 'T') + 'Z';
  return {
    id: row.order_id,
    plan,
    amount,
    status,
    createdAt: Number.isFinite(Date.parse(createdAt)) ? createdAt : new Date().toISOString(),
    key,
    platform: row.platform || 'windows',
    payment: LICENSE_BANK
  };
}

const ACCOUNT_TO_YZID = {
  'Qingning0115': '9746',
  '1636440': '9746',
  'silent_hill': '9746',
  'Aereww111': '18159',
  '2322010': '18159',
  'god_of_war': '18159',
  'whkzw21078': '33285',
  'whkzw21078_b': '9041',
  'combo_31': '33285',
  '1659040': '33285',
  'hitman_woa': '33285',
  '33285': '33285',
  '28951': '28951',
  'shuaihua20251001': '28715',
  '1091500': '28715',
  'cyberpunk_2077': '28715',
  '5z8uk9iff': '27630',
  '1817190': '27630',
  'spiderman_miles': '27630',
  'smzh44444': '21810',
  'h3z2k_mw4': '21810',
  '1938090': '21810',
  'cod_mw': '21810',
  'kbe140289': '18309',
  '3321460': '18309',
  'crimson_desert': '18309',
  'xiaofang215': '15052',
  'xiaofang215_2': '8885',
  'xiaofang215_3': '8530',
  '2638890': '15052',
  '761620': '15052',
  'onimusha': '15052',
  'frq844042': '13604',
  '1942280': '13604',
  'brotato': '13604',
  '289070': '12273',
  'civ_6': '12273',
  'civ6_vip': '12273',
  'kwxmktz49': '10371',
  '2103140': '10371',
  'magicraft': '10371',
  'vxl557811': '13594',
  '2012510': '13594',
  'stormgate': '13594',
  'C5750483': '35507',
  '1643320': '35507',
  'stalker_2': '35507',
  'mxe725940': '38728',
  '3764200': '38728',
  '1888930': '38728',
  're9': '38728',
  'tlou1': '38728'
};

function translateUpstreamError(rawMsg) {
  if (!rawMsg || typeof rawMsg !== 'string') {
    return 'Chưa nhận được mã từ Steam. Vui lòng thử lại sau giây lát.';
  }
  if (rawMsg.includes('租用记录不存在')) {
    return 'Đơn hàng chưa được kích hoạt hoặc đã hết hạn thuê. Vui lòng liên hệ Admin.';
  }
  if (rawMsg.includes('当日获取次数已用完') || rawMsg.includes('次数已用完')) {
    return 'Hạn mức lấy mã hôm nay của tài khoản này đã hết. Vui lòng liên hệ shop để hỗ trợ cấp slot mới.';
  }
  if (rawMsg.includes('卡密已过期') || rawMsg.includes('卡密不存在') || rawMsg.includes('过期') || rawMsg.includes('不存在')) {
    return 'Tài khoản hiện đang bảo trì. Vui lòng liên hệ Admin để đổi tài khoản mới.';
  }
  if (rawMsg.includes('频繁') || rawMsg.includes('过于频繁')) {
    return 'Thao tác quá nhanh. Vui lòng đợi 3 giây trước khi lấy lại mã.';
  }
  if (rawMsg.includes('密码错误') || rawMsg.includes('账号错误') || rawMsg.includes('封禁') || rawMsg.includes('冻结')) {
    return 'Tài khoản đang được cập nhật hoặc đổi mật khẩu. Vui lòng liên hệ Admin để được hỗ trợ.';
  }
  if (rawMsg.includes('验证码') || rawMsg.includes('获取失败') || rawMsg.includes('未收到')) {
    return 'Chưa nhận được mã xác nhận mới từ Steam. Hãy chắc chắn bạn đã bấm "Đăng nhập" trên Steam PC rồi thử lại.';
  }
  if (/[\u4e00-\u9fa5]/.test(rawMsg)) {
    return 'Hệ thống Steam đang bận hoặc tài khoản đang cập nhật, vui lòng thử lại sau giây lát.';
  }
  return rawMsg;
}

// Map of exhausted slots: key -> expiry timestamp (24h)
const exhaustedSlots = new Map();
let lastUpstreamScan = 0;
const SCAN_INTERVAL_MS = 30000;

export async function scanUpstreamStock(force = false) {
  const now = Date.now();
  if (!force && (now - lastUpstreamScan < SCAN_INTERVAL_MS)) {
    return;
  }
  lastUpstreamScan = now;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const res = await fetch('https://a.zuhaox.cn/', {
      signal: controller.signal,
      headers: {
        'Cookie': UPSTREAM_COOKIE,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    clearTimeout(timer);

    if (!res.ok) return;
    const html = await res.text();
    const regex = /id=["']textToCopy(\d+)["']\s+value=["']([^"']+)["'][\s\S]*?id=["']span_\1["']>(\d+)<\/span>/g;

    const accountMaxRemaining = new Map();
    const yzidRemaining = new Map();
    let m;
    while ((m = regex.exec(html)) !== null) {
      const yzid = m[1];
      const account = m[2];
      const remaining = parseInt(m[3], 10);
      yzidRemaining.set(yzid, remaining);
      const prev = accountMaxRemaining.get(account) ?? -1;
      if (remaining > prev) {
        accountMaxRemaining.set(account, remaining);
      }
    }

    for (const [yzid, remaining] of yzidRemaining.entries()) {
      const expireTime = now + 24 * 3600 * 1000;
      if (remaining <= 0) {
        exhaustedSlots.set(yzid, expireTime);
        for (const [k, v] of Object.entries(ACCOUNT_TO_YZID)) {
          if (v === yzid) exhaustedSlots.set(k, expireTime);
        }
      } else {
        exhaustedSlots.delete(yzid);
        for (const [k, v] of Object.entries(ACCOUNT_TO_YZID)) {
          if (v === yzid) exhaustedSlots.delete(k);
        }
      }
    }

    for (const [account, maxRemaining] of accountMaxRemaining.entries()) {
      const expireTime = now + 24 * 3600 * 1000;
      if (maxRemaining <= 0) {
        exhaustedSlots.set(account, expireTime);
        for (const [k, v] of Object.entries(ACCOUNT_TO_YZID)) {
          if (k === account) exhaustedSlots.set(k, expireTime);
        }
      } else {
        exhaustedSlots.delete(account);
        for (const [k, v] of Object.entries(ACCOUNT_TO_YZID)) {
          if (k === account) exhaustedSlots.delete(k);
        }
      }
    }

    const whkRemaining = accountMaxRemaining.get('whkzw21078') ?? 0;
    if (whkRemaining > 0) {
      exhaustedSlots.delete('combo_31');
      exhaustedSlots.delete('combo');
      exhaustedSlots.delete('whkzw21078');
      exhaustedSlots.delete('1659040');
      exhaustedSlots.delete('hitman_woa');
      exhaustedSlots.delete('33285');
    } else if (accountMaxRemaining.has('whkzw21078') && whkRemaining <= 0) {
      const expireTime = now + 24 * 3600 * 1000;
      exhaustedSlots.set('combo_31', expireTime);
      exhaustedSlots.set('combo', expireTime);
      exhaustedSlots.set('whkzw21078', expireTime);
      exhaustedSlots.set('1659040', expireTime);
    }
  } catch (err) {
    // Upstream network hiccup, fallback to memory
  }
}

export function getExhaustedList() {
  const now = Date.now();
  const list = [];
  for (const [key, expireTime] of exhaustedSlots.entries()) {
    if (now >= expireTime) {
      exhaustedSlots.delete(key);
    } else {
      list.push({
        id: key,
        expireTime,
        remainingHours: Math.max(1, Math.ceil((expireTime - now) / 3600000))
      });
    }
  }
  return list;
}

const VERIFIED_SLOT_YZIDS = {"slot-combo-2":"9041","slot-onimusha-2":"8885","slot-onimusha-3":"8530","slot-hitman-2":"9041"};

const guardCache = new Map(); // key: yzid, value: { code, timestamp }

async function handleSteamGuard(request, env) {
  try {
    const body = await request.json().catch(() => ({}));
    const account = String(body.account || '').trim();
    const gameId = String(body.gameId || '').trim();
    const slotId = String(body.slotId || '').trim();
    const orderId = String(body.orderId || '').trim();

    let yzid = body.yzid;
    if (!yzid && account) yzid = ACCOUNT_TO_YZID[account];
    if (!yzid && gameId) yzid = ACCOUNT_TO_YZID[gameId];
    if (!yzid && slotId) yzid = ACCOUNT_TO_YZID[slotId];
    if (orderId && env.STEAM_DB) {
      try {
        const row = await env.STEAM_DB.prepare(
          'SELECT s.id AS stock_id, s.username, o.product_id FROM steam_orders o LEFT JOIN steam_stock s ON s.order_id=o.id WHERE o.id=?'
        ).bind(orderId).first();
        if (row?.stock_id && VERIFIED_SLOT_YZIDS[row.stock_id]) yzid = VERIFIED_SLOT_YZIDS[row.stock_id];
        else if (row?.username) yzid = ACCOUNT_TO_YZID[row.username] || yzid;
        if (!yzid && row?.product_id) yzid = ACCOUNT_TO_YZID[row.product_id];
      } catch {}
    }

    if (!yzid) {
      yzid = '9746';
    }

    // Anti-burn quota protection: Reuse code retrieved within 60 seconds without calling upstream
    const yzidKey = String(yzid);
    const cached = guardCache.get(yzidKey);
    const now = Date.now();
    if (cached && (now - cached.timestamp < 60000)) {
      return Response.json({
        ok: true,
        code: cached.code,
        source: 'cache',
        account,
        remainingSec: Math.ceil((60000 - (now - cached.timestamp)) / 1000)
      }, {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store'
        }
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);

    const upstreamRes = await fetch(UPSTREAM_ENDPOINT, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'Cookie': UPSTREAM_COOKIE,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      body: new URLSearchParams({ yzid: yzidKey }).toString()
    });
    clearTimeout(timer);

    const data = await upstreamRes.json().catch(() => null);
    if (data && data.code === 1 && data.data) {
      const code = String(data.data).trim();
      guardCache.set(yzidKey, { code, timestamp: Date.now() });
      return Response.json({
        ok: true,
        code,
        source: 'upstream',
        account
      }, {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store'
        }
      });
    }

    const rawMsg = String(data?.msg || '');
    if (rawMsg.includes('当日获取次数已用完') || rawMsg.includes('次数已用完')) {
      const expireTime = Date.now() + 24 * 3600 * 1000;
      if (account) exhaustedSlots.set(account, expireTime);
      if (gameId) exhaustedSlots.set(gameId, expireTime);
      if (slotId) exhaustedSlots.set(slotId, expireTime);
      exhaustedSlots.set(yzidKey, expireTime);
      for (const [k, v] of Object.entries(ACCOUNT_TO_YZID)) {
        if (v === yzidKey) exhaustedSlots.set(k, expireTime);
      }

      if (env?.STEAM_DB) {
        try {
          await env.STEAM_DB.prepare(
            'CREATE TABLE IF NOT EXISTS steam_exhausted (key TEXT PRIMARY KEY, expire_time INTEGER NOT NULL)'
          ).run();
          const targetKey = gameId || account || yzidKey;
          await env.STEAM_DB.prepare(
            'INSERT OR REPLACE INTO steam_exhausted (key, expire_time) VALUES (?, ?)'
          ).bind(targetKey, expireTime).run();
        } catch {}
      }

      return Response.json({
        ok: false,
        exhausted: true,
        error: 'QUOTA_EXHAUSTED',
        message: 'Hạn mức lấy mã hôm nay của tài khoản này đã hết (5 lần/ngày). Đơn hàng tự động gắn mác TẠM HẾT HÀNG 24H để chờ hệ thống hồi lượt. Vui lòng liên hệ Admin để nhận tài khoản thủ công thay thế!',
        rawMsg: data?.msg,
        remainingHours: 24,
        expireTime
      }, {
        status: 400,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store'
        }
      });
    }

    const errorMsg = translateUpstreamError(data?.msg);
    return Response.json({
      ok: false,
      error: 'UPSTREAM_NO_CODE',
      message: errorMsg,
      rawMsg: data?.msg
    }, {
      status: 400,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store'
      }
    });
  } catch (err) {
    return Response.json({
      ok: false,
      error: 'TIMEOUT_OR_NETWORK',
      message: 'Không thể kết nối máy chủ cấp mã lúc này. Vui lòng bấm thử lại.'
    }, {
      status: 504,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store'
      }
    });
  }
}

export async function steamPaymentRoute(request, env) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/steam/')) return null;

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      }
    });
  }

  if (url.pathname === '/api/steam/guard' && request.method === 'POST') {
    return handleSteamGuard(request, env);
  }

  if (url.pathname === '/api/steam/stock-status' && (request.method === 'GET' || request.method === 'POST')) {
    await scanUpstreamStock().catch(() => {});
    if (env?.STEAM_DB) {
      try {
        await env.STEAM_DB.prepare(
          'CREATE TABLE IF NOT EXISTS steam_exhausted (key TEXT PRIMARY KEY, expire_time INTEGER NOT NULL)'
        ).run();
        const now = Date.now();
        await env.STEAM_DB.prepare('DELETE FROM steam_exhausted WHERE expire_time <= ?').bind(now).run();
        for (const [key] of Object.entries(ACCOUNT_TO_YZID)) {
          if (!exhaustedSlots.has(key)) {
            await env.STEAM_DB.prepare('DELETE FROM steam_exhausted WHERE key = ?').bind(key).run().catch(() => {});
          }
        }
        const { results } = await env.STEAM_DB.prepare('SELECT key, expire_time FROM steam_exhausted').all();
        if (results && results.length) {
          for (const row of results) {
            exhaustedSlots.set(row.key, row.expire_time);
          }
        }
      } catch {}
    }

    const list = getExhaustedList();
    return Response.json({
      ok: true,
      exhausted: list.map(x => x.id),
      details: list
    }, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store'
      }
    });
  }

  if (url.pathname === '/api/steam/scan-stock') {
    await scanUpstreamStock(true).catch(() => {});
    if (env?.STEAM_DB) {
      try {
        const now = Date.now();
        await env.STEAM_DB.prepare('DELETE FROM steam_exhausted WHERE expire_time <= ?').bind(now).run().catch(() => {});
        for (const [key] of Object.entries(ACCOUNT_TO_YZID)) {
          if (!exhaustedSlots.has(key)) {
            await env.STEAM_DB.prepare('DELETE FROM steam_exhausted WHERE key = ?').bind(key).run().catch(() => {});
          }
        }
      } catch {}
    }
    const list = getExhaustedList();
    return Response.json({
      ok: true,
      scanned: true,
      exhausted: list.map(x => x.id),
      details: list
    }, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store'
      }
    });
  }

  if (Number(request.headers.get('Content-Length') || 0) > 16384) return reply({ok: false}, 413);
  if (!env.STEAM_DB || !env.PAYMENT_ACCOUNT || !env.SEPAY_WEBHOOK_SECRET ||
      !env.GOOGLE_CLIENT_ID) return reply({ok: false, error: 'NOT_CONFIGURED'}, 503);
  if (request.method === 'POST' && url.pathname === '/api/steam/webhook') {
    if (request.headers.get('Authorization') !== 'Apikey ' + env.SEPAY_WEBHOOK_SECRET) {
      return reply({ok: false}, 401);
    }
    const event = await request.json();
    const content = String(event.content || '');
    const orderId = content.match(/\bSG[A-F0-9]{24}\b/i)?.[0]?.toUpperCase();
    if (event.transferType !== 'in' || String(event.accountNumber) !== env.PAYMENT_ACCOUNT ||
        !Number.isSafeInteger(event.transferAmount) || event.transferAmount <= 0 ||
        !Number.isSafeInteger(event.id) || event.id <= 0 || !orderId) {
      return reply({success: true, accepted: false});
    }
    const order = await env.STEAM_DB.prepare('SELECT amount FROM steam_orders WHERE id = ?')
      .bind(orderId).first();
    if (!order || order.amount !== event.transferAmount) return reply({success: true, accepted: false});
    // The insert and both triggers commit atomically. Unique transaction/order IDs prevent replay.
    await env.STEAM_DB.prepare(
      'INSERT OR IGNORE INTO steam_transactions(id,order_id,amount) VALUES(?,?,?)'
    ).bind(String(event.id), orderId, event.transferAmount).run();
    return reply({success: true});
  }
  if (request.headers.get('Origin') !== url.origin) return reply({ok: false}, 403);
  if (request.method !== 'POST') return reply({ok: false}, 405);
  const auth = request.headers.get('Authorization') || '';
  const owner = await verifyGoogle(auth.startsWith('Bearer ') ? auth.slice(7) : '', env.GOOGLE_CLIENT_ID);
  if (!owner) return reply({ok: false}, 401);
  const body = await request.json();
  if (url.pathname === '/api/steam/license-platforms') {
    if (body.orderId !== undefined) {
      if (!/^VTCH-[A-Z0-9-]{1,58}$/.test(body.orderId) ||
          !['windows','macos','steam-deck','linux'].includes(body.platform)) {
        return reply({ok: false}, 400);
      }
      // Instruction preferences cannot grant access to a license or change payment status.
      await env.STEAM_DB.prepare(
        'INSERT INTO license_platforms(owner,order_id,platform) VALUES(?,?,?) ON CONFLICT(owner,order_id) DO NOTHING'
      ).bind(owner, body.orderId, body.platform).run();
    }
    const {results} = await env.STEAM_DB.prepare(
      'SELECT order_id AS orderId,platform FROM license_platforms WHERE owner=?'
    ).bind(owner).all();
    return reply({ok: true, platforms: results});
  }
  if (url.pathname === '/api/steam/license-orders') {
    if (body.orderId !== undefined) {
      const oid = String(body.orderId || '').trim().toUpperCase();
      const token = String(body.secretToken || '').trim();
      const platform = ['windows','macos','steam-deck','linux'].includes(body.platform) ? body.platform : 'windows';
      const plan = Object.hasOwn(LICENSE_PLANS, body.plan) ? body.plan : 'lifetime';
      const amount = Number.isSafeInteger(Number(body.amount)) && Number(body.amount) > 0 ? Number(body.amount) : LICENSE_PLANS[plan];
      if (!/^VTCH-[A-Z0-9-]{1,58}$/.test(oid) || !/^[a-f0-9]{16,64}$/i.test(token)) {
        return reply({ok: false, error: 'INVALID_LICENSE_ORDER'}, 400);
      }
      await env.STEAM_DB.prepare(
        'INSERT INTO license_orders(order_id,owner,plan,amount,secret_token,platform) VALUES(?,?,?,?,?,?) ON CONFLICT(order_id) DO NOTHING'
      ).bind(oid, owner, plan, amount, token.toLowerCase(), platform).run();
      return reply({ok: true, saved: true});
    }
    const {results} = await env.STEAM_DB.prepare(
      'SELECT order_id,plan,amount,secret_token,platform,created_at FROM license_orders WHERE owner=? ORDER BY created_at DESC LIMIT 25'
    ).bind(owner).all();
    const hydrated = await Promise.all((results || []).map(hydrateLicenseOrder));
    return reply({ok: true, orders: hydrated});
  }
  if (url.pathname === '/api/steam/license-order') {
    const oid = String(body.orderId || '').trim().toUpperCase();
    if (!/^VTCH-[A-Z0-9-]{1,58}$/.test(oid)) return reply({ok: false}, 400);
    const row = await env.STEAM_DB.prepare(
      'SELECT order_id,plan,amount,secret_token,platform,created_at FROM license_orders WHERE order_id=? AND owner=?'
    ).bind(oid, owner).first();
    if (!row) return reply({ok: false}, 404);
    const order = await hydrateLicenseOrder(row);
    return reply({ok: true, order});
  }
  if (url.pathname === '/api/steam/orders') {
    const {results} = await env.STEAM_DB.prepare(
      'SELECT id AS orderId,product_id AS gameId,amount AS price,status,created_at AS createdAt FROM steam_orders WHERE owner=? ORDER BY created_at DESC'
    ).bind(owner).all();
    return reply({ok: true, orders: results.map(publicSteamOrder)});
  }
  if (url.pathname === '/api/steam/checkout') {
    if (COMBO_31_LOCKED && (body.gameId === 'combo_31' || body.gameId === 'combo')) {
      return reply({
        ok: false,
        error: 'PRODUCT_LOCKED',
        message: 'Gói Siêu Combo 31 hiện đang tạm khóa. Vui lòng chọn game khác hoặc liên hệ Admin.'
      }, 423);
    }
    await scanUpstreamStock().catch(() => {});
    if (exhaustedSlots.has(String(body.gameId))) {
      return reply({
        ok: false,
        error: 'OUT_OF_STOCK',
        message: 'Tài khoản game này đã hết 5 lượt cấp mã Steam Guard hôm nay. Đơn hàng tạm hết hàng trong 24h. Vui lòng liên hệ Admin để được cấp tài khoản thủ công.'
      }, 410);
    }
    const product = body.gameId === 'combo_31' ? {price: 100000} :
      games.some(game => String(game.id) === String(body.gameId)) ? {price: 50000} : null;
    if (!product || !Number.isSafeInteger(product.price) || product.price <= 0 ||
        typeof body.requestId !== 'string' || !/^[\w-]{16,64}$/.test(body.requestId)) {
      return reply({ok: false, error: 'INVALID_PRODUCT'}, 400);
    }
    // Shared offline Steam accounts: allow checkout whenever at least one account exists for this product
    // (free slot preferred, or any existing shared account if upstream quota is still available).
    const stock = await env.STEAM_DB.prepare(
      'SELECT id FROM steam_stock WHERE product_id = ? ORDER BY (order_id IS NULL) DESC, id LIMIT 1'
    ).bind(String(body.gameId)).first();
    if (!stock) return reply({ok: false, error: 'OUT_OF_STOCK'}, 409);
    const pending = await env.STEAM_DB.prepare(
      "SELECT COUNT(*) AS total FROM steam_orders WHERE owner=? AND status='PENDING' AND created_at>datetime('now','-1 hour')"
    ).bind(owner).first();
    if (pending.total >= 5) return reply({ok: false, error: 'TOO_MANY_PENDING_ORDERS'}, 429);
    const id = 'SG' + crypto.randomUUID().replaceAll('-', '').slice(0, 24).toUpperCase();
    await env.STEAM_DB.prepare(
      'INSERT OR IGNORE INTO steam_orders(id,owner,product_id,amount,request_id) VALUES(?,?,?,?,?)'
    ).bind(id, owner, String(body.gameId), product.price, body.requestId).run();
    const order = await env.STEAM_DB.prepare(
      'SELECT id AS orderId,product_id AS gameId,amount AS price,status FROM steam_orders WHERE owner=? AND request_id=?'
    ).bind(owner, body.requestId).first();
    return reply({ok: true, order});
  }
  if (url.pathname === '/api/steam/order') {
    const order = await env.STEAM_DB.prepare(
      'SELECT id AS orderId,product_id AS gameId,amount AS price,status,created_at AS createdAt FROM steam_orders WHERE id=? AND owner=?'
    ).bind(String(body.orderId || ''), owner).first();
    if (!order) return reply({ok: false}, 404);
    if (order.status === 'PAID') {
      let stock = await env.STEAM_DB.prepare(
        'SELECT username AS account,password FROM steam_stock WHERE order_id=?'
      ).bind(order.orderId).first();
      if (!stock) {
        stock = await env.STEAM_DB.prepare(
          'SELECT username AS account,password FROM steam_stock WHERE product_id=? ORDER BY id LIMIT 1'
        ).bind(order.gameId).first();
      }
      if (stock) Object.assign(order, stock);
      else order.status = 'AWAITING_STOCK';
    }
    return reply({ok: true, order: publicSteamOrder(order)});
  }
  return reply({ok: false}, 404);
}
