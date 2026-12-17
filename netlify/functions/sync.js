/**
 * 双端同步 · Netlify Functions + Netlify Blobs
 * 路由：/api/sync（由 netlify.toml 无感转发到 /.netlify/functions/sync）
 *
 * 接口与 EdgeOne 版完全一致：
 *   { action: 'register' | 'pull' | 'push' | 'chpass', user, pass, data?, newPass? }
 *
 * Netlify Blobs 会随 Functions 自动配置，不需要额外注册账号或填 Key。
 */

const { connectLambda, getStore } = require('@netlify/blobs');
const { createHash, randomBytes } = require('node:crypto');

const MAX_FAIL = 5;
const LOCK_MS = 5 * 60 * 1000;
const MAX_BYTES = 700 * 1024;

const BASE_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'access-control-allow-origin': '*'
};

function json(obj, statusCode = 200) {
  return { statusCode, headers: BASE_HEADERS, body: JSON.stringify(obj) };
}

/* 默认一致性读（最终一致，写入后几秒内可见）。
   Lambda 兼容模式下拿不到 uncachedEdgeURL，无法做 strong 读，否则会 502。 */
function store() {
  return getStore('dashboard');
}

/* key 里不放明文用户名 */
function hex(s) {
  return createHash('sha256').update(String(s)).digest('hex');
}

function randSalt() {
  return randomBytes(16).toString('hex');
}

/** 与前端 Store.mergeList 同一套规则：按 id 取修改时间更新的那条 */
function mergeList(a, b) {
  const m = new Map();
  for (const it of [...(a || []), ...(b || [])]) {
    if (!it || !it.id) continue;
    const prev = m.get(it.id);
    if (!prev || (it._u || 0) > (prev._u || 0)) m.set(it.id, it);
  }
  return Array.from(m.values());
}

/** 服务端合并，消除「两端同时 push」的竞态。数组逐条合并，单值保留已有 */
function mergeAll(server, client) {
  const out = Object.assign({}, server || {});
  for (const [k, cv] of Object.entries(client || {})) {
    if (k.startsWith('_')) continue;
    const sv = out[k];
    if (Array.isArray(cv)) out[k] = mergeList(Array.isArray(sv) ? sv : [], cv);
    else if (sv === undefined || sv === null) out[k] = cv;
  }
  return out;
}

exports.handler = async (event) => {
  // 经典（Lambda 兼容）函数需要先注入 Blobs 的站点上下文
  connectLambda(event);

  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        ...BASE_HEADERS,
        'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-headers': 'content-type'
      },
      body: ''
    };
  }
  if (event.httpMethod !== 'POST') return json({ error: 'method not allowed' }, 405);

  const s = store();

  let body;
  try {
    const raw = event.isBase64Encoded
      ? Buffer.from(event.body || '', 'base64').toString('utf8')
      : (event.body || '');
    body = JSON.parse(raw);
  } catch {
    return json({ error: '请求格式不对' }, 400);
  }

  const user = String(body.user || '').trim().toLowerCase();
  const pass = String(body.pass || '');
  const action = String(body.action || 'pull');

  if (user.length < 3 || user.length > 32) return json({ error: '用户名需要 3-32 个字符' }, 400);
  if (pass.length < 8) return json({ error: '密码至少 8 位' }, 400);

  const uid = hex('u|' + user);
  const kAuth = `auth/${uid}`;
  const kData = `data/${uid}`;
  const kRate = `rate/${uid}`;

  const get = (k) => s.get(k, { type: 'json' });

  // ── 限流：连续失败太多次就锁一段时间 ──
  const rate = (await get(kRate)) || { n: 0, until: 0 };
  const now = Date.now();
  if (rate.until && now < rate.until) {
    const mins = Math.ceil((rate.until - now) / 60000);
    return json({ error: `密码错误次数过多，请 ${mins} 分钟后再试` }, 429);
  }

  const auth = await get(kAuth);

  // ── 首次使用：把这个用户名注册下来 ──
  if (!auth) {
    if (action !== 'register' && action !== 'push') {
      return json({ error: 'NO_ACCOUNT' }, 404);
    }
    const salt = randSalt();
    await s.setJSON(kAuth, { salt, hash: hex(pass + '|' + salt), createdAt: now });
    await s.setJSON(kData, body.data || {});
    return json({ ok: true, created: true, data: body.data || {} });
  }

  // ── 验密码 ──
  const h = hex(pass + '|' + auth.salt);
  if (h !== auth.hash) {
    const n = (rate.n || 0) + 1;
    await s.setJSON(kRate, { n, until: n >= MAX_FAIL ? now + LOCK_MS : 0 });
    const left = MAX_FAIL - n;
    return json({
      error: left > 0 ? `密码不对，还能试 ${left} 次` : '密码错误次数过多，已锁定 5 分钟'
    }, 401);
  }
  if (rate.n) await s.setJSON(kRate, { n: 0, until: 0 });

  // ── 改密码：只换验证信息，数据一动不动 ──
  if (action === 'chpass') {
    const np = String(body.newPass || '');
    if (np.length < 8) return json({ error: '新密码至少 8 位' }, 400);
    const salt = randSalt();
    await s.setJSON(kAuth, {
      salt, hash: hex(np + '|' + salt), createdAt: auth.createdAt, changedAt: now
    });
    return json({ ok: true, changed: true });
  }

  // ── 拉 ──
  if (action === 'pull') {
    return json({ ok: true, data: (await get(kData)) || {} });
  }

  // ── 推：服务端合并后写回，并把合并结果返给客户端 ──
  if (action === 'push') {
    const raw = JSON.stringify(body.data || {});
    if (raw.length > MAX_BYTES) {
      return json({ error: '数据太大了（超过 700KB）。图片类内容不要参与同步' }, 413);
    }
    const merged = mergeAll((await get(kData)) || {}, body.data || {});
    await s.setJSON(kData, merged);
    return json({ ok: true, data: merged });
  }

  return json({ error: '未知操作' }, 400);
};
