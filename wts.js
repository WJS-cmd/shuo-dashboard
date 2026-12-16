/* ═══════════════════════════════════════════════════════════
   WTS · 北邮工具（工作台内置版）
   把 Where To Study（GPL-3.0）里公开可用的查询搬进校内页：
   空教室 · 两校区班车 · 服务时间 · 竞赛通知 · 校内平台 · 世界时钟
   数据由同源 /api/wts 代理刷新；没网时退回上次缓存。
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var TTL = 5 * 60 * 1000;
  var UP = {
    rooms: 'https://where-to-study.cn/api/get_data',
    dining: 'https://where-to-study.cn/api/dining-hours',
    shuttle: 'https://where-to-study.cn/api/shuttle-bus',
    notices: 'https://where-to-study.cn/api/contest-notices'
  };
  var TAB_NAME = { rooms: '空教室', shuttle: '班车', dining: '服务时间', notices: '竞赛通知', links: '校内平台', clock: '世界时钟' };

  var LINKS = [
    {"n":"本科教务","d":"jwgl.bupt.edu.cn","u":"https://jwgl.bupt.edu.cn/jsxsd/framework/xsMain_bjyddx.jsp","c":"校内服务","s":"选课、成绩与培养方案等本科教务服务。"},
    {"n":"北邮邮箱","d":"mail.bupt.edu.cn","u":"https://mail.bupt.edu.cn/cgi-bin/loginpage","c":"校内服务","s":"北京邮电大学校园邮箱登录入口。"},
    {"n":"教学云平台","d":"ucloud.bupt.edu.cn","u":"https://ucloud.bupt.edu.cn/#/","c":"校内服务","s":"课程资源、作业与教学活动入口。"},
    {"n":"北邮 WebVPN","d":"webvpn.bupt.edu.cn","u":"https://webvpn.bupt.edu.cn/login","c":"校内服务","s":"校外访问校内服务与受限资源。"},
    {"n":"大创平台","d":"win.bupt.edu.cn","u":"https://win.bupt.edu.cn/","c":"校内服务","s":"大学生创新创业训练项目管理平台。"},
    {"n":"图书馆电子资源访问平台","d":"libcon.bupt.edu.cn","u":"https://libcon.bupt.edu.cn/login","c":"校内服务","s":"校外访问图书馆数据库与电子资源。"},
    {"n":"图书馆系统","d":"lib.bupt.edu.cn","u":"https://lib.bupt.edu.cn/","c":"校内服务","s":"馆藏检索、读者服务与图书馆资讯入口。"},
    {"n":"迎新系统","d":"welcome.bupt.edu.cn","u":"https://welcome.bupt.edu.cn/","c":"校内服务","s":"新生通知、学号查询与报到相关信息入口。"},
    {"n":"统一身份认证","d":"auth.bupt.edu.cn","u":"https://auth.bupt.edu.cn/","c":"校内服务","s":"北邮统一身份认证与关联服务登录入口。"},
    {"n":"企业微信","d":"nic.bupt.edu.cn","u":"https://nic.bupt.edu.cn/fwzx/xxfw/qywx.htm","c":"校内服务","s":"北邮企业微信安装、激活与使用说明。"},
    {"n":"校园网自服务","d":"netaccount.bupt.edu.cn","u":"https://netaccount.bupt.edu.cn/","c":"校内服务","s":"校园网上网账号、密码与网络服务管理。"},
    {"n":"校园 VPN","d":"vpn.bupt.edu.cn","u":"https://vpn.bupt.edu.cn/","c":"校内服务","s":"从校外远程接入校园网络的登录入口。"},
    {"n":"信息门户","d":"my.bupt.edu.cn","u":"http://my.bupt.edu.cn/","c":"校内服务","s":"校内通知与综合信息服务入口。"},
    {"n":"北邮第二课堂（管理端）","d":"dekt.bupt.edu.cn","u":"https://dekt.bupt.edu.cn","c":"校内服务","s":"发布和管理第二课堂活动，供教师、学生干部与社团负责人使用。"},
    {"n":"北邮第二课堂（学生入口）","d":"dekt.bupt.edu.cn","u":"https://dekt.bupt.edu.cn/qr","c":"校内服务","s":"打开第二课堂微信小程序码，用于学生报名与签到。"},
    {"n":"网上服务大厅","d":"service.bupt.edu.cn","u":"https://service.bupt.edu.cn/","c":"校内服务","s":"在线办理入校申请、学生证补办等校内事项。"},
    {"n":"软件正版化平台","d":"software.bupt.edu.cn","u":"https://software.bupt.edu.cn","c":"校内服务","s":"获取学校提供的 Windows、Office 等正版软件。"},
    {"n":"图书馆/教三楼空间预约","d":"order.bupt.edu.cn","u":"https://order.bupt.edu.cn","c":"校内服务","s":"预约图书馆研讨间及相关学习空间。"},
    {"n":"CARSI 平台","d":"idp.bupt.edu.cn","u":"https://idp.bupt.edu.cn","c":"校内服务","s":"通过统一身份认证访问教育科研资源。"},
    {"n":"BUPT 生存指南 · 常用网站","d":"guide.byrdocs.org","u":"https://guide.byrdocs.org/%E5%AD%A6%E4%B9%A0%E7%94%9F%E6%B4%BB/%E5%B8%B8%E7%94%A8%E7%BD%91%E7%AB%99/","c":"社区资源","s":"北邮常用账号、校园平台和线上服务的使用指南。"},
    {"n":"BYRdocs","d":"byrdocs.org","u":"https://byrdocs.org/","c":"社区资源","s":"由北邮同学维护的课程资料与学习文档社区。"},
    {"n":"北邮人论坛","d":"bbs.byr.cn","u":"https://bbs.byr.cn/index","c":"社区资源","s":"北邮人交流讨论与校园信息社区。"},
    {"n":"柏油本科新生年经问题 Q&A","d":"bupt-bump.feishu.cn","u":"https://bupt-bump.feishu.cn/wiki/KNqbw7weriDZLwkyHuycnxlbndd","c":"社区资源","s":"本科新生报到、宿舍、课表和校园生活常见问题整理。"},
    {"n":"FreshAtlas","d":"github.com","u":"https://github.com/ArtveFlinaInBupt/freshatlas","c":"社区资源","s":"涵盖校区、宿舍、入学考试与通勤的新生生活指南。"},
    {"n":"大邮数学集","d":"github.com","u":"https://github.com/ArtveFlinaInBupt/bump-archive","c":"社区资源","s":"北邮数学课程往年题与相关学习资料的发布归档。"},
    {"n":"BYRPT","d":"byr.pt","u":"https://byr.pt/","c":"社区资源","s":"面向校内 IPv6 网络的资源分享社区。"},
    {"n":"北邮人 Overleaf","d":"overleaf.byrio.work","u":"https://overleaf.byrio.work","c":"社区资源","s":"北邮人团队维护的在线 LaTeX 协作编辑服务。"},
    {"n":"北邮人 Bitwarden","d":"bitwarden.byrio.work","u":"https://bitwarden.byrio.work","c":"社区资源","s":"北邮人团队维护的密码管理服务。"},
    {"n":"北邮开源镜像","d":"mirrors.byr.ink","u":"https://mirrors.byr.ink","c":"社区资源","s":"北邮人团队维护的常用开源软件镜像站。"},
    {"n":"北邮人 GitLab","d":"git.byr.moe","u":"https://git.byr.moe","c":"社区资源","s":"北邮人团队维护的代码托管与协作平台。"},
    {"n":"北邮校园网指南","d":"netwiki.byr.team","u":"https://netwiki.byr.team/1-quickstart/#_1-1-bupt-mobile-%E7%A8%B3%E5%AE%9A%E3%80%81%E9%AB%98%E9%80%9F","c":"社区资源","s":"校园网接入、BUPT-mobile 使用与常见问题说明。"}
  ];

  var CITIES = [
    { n: '北京', tz: 'Asia/Shanghai' },
    { n: '东京', tz: 'Asia/Tokyo' },
    { n: '新加坡', tz: 'Asia/Singapore' },
    { n: '悉尼', tz: 'Australia/Sydney' },
    { n: '伦敦', tz: 'Europe/London' },
    { n: '巴黎', tz: 'Europe/Paris' },
    { n: '纽约', tz: 'America/New_York' },
    { n: '洛杉矶', tz: 'America/Los_Angeles' }
  ];

  var S = {
    tab: 'rooms', inited: false,
    data: {}, loading: {}, err: {}, stale: {},
    rooms: { campus: '西土城', slots: [0] },
    shuttle: { item: 0, period: 0, dir: 0, day: (new Date().getDay() + 6) % 7 },
    dining: { campus: '', cat: '全部' },
    notices: { filter: 'upcoming' },
    links: { cat: '全部', q: '' },
    clockTimer: null
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function fmtTime(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function toMin(s) {
    var m = String(s || '').match(/^(\d{1,2}):(\d{2})$/);
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  }

  /* ── 数据加载：同源代理 → 直连 → 过期缓存 ── */
  function load(t) {
    var key = 'wts_cache:' + t;
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
    S.stale[t] = false;
    if (cached && cached.data && Date.now() - cached.at < TTL) return Promise.resolve(cached.data);
    var urls = ['/api/wts?t=' + t, UP[t]];
    var i = 0;
    function next() {
      if (i >= urls.length) {
        if (cached && cached.data) { S.stale[t] = true; return Promise.resolve(cached.data); }
        return Promise.reject(new Error('无法连接数据源，请联网后重试'));
      }
      var u = urls[i++];
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var tm = ctrl ? setTimeout(function () { ctrl.abort(); }, 9000) : null;
      return fetch(u, { signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) {
          if (tm) clearTimeout(tm);
          if (!r.ok) throw new Error('http ' + r.status);
          return r.text();
        })
        .then(function (txt) {
          var data = JSON.parse(txt);
          if (!data || typeof data !== 'object') throw new Error('bad data');
          try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), data: data })); } catch (e) {}
          return data;
        })
        .catch(function () { return next(); });
    }
    return next();
  }

  function normalize(t, d) {
    if (t === 'dining') {
      var cs = d.campuses || [];
      if (!S.dining.campus || !cs.some(function (c) { return c.campus === S.dining.campus; })) {
        S.dining.campus = (cs[0] && cs[0].campus) || '';
      }
    }
  }

  function refresh(t) {
    if (S.loading[t]) return;
    S.loading[t] = true;
    S.err[t] = '';
    if (S.tab === t) paint();
    load(t).then(function (d) {
      normalize(t, d);
      S.data[t] = d;
    }).catch(function (e) {
      S.err[t] = (e && e.message) || String(e);
    }).then(function () {
      S.loading[t] = false;
      if (S.tab === t) paint();
    });
  }

  /* ── 空教室 ── */
  function roomsHtml() {
    var d = S.data.rooms;
    var map = (d.data && d.data.campus_info_map) || {};
    var campuses = Object.keys(map);
    if (!campuses.length) return '<div class="wts-loading">空教室接口暂时没有返回数据</div>';
    if (campuses.indexOf(S.rooms.campus) < 0) S.rooms.campus = campuses[0];
    var camp = S.rooms.campus;
    var info = map[camp] || {};
    var sel = S.rooms.slots;
    if (!sel.length) sel = S.rooms.slots = [0];

    var html = '<div class="wts-bar"><div class="wts-seg">' +
      campuses.map(function (c) {
        return '<button class="' + (c === camp ? 'on' : '') + '" onclick="WTS.setCampus(\'' + esc(c) + '\')">' + esc(c) + '</button>';
      }).join('') + '</div></div>';

    html += '<div class="wts-bar" style="align-items:flex-start"><div class="wts-slots">';
    for (var i = 0; i < 14; i++) {
      html += '<button class="wts-slot' + (sel.indexOf(i) >= 0 ? ' on' : '') + '" onclick="WTS.toggleSlot(' + i + ')" title="第 ' + (i + 1) + ' 节">' + (i + 1) + '</button>';
    }
    html += '</div></div>';
    html += '<div class="wts-meta">点节次可多选（只显示所选节次都空闲的教室）· 已选第 ' + sel.map(function (s) { return s + 1; }).join('、') + ' 节' +
      (d.data && d.data.update_at ? ' · 教务数据更新于 ' + esc(fmtTime(d.data.update_at)) : '') +
      (S.stale.rooms ? ' · 当前为离线缓存' : '') + '</div>';

    var blds = info.building_info_map ? Object.keys(info.building_info_map).map(function (k) { return info.building_info_map[k]; }) : [];
    var groups = '', total = 0;
    blds.forEach(function (b) {
      if (!b || !b.name || !Array.isArray(b.class_matrix)) return;
      var rooms = [];
      Object.keys(b.classroom_info_map || {}).forEach(function (rid) {
        var r = b.classroom_info_map[rid];
        if (!r || !r.name || !r.can_trust) return;
        var idx = Number(rid);
        var ok = sel.every(function (slot) {
          return Array.isArray(b.class_matrix[slot]) && b.class_matrix[slot][idx] === 0;
        });
        if (ok) rooms.push(r);
      });
      if (!rooms.length) return;
      rooms.sort(function (a, b2) { return String(a.name).localeCompare(String(b2.name), 'zh-CN', { numeric: true }); });
      total += rooms.length;
      groups += '<div class="wts-group"><h4>' + esc(b.name) + '<span class="tag">' + rooms.length + ' 间</span></h4><div class="wts-rooms">' +
        rooms.map(function (r) {
          return '<span class="wts-room">' + esc(r.name) + (r.size ? '<small>' + esc(r.size) + ' 人</small>' : '') + '</span>';
        }).join('') + '</div></div>';
    });
    html += '<div class="wts-meta"><b>' + esc(camp) + '</b> 共 <b>' + total + '</b> 间空教室</div>' + (groups || '<div class="empty">所选节次没有空闲教室，换个节次试试</div>');
    return html;
  }

  /* ── 两校区班车 ── */
  function shuttleHtml() {
    var d = S.data.shuttle;
    var items = (d.items || []).filter(function (x) { return x && x.schedules && x.schedules.length; })
      .sort(function (a, b) { return String(b.published_at || '').localeCompare(String(a.published_at || '')); });
    if (!items.length) return '<div class="wts-loading">暂时没有解析好的班车时刻表</div>';
    if (S.shuttle.item >= items.length) S.shuttle.item = 0;
    var it = items[S.shuttle.item];
    var periods = it.schedules || [];

    var labels = [];
    periods.forEach(function (s) {
      var l = (s.period && s.period.label) || '班车安排';
      if (!labels.some(function (x) { return x.label === l; })) labels.push({ label: l, period: s.period || {} });
    });
    if (S.shuttle.period >= labels.length) S.shuttle.period = 0;
    var curLabel = labels[S.shuttle.period].label;
    var dirs = periods.filter(function (s) { return ((s.period && s.period.label) || '班车安排') === curLabel; });
    if (S.shuttle.dir >= dirs.length) S.shuttle.dir = 0;
    var sch = dirs[S.shuttle.dir];

    function shortCampus(x) { return String(x || '').replace('路校区', '').replace('校区', ''); }

    var html = '';
    if (items.length > 1) {
      html += '<div class="wts-bar"><div class="wts-seg">' + items.map(function (x, i) {
        return '<button class="' + (i === S.shuttle.item ? 'on' : '') + '" onclick="WTS.setShuttleItem(' + i + ')">' + esc((x.published_at || '').slice(5)) + ' 通知</button>';
      }).join('') + '</div></div>';
    }
    if (labels.length > 1) {
      html += '<div class="wts-bar"><div class="wts-seg">' + labels.map(function (x, i) {
        var range = x.period.start_date && x.period.end_date
          ? x.period.start_date.slice(5) + '~' + x.period.end_date.slice(5)
          : (x.period.start_date ? x.period.start_date.slice(5) + ' 起' : x.label.replace(/^第[一二三四五六七八九十]+时段[:：]\s*/, ''));
        return '<button class="' + (i === S.shuttle.period ? 'on' : '') + '" onclick="WTS.setShuttlePeriod(' + i + ')" title="' + esc(x.label) + '">' + esc(range) + '</button>';
      }).join('') + '</div></div>';
    }
    html += '<div class="wts-bar"><div class="wts-seg">' + dirs.map(function (s, i) {
      return '<button class="' + (i === S.shuttle.dir ? 'on' : '') + '" onclick="WTS.setShuttleDir(' + i + ')">' + esc(shortCampus(s.from)) + ' → ' + esc(shortCampus(s.to)) + '</button>';
    }).join('') + '</div></div>';

    var days = ['一', '二', '三', '四', '五', '六', '日'];
    var keys = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    html += '<div class="wts-bar"><div class="wts-seg">' + days.map(function (n, i) {
      return '<button class="' + (i === S.shuttle.day ? 'on' : '') + '" onclick="WTS.setShuttleDay(' + i + ')">周' + n + '</button>';
    }).join('') + '</div></div>';

    var dayKey = keys[S.shuttle.day];
    var todayIdx = (new Date().getDay() + 6) % 7;
    var nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    var rows = (sch.rows || []).filter(function (r) { return r && r.services && r.services[dayKey]; });
    rows.sort(function (a, b) { return String(a.departure_time).localeCompare(String(b.departure_time)); });
    var nextMarked = false;
    var cards = rows.map(function (r) {
      var svc = r.services[dayKey];
      var m = toMin(r.departure_time);
      var isNext = false;
      if (S.shuttle.day === todayIdx && !nextMarked && m != null && m >= nowMin) { isNext = true; nextMarked = true; }
      var sub = (svc.vehicle || '班车') + (Number(svc.count) > 1 ? ' ×' + svc.count : '');
      return '<div class="wts-time' + (isNext ? ' next' : '') + '"><b>' + esc(r.departure_time) + '</b><small>' + esc(sub) + (isNext ? ' · 下一班' : '') + '</small></div>';
    }).join('');

    html += '<div class="wts-meta">' + esc(labels[S.shuttle.period].label) + ' · ' + esc(shortCampus(sch.from)) + ' → ' + esc(shortCampus(sch.to)) + ' · 周' + days[S.shuttle.day] + '</div>';
    html += cards ? '<div class="wts-times">' + cards + '</div>' : '<div class="empty">这一天这个方向没有班次</div>';

    if (it.stops && it.stops.length) {
      html += '<div class="wts-meta" style="margin-top:10px">🚏 ' + it.stops.map(function (s) {
        return esc(String(s.campus || '').replace('路校区', '')) + '：' + esc(s.location || '');
      }).join('　') + '</div>';
    }
    if (it.notes && it.notes.length) {
      html += '<div class="wts-meta">' + it.notes.slice(0, 3).map(function (n) { return '· ' + esc(n); }).join('<br>') + '</div>';
    }
    html += '<div class="wts-meta">时刻表来自后勤部通知（' + esc(it.published_at || '') + '）' + (d.generated_at ? ' · 同步于 ' + esc(fmtTime(d.generated_at)) : '') +
      (S.stale.shuttle ? ' · 离线缓存' : '') + ' · <a href="' + esc(it.source_url || 'https://hq.bupt.edu.cn/tzgg.htm') + '" target="_blank" rel="noopener">查看原文</a></div>';
    return html;
  }

  /* ── 服务时间 ── */
  function openState(svc) {
    var hs = svc.hours || [];
    if (!hs.length) return { label: '时段待确认', cls: 'wts-closed' };
    var now = new Date();
    var day = now.getDay();
    var mins = now.getHours() * 60 + now.getMinutes();
    var open = false;
    hs.forEach(function (h) {
      if (Array.isArray(h.days) && h.days.indexOf(day) < 0) return;
      var a = toMin(h.start), b = toMin(h.end);
      if (a == null || b == null) return;
      if (a <= b ? (mins >= a && mins < b) : (mins >= a || mins < b)) open = true;
    });
    return open ? { label: '营业中', cls: 'wts-open' } : { label: '已打烊', cls: 'wts-closed' };
  }
  function hoursLabel(h) {
    if (h.label) return h.label;
    if (Array.isArray(h.days) && h.days.length && h.days.length < 7) {
      var m = { 0: '周日', 1: '周一', 2: '周二', 3: '周三', 4: '周四', 5: '周五', 6: '周六' };
      return h.days.map(function (d) { return m[d] || ''; }).join('、');
    }
    return '每天';
  }
  function diningHtml() {
    var d = S.data.dining;
    var camps = d.campuses || [];
    if (!camps.length) return '<div class="wts-loading">暂时没有服务时间数据</div>';
    if (!S.dining.campus || !camps.some(function (c) { return c.campus === S.dining.campus; })) S.dining.campus = camps[0].campus;
    var camp = camps.filter(function (c) { return c.campus === S.dining.campus; })[0];
    var svcs = camp.services || [];
    var cats = ['全部'];
    svcs.forEach(function (s) { if (s.category && cats.indexOf(s.category) < 0) cats.push(s.category); });
    if (cats.indexOf(S.dining.cat) < 0) S.dining.cat = '全部';
    var list = svcs.filter(function (s) { return S.dining.cat === '全部' || s.category === S.dining.cat; });

    var html = '<div class="wts-bar"><div class="wts-seg">' + camps.map(function (c) {
      return '<button class="' + (c.campus === S.dining.campus ? 'on' : '') + '" onclick="WTS.setDiningCampus(\'' + esc(c.campus) + '\')">' + esc(c.campus) + '</button>';
    }).join('') + '</div></div>';
    html += '<div class="wts-bar"><div class="wts-seg">' + cats.map(function (c) {
      return '<button class="' + (c === S.dining.cat ? 'on' : '') + '" onclick="WTS.setDiningCat(\'' + esc(c) + '\')">' + esc(c) + '</button>';
    }).join('') + '</div></div>';
    html += '<div class="wts-meta">营业状态按当前时间推算，临时调整以现场为准' + (d.scope ? ' · ' + esc(d.scope) : '') +
      (d.checkedAt ? ' · 核对 ' + esc(fmtTime(d.checkedAt)) : '') + (S.stale.dining ? ' · 离线缓存' : '') + '</div>';

    html += '<div class="wts-grid">' + list.map(function (s) {
      var st = openState(s);
      var hs = (s.hours || []).map(function (h) {
        return esc(hoursLabel(h)) + ' ' + esc(h.start || '') + '–' + esc(h.end || '');
      }).join('<br>');
      return '<div class="wts-place ' + (st.cls === 'wts-closed' ? 'closed' : '') + '">' +
        '<div class="wts-place-h"><b>' + esc(s.place || '') + '</b><span class="wts-badge ' + st.cls + '">' + st.label + '</span></div>' +
        '<div class="wts-loc">' + esc(s.category || '') + (s.location ? ' · ' + esc(s.location) : '') + '</div>' +
        '<div class="wts-hours">' + (hs || '<span style="color:var(--text-dim)">营业时间待确认</span>') + '</div>' +
        (s.note ? '<div class="wts-note">' + esc(s.note) + '</div>' : '') +
        '</div>';
    }).join('') + '</div>';
    return html;
  }

  /* ── 竞赛通知 ── */
  function noticesHtml() {
    var d = S.data.notices;
    var all = (d.items || []).slice();
    var now = Date.now();
    var open = all.filter(function (x) { return x.primary_deadline && Date.parse(x.primary_deadline) > now; });
    var eff = (S.notices.filter === 'upcoming' && !open.length) ? 'all' : S.notices.filter;
    var list = eff === 'upcoming' ? open : all;
    if (eff === 'upcoming') {
      list.sort(function (a, b) { return Date.parse(a.primary_deadline) - Date.parse(b.primary_deadline); });
    } else {
      list.sort(function (a, b) { return String(b.published_at || '').localeCompare(String(a.published_at || '')); });
    }

    var html = '<div class="wts-bar"><div class="wts-seg">' +
      '<button class="' + (eff === 'upcoming' ? 'on' : '') + '" onclick="WTS.setNoticeFilter(\'upcoming\')">未截止 ' + open.length + '</button>' +
      '<button class="' + (eff === 'all' ? 'on' : '') + '" onclick="WTS.setNoticeFilter(\'all\')">全部 ' + all.length + '</button>' +
      '</div></div>';
    html += '<div class="wts-meta">校内竞赛通知 · ' + (d.generated_at ? '更新于 ' + esc(fmtTime(d.generated_at)) : '来自教学云平台') + (S.stale.notices ? ' · 离线缓存' : '') + '</div>';
    if (!list.length) return html + '<div class="empty">没有符合条件的竞赛通知</div>';
    html += '<div class="wts-scroll">' + list.map(function (x) {
      var dl = x.primary_deadline
        ? '<span class="tag">' + esc(x.primary_deadline_label || '截止') + '：' + esc(x.primary_deadline_display || (x.primary_deadline || '').slice(0, 10)) + '</span>'
        : '<span class="tag">时间待定</span>';
      return '<div class="wts-notice"><div class="grow">' +
        '<a href="' + esc(x.source_url || '#') + '" target="_blank" rel="noopener">' + esc(x.title || x.name || '通知') + ' ↗</a>' +
        '<div class="meta">' + dl + ' · 发布 ' + esc(x.published_at || '') + ' · ' + esc(x.source || '北邮教学云平台') + '</div>' +
        '</div></div>';
    }).join('') + '</div>';
    return html;
  }

  /* ── 校内平台 ── */
  function linksHtml() {
    var cats = ['全部', '校内服务', '社区资源'];
    return '<div class="wts-bar"><input class="wts-search" id="wtsLinkQ" type="search" placeholder="搜索名称、用途或域名" value="' + esc(S.links.q) + '" oninput="WTS.setLinkQ(this.value)" aria-label="搜索常用平台">' +
      '<div class="wts-seg">' + cats.map(function (c) {
        return '<button class="' + (S.links.cat === c ? 'on' : '') + '" onclick="WTS.setLinkCat(\'' + c + '\')">' + c + '</button>';
      }).join('') + '</div></div>' +
      '<div class="wts-meta" id="wtsLinkCount"></div>' +
      '<div class="wts-link-grid" id="wtsLinkGrid">' + LINKS.map(function (l, i) {
        return '<a class="wts-link" data-i="' + i + '" data-cat="' + esc(l.c) + '" href="' + esc(l.u) + '" target="_blank" rel="noopener">' +
          '<b>' + esc(l.n) + '</b><small>' + esc(l.d) + '</small><span>' + esc(l.s) + '</span></a>';
      }).join('') + '</div>';
  }
  function filterLinks() {
    var grid = document.getElementById('wtsLinkGrid');
    if (!grid) return;
    var q = (S.links.q || '').trim().toLowerCase();
    var shown = 0;
    Array.prototype.forEach.call(grid.children, function (a) {
      var l = LINKS[Number(a.getAttribute('data-i'))];
      if (!l) return;
      var okCat = S.links.cat === '全部' || l.c === S.links.cat;
      var okQ = !q || (l.n + ' ' + l.d + ' ' + l.s + ' ' + l.u).toLowerCase().indexOf(q) >= 0;
      var ok = okCat && okQ;
      a.style.display = ok ? '' : 'none';
      if (ok) shown++;
    });
    var c = document.getElementById('wtsLinkCount');
    if (c) c.textContent = '显示 ' + shown + ' / ' + LINKS.length + ' 个平台' + (q ? ' · 搜索「' + S.links.q.trim() + '」' : '');
  }

  /* ── 世界时钟 ── */
  function tzParts(tz, d) {
    var o = {};
    try {
      new Intl.DateTimeFormat('en-GB', {
        timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
        weekday: 'short', month: '2-digit', day: '2-digit'
      }).formatToParts(d || new Date()).forEach(function (p) { o[p.type] = p.value; });
    } catch (e) {}
    return o;
  }
  function tzDiff(tz) {
    var d = new Date();
    var bj = tzParts('Asia/Shanghai', d), c = tzParts(tz, d);
    if (bj.hour == null || c.hour == null) return '';
    var bm = (Number(bj.hour) % 24) * 60 + Number(bj.minute);
    var cm = (Number(c.hour) % 24) * 60 + Number(c.minute);
    var diff = ((cm - bm) % 1440 + 1440) % 1440;
    if (diff > 720) diff -= 1440;
    if (diff === 0) return '同北京';
    var h = diff / 60;
    return (h > 0 ? '快 ' : '慢 ') + (Number.isInteger(h) ? Math.abs(h) : Math.abs(h).toFixed(1)) + ' 小时';
  }
  function clockHtml() {
    return '<div class="wts-meta">和北京时间的时差，约跨时区会议时对照用</div><div class="wts-clocks">' +
      CITIES.map(function (c) {
        return '<div class="wts-clock" data-tz="' + c.tz + '"><b>' + c.n + '<em>' + esc(tzDiff(c.tz)) + '</em></b>' +
          '<span class="t">--:--:--</span><small>--</small></div>';
      }).join('') + '</div>';
  }
  function tickClock() {
    var d = new Date();
    Array.prototype.forEach.call(document.querySelectorAll('#wtsBody .wts-clock'), function (el) {
      var tz = el.getAttribute('data-tz');
      var p = tzParts(tz, d);
      if (p.hour == null) return;
      var t = el.querySelector('.t'), sm = el.querySelector('small');
      if (t) t.textContent = p.hour + ':' + p.minute + ':' + p.second;
      if (sm) {
        try {
          sm.textContent = new Intl.DateTimeFormat('zh-CN', { timeZone: tz, month: 'numeric', day: 'numeric', weekday: 'short' }).format(d);
        } catch (e) {}
      }
    });
  }
  function startClock() {
    stopClock();
    // 先扫一遍把表盘填上，再起定时器
    tickClock();
    S.clockTimer = setInterval(tickClock, 1000);
  }
  function stopClock() {
    if (S.clockTimer) { clearInterval(S.clockTimer); S.clockTimer = null; }
  }

  /* ── 渲染调度 ── */
  function paint() {
    var tabs = document.querySelectorAll('#wtsTabs button');
    Array.prototype.forEach.call(tabs, function (b) { b.classList.toggle('on', b.getAttribute('data-t') === S.tab); });
    var body = document.getElementById('wtsBody');
    if (!body) return;
    stopClock();
    var t = S.tab;
    var local = (t === 'links' || t === 'clock');
    if (!local && !S.data[t] && (S.loading[t] || !S.err[t])) {
      body.innerHTML = '<div class="wts-loading">正在读取' + (TAB_NAME[t] || '') + '…</div>';
      return;
    }
    if (!local && !S.data[t] && S.err[t]) {
      body.innerHTML = '<div class="wts-loading">读取失败：' + esc(S.err[t]) +
        '<br><button class="chip" style="margin-top:10px" onclick="WTS.go(\'' + t + '\')">重新加载</button></div>';
      return;
    }
    var html = '';
    if (t === 'rooms') html = roomsHtml();
    else if (t === 'shuttle') html = shuttleHtml();
    else if (t === 'dining') html = diningHtml();
    else if (t === 'notices') html = noticesHtml();
    else if (t === 'links') html = linksHtml();
    else if (t === 'clock') html = clockHtml();
    body.innerHTML = html;
    if (t === 'links') filterLinks();
    if (t === 'clock') startClock();
    var tag = document.getElementById('wtsTag');
    if (tag) {
      tag.textContent = '已内置 · ' + (local ? '本地' : (S.stale[t] ? '离线缓存' : S.data[t] ? '实时数据' : '加载中'));
    }
  }

  var WTS = {
    ensure: function () {
      if (S.inited) return;
      S.inited = true;
      this.go('rooms');
    },
    go: function (t) {
      var tab = TAB_NAME[t] ? t : 'rooms';
      S.tab = tab;
      paint();
      if (tab === 'links' || tab === 'clock') return;
      if (!S.data[tab] && !S.loading[tab]) refresh(tab);
    },
    reload: function (t) { t = t || S.tab; S.data[t] = null; S.err[t] = ''; refresh(t); },

    setCampus: function (c) { S.rooms.campus = c; paint(); },
    toggleSlot: function (i) {
      var a = S.rooms.slots, k = a.indexOf(i);
      if (k >= 0) { if (a.length > 1) a.splice(k, 1); }
      else { a.push(i); a.sort(function (x, y) { return x - y; }); }
      paint();
    },

    setShuttleItem: function (i) { S.shuttle.item = i; S.shuttle.period = 0; S.shuttle.dir = 0; paint(); },
    setShuttlePeriod: function (i) { S.shuttle.period = i; S.shuttle.dir = 0; paint(); },
    setShuttleDir: function (i) { S.shuttle.dir = i; paint(); },
    setShuttleDay: function (i) { S.shuttle.day = i; paint(); },

    setDiningCampus: function (c) { S.dining.campus = c; S.dining.cat = '全部'; paint(); },
    setDiningCat: function (c) { S.dining.cat = c; paint(); },

    setNoticeFilter: function (f) { S.notices.filter = f; paint(); },

    setLinkCat: function (c) { S.links.cat = c; paint(); },
    setLinkQ: function (q) { S.links.q = q; filterLinks(); }
  };

  window.WTS = WTS;
})();
