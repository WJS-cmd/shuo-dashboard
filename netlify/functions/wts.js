/**
 * 北邮工具数据代理 · Netlify Functions
 * 路由：/api/wts?t=rooms|shuttle|dining|notices（由 netlify.toml 转发到 /.netlify/functions/wts）
 *
 * 浏览器直接请求 where-to-study.cn 的部分接口会被跨域拦截，这里在同源下转发。
 * 只允许白名单里的公开只读接口，不接受任意 URL。
 */

const UPSTREAM = {
  rooms:   'https://where-to-study.cn/api/get_data',
  shuttle: 'https://where-to-study.cn/api/shuttle-bus',
  dining:  'https://where-to-study.cn/api/dining-hours',
  notices: 'https://where-to-study.cn/api/contest-notices'
};

function json(obj, statusCode = 200) {
  return {
    statusCode,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'cache-control': 'no-store'
    },
    body: JSON.stringify(obj)
  };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET, OPTIONS',
        'access-control-allow-headers': 'content-type'
      },
      body: ''
    };
  }
  if (event.httpMethod !== 'GET' && event.httpMethod !== 'HEAD') {
    return json({ error: 'method not allowed' }, 405);
  }

  const t = (event.queryStringParameters && event.queryStringParameters.t) || '';
  const target = UPSTREAM[t];
  if (!target) return json({ error: 'unknown type' }, 400);

  try {
    const r = await fetch(target, {
      headers: { 'user-agent': 'shuo-dashboard/1.0 (+wts-proxy)' }
    });
    if (!r.ok) return json({ error: 'upstream ' + r.status }, 502);
    const body = await r.text();
    return {
      statusCode: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'access-control-allow-origin': '*',
        'cache-control': (t === 'rooms' || t === 'dining')
          ? 'public, max-age=180, stale-while-revalidate=600'
          : 'public, max-age=300, stale-while-revalidate=600'
      },
      body
    };
  } catch (e) {
    return json({ error: 'fetch failed: ' + String(e) }, 502);
  }
};
