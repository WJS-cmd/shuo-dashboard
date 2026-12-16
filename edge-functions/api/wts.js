/**
 * 北邮工具数据代理 · EdgeOne Pages 边缘函数
 * 路由：/api/wts?t=rooms|shuttle|dining|notices
 *
 * 浏览器直接请求 where-to-study.cn 的部分接口会被跨域拦截（没有 CORS 头），
 * 这里在同源下转发一下，页面里就不需要跳出工作台。
 * 只允许白名单里的公开只读接口，不接受任意 URL。
 */

const UPSTREAM = {
  rooms:   'https://where-to-study.cn/api/get_data',
  shuttle: 'https://where-to-study.cn/api/shuttle-bus',
  dining:  'https://where-to-study.cn/api/dining-hours',
  notices: 'https://where-to-study.cn/api/contest-notices'
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'cache-control': 'no-store'
    }
  });
}

async function handle(request) {
  const url = new URL(request.url);
  const t = url.searchParams.get('t') || '';
  const target = UPSTREAM[t];
  if (!target) return json({ error: 'unknown type' }, 400);

  try {
    const r = await fetch(target, {
      headers: { 'user-agent': 'shuo-dashboard/1.0 (+wts-proxy)' }
    });
    if (!r.ok) return json({ error: 'upstream ' + r.status }, 502);
    const body = await r.text();
    return new Response(body, {
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'access-control-allow-origin': '*',
        'cache-control': (t === 'rooms' || t === 'dining')
          ? 'public, max-age=180, stale-while-revalidate=600'
          : 'public, max-age=300, stale-while-revalidate=600'
      }
    });
  } catch (e) {
    return json({ error: 'fetch failed: ' + String(e) }, 502);
  }
}

export async function onRequest(context) {
  const req = context.request;
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET, OPTIONS',
        'access-control-allow-headers': 'content-type'
      }
    });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return json({ error: 'method not allowed' }, 405);
  return handle(req);
}
