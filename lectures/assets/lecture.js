/* ============================================================
   C 语言课程 · 交互式讲义共享脚本
   提供：C 语法高亮、目录滚动联动、代码复制、Tabs、进度条、移动端菜单
   以及给各讲演示模块复用的小工具（$ / $$ / escapeHtml / el）
   ============================================================ */
(function () {
  "use strict";

  // ---------- 通用工具 ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") node.className = v;
      else if (k === "html") node.innerHTML = v;
      else if (k === "text") node.textContent = v;
      else node.setAttribute(k, v);
    }
    (Array.isArray(children) ? children : [children]).forEach((c) => {
      if (c == null) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }
  window.LJ = { $, $$, escapeHtml, el }; // 暴露给各讲页面内联脚本使用

  // ---------- C 语法高亮 ----------
  const C_KEY = new Set(["if", "else", "switch", "case", "default", "for", "while", "do",
    "break", "continue", "return", "goto", "sizeof", "typedef", "struct", "union", "enum",
    "const", "static", "extern", "register", "volatile", "auto", "inline", "restrict"]);
  const C_TYPE = new Set(["int", "char", "float", "double", "long", "short", "unsigned",
    "signed", "void", "FILE", "size_t", "bool", "wchar_t"]);

  const RE = /(\/\/[^\n]*)|(\/\*[\s\S]*?\*\/)|(#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b0[xX][0-9a-fA-F]+\b|\b\d+\.?\d*[fFuUlL]*\b)|([A-Za-z_]\w*)|([{}()\[\];,.<>+\-*/%=&|!~^?:])/g;

  function highlightC(src) {
    let out = "", last = 0, m;
    RE.lastIndex = 0;
    while ((m = RE.exec(src))) {
      out += escapeHtml(src.slice(last, m.index));
      const t = m[0];
      let cls = null;
      if (m[1] || m[2]) cls = "tok-com";
      else if (m[3]) cls = "tok-pre";
      else if (m[4]) cls = "tok-str";
      else if (m[5]) cls = "tok-num";
      else if (m[6]) {
        if (C_KEY.has(t)) cls = "tok-key";
        else if (C_TYPE.has(t)) cls = "tok-type";
        else {
          let j = RE.lastIndex;
          while (j < src.length && /\s/.test(src[j])) j++;
          cls = src[j] === "(" ? "tok-fn" : null;
        }
      } else if (m[7]) cls = "tok-punc";
      out += cls ? `<span class="${cls}">${escapeHtml(t)}</span>` : escapeHtml(t);
      last = RE.lastIndex;
    }
    out += escapeHtml(src.slice(last));
    return out;
  }
  window.LJ.highlightC = highlightC;

  function applyHighlight(root = document) {
    $$("code.c, pre.c code, code[data-lang='c']", root).forEach((code) => {
      if (code.dataset.hl) return;
      code.innerHTML = highlightC(code.textContent);
      code.dataset.hl = "1";
    });
  }

  // ---------- 代码块工具条 + 复制 ----------
  function decorateCode(root = document) {
    $$(".code", root).forEach((box) => {
      if (box.dataset.dec) return;
      box.dataset.dec = "1";
      const name = box.dataset.name || "main.c";
      const bar = el("div", { class: "bar" }, [
        el("span", { class: "dot r" }), el("span", { class: "dot y" }), el("span", { class: "dot g" }),
        el("span", { class: "name", text: name }),
        el("span", { class: "spacer" }),
        el("button", { class: "copy", type: "button", text: "复制" }),
      ]);
      box.insertBefore(bar, box.firstChild);
      bar.querySelector(".copy").addEventListener("click", () => {
        const txt = box.querySelector("pre, code").textContent;
        navigator.clipboard?.writeText(txt);
        const b = bar.querySelector(".copy");
        b.textContent = "已复制"; setTimeout(() => (b.textContent = "复制"), 1200);
      });
    });
  }

  // ---------- 自动生成侧边目录 + 滚动联动 ----------
  function buildTOC() {
    const nav = $("#tocNav");
    if (!nav) return;
    const links = [];
    $$("section.block").forEach((sec) => {
      const h2 = sec.querySelector("h2");
      if (!sec.id || !h2) return;
      const title = h2.dataset.toc || h2.textContent.replace(/^\s*\d+\s*/, "").trim();
      nav.appendChild(el("a", { href: "#" + sec.id, "data-target": sec.id, text: title }));
      links.push(sec);
      $$("h3.sub[id]", sec).forEach((h3) => {
        nav.appendChild(el("a", { href: "#" + h3.id, class: "sub", "data-target": h3.id, text: h3.dataset.toc || h3.textContent }));
        links.push(h3);
      });
    });

    const navLinks = $$("a", nav);
    const byId = {};
    navLinks.forEach((a) => (byId[a.dataset.target] = a));
    let current = null;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          const a = byId[e.target.id];
          if (a && a !== current) {
            navLinks.forEach((x) => x.classList.remove("active"));
            a.classList.add("active");
            current = a;
          }
        }
      });
    }, { rootMargin: "-80px 0px -70% 0px", threshold: 0 });
    links.forEach((n) => obs.observe(n));

    // 点击后在移动端收起目录
    navLinks.forEach((a) => a.addEventListener("click", closeTOC));
  }

  // ---------- Tabs ----------
  function initTabs(root = document) {
    $$(".tabset", root).forEach((set) => {
      const tabs = $$(".tab", set);
      const panels = $$(".tab-panel", set);
      tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          tabs.forEach((t) => t.classList.remove("active"));
          panels.forEach((p) => p.classList.remove("active"));
          tab.classList.add("active");
          const p = set.querySelector(`.tab-panel[data-tab="${tab.dataset.tab}"]`);
          if (p) p.classList.add("active");
        });
      });
    });
  }

  // ---------- 进度条 ----------
  function initProgress() {
    const bar = $("#progressBar");
    if (!bar) return;
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
    };
    document.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // ---------- 移动端目录 ----------
  function closeTOC() {
    $("#tocNav")?.closest(".toc")?.classList.remove("open");
    $("#tocBackdrop")?.classList.remove("show");
  }
  function initMobileMenu() {
    const btn = $("#menuBtn");
    const toc = $("#tocNav")?.closest(".toc");
    const backdrop = $("#tocBackdrop");
    if (!btn || !toc) return;
    btn.addEventListener("click", () => {
      toc.classList.toggle("open");
      backdrop?.classList.toggle("show");
    });
    backdrop?.addEventListener("click", closeTOC);
  }

  // ---------- 暗色模式 ----------
  function applyTheme(t) {
    if (t === "dark") document.documentElement.setAttribute("data-theme", "dark");
    else document.documentElement.removeAttribute("data-theme");
  }
  function toggleTheme() {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    localStorage.setItem("lj-theme", next);
    applyTheme(next);
    window.LJ._syncTheme && window.LJ._syncTheme();
  }
  function initTheme() {
    applyTheme(localStorage.getItem("lj-theme") === "dark" ? "dark" : "light");
    const bar = $(".topbar");
    if (!bar) return;
    const btn = el("button", { class: "icon-btn", id: "themeBtn", "aria-label": "切换暗色模式", title: "暗色模式 (按 D)" });
    const sync = () => (btn.textContent = document.documentElement.getAttribute("data-theme") === "dark" ? "☀" : "🌙");
    sync();
    window.LJ._syncTheme = sync;
    btn.addEventListener("click", toggleTheme);
    const firstPill = bar.querySelector(".pill");
    if (firstPill) firstPill.before(btn); else bar.appendChild(btn);
  }
  window.LJ.toggleTheme = toggleTheme;

  // ---------- 随堂测验 ----------
  function initQuiz(root = document) {
    $$(".quiz", root).forEach((q) => {
      const opts = $$(".quiz-options li", q);
      const explain = q.querySelector(".quiz-explain");
      if (explain) explain.style.display = "none";
      opts.forEach((li) => {
        li.addEventListener("click", () => {
          if (q.dataset.done) return;
          q.dataset.done = "1";
          const correct = li.hasAttribute("data-correct");
          opts.forEach((o) => {
            o.classList.add("locked");
            if (o.hasAttribute("data-correct")) o.classList.add("correct");
          });
          if (!correct) li.classList.add("wrong");
          if (explain) explain.style.display = "block";
        });
      });
    });
  }

  // ---------- 在线运行 / 可视化深链（Python Tutor，py=c） ----------
  function pythonTutorURL(code) {
    return "https://pythontutor.com/visualize.html#code=" + encodeURIComponent(code) +
      "&cumulative=false&curInstr=0&heapPrimitives=nevernest&mode=display" +
      "&origin=opt-frontend.js&py=c&rawInputLstJSON=%5B%5D&textReferences=false";
  }
  window.LJ.pythonTutorURL = pythonTutorURL;
  function initRunButtons(root = document) {
    $$(".code[data-run]", root).forEach((box) => {
      const bar = box.querySelector(".bar");
      if (!bar || bar.querySelector(".run-online")) return;
      const src = box.querySelector("pre, code");
      if (!src) return;
      const btn = el("button", { class: "run-online", type: "button", title: "在 Python Tutor 单步可视化（C）", text: "▶ 在线运行" });
      btn.addEventListener("click", () => window.open(pythonTutorURL(src.textContent), "_blank", "noopener"));
      const copy = bar.querySelector(".copy");
      if (copy) bar.insertBefore(btn, copy); else bar.appendChild(btn);
    });
  }

  // ---------- 课堂计时器 ----------
  function initClassTimer() {
    const chips = $$(".plan-item .time");
    if (!chips.length) return;
    const w = el("div", { class: "class-timer", id: "classTimer" });
    w.innerHTML =
      '<div class="ct-time" id="ctTime">00:00</div>' +
      '<div class="ct-label" id="ctLabel">点击计划时间块开始</div>' +
      '<div class="ct-ctrls">' +
      '<button class="ct-btn" id="ctToggle" title="开始/暂停">▶</button>' +
      '<button class="ct-btn" id="ctReset" title="重置">↺</button>' +
      '<button class="ct-btn" id="ctClose" title="关闭">✕</button></div>';
    document.body.appendChild(w);
    const timeEl = $("#ctTime", w), labelEl = $("#ctLabel", w);
    const toggle = $("#ctToggle", w), reset = $("#ctReset", w), close = $("#ctClose", w);
    let total = 0, left = 0, timer = null, label = "";
    const fmt = (s) => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
    const render = () => {
      timeEl.textContent = fmt(left);
      labelEl.textContent = label || "课堂计时器";
      w.classList.toggle("warn", left <= 10 && left > 0);
    };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } toggle.textContent = "▶"; };
    const start = () => {
      if (left <= 0) return;
      stop(); toggle.textContent = "⏸";
      timer = setInterval(() => {
        left--;
        if (left <= 0) { left = 0; render(); stop(); w.classList.add("warn"); return; }
        render();
      }, 1000);
    };
    toggle.addEventListener("click", () => (timer ? stop() : start()));
    reset.addEventListener("click", () => { stop(); left = total; w.classList.remove("warn"); render(); });
    close.addEventListener("click", () => { stop(); w.classList.remove("show"); });
    chips.forEach((c) => {
      c.addEventListener("click", () => {
        const m = c.textContent.match(/(\d+)\s*[-–~]\s*(\d+)/);
        let mins = m ? (+m[2] - +m[1]) : (c.textContent.match(/\d+/) ? +c.textContent.match(/\d+/)[0] : 5);
        if (mins <= 0) mins = 5;
        const strong = c.parentElement.querySelector("strong");
        total = mins * 60; left = total;
        label = strong ? strong.textContent : "计时";
        w.classList.add("show"); w.classList.remove("warn");
        render(); start();
      });
    });
  }

  // ---------- 标题锚点复制 ----------
  function initAnchors() {
    $$("section.block > h2, h3.sub").forEach((h) => {
      const id = h.id || (h.parentElement && h.parentElement.id);
      if (!id) return;
      const a = el("a", { class: "anchor-link", href: "#" + id, title: "复制本节链接", text: "#" });
      a.addEventListener("click", (e) => {
        e.preventDefault();
        const url = location.href.split("#")[0] + "#" + id;
        navigator.clipboard?.writeText(url);
        history.replaceState(null, "", "#" + id);
        a.classList.add("copied");
        setTimeout(() => a.classList.remove("copied"), 1000);
      });
      h.appendChild(a);
    });
  }

  // ---------- 键盘导航 ----------
  function jumpSection(dir) {
    const secs = $$("section.block");
    if (!secs.length) return;
    const y = window.scrollY + 90;
    let idx = 0;
    secs.forEach((s, i) => { if (s.offsetTop <= y) idx = i; });
    const t = Math.max(0, Math.min(secs.length - 1, idx + dir));
    secs[t].scrollIntoView({ behavior: "smooth" });
  }
  function initKeyboard() {
    const nav = $$(".lesson-nav a:not(.disabled)");
    const prev = nav[0], next = nav[nav.length - 1];
    document.addEventListener("keydown", (e) => {
      const tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight" && nav.length > 1 && next) location.href = next.getAttribute("href");
      else if (e.key === "ArrowLeft" && nav.length > 1 && prev) location.href = prev.getAttribute("href");
      else if (e.key === "j") { e.preventDefault(); jumpSection(1); }
      else if (e.key === "k") { e.preventDefault(); jumpSection(-1); }
      else if (e.key === "d" || e.key === "D") toggleTheme();
    });
  }

  // ---------- 小节入场动画 ----------
  function initReveal() {
    const content = $(".content");
    if (!content) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    content.classList.add("reveal-init");
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); obs.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.04 });
    $$("section.block", content).forEach((s) => obs.observe(s));
  }

  // ---------- 阅读时长提示 ----------
  function initReadingTime() {
    const txt = ($(".content")?.textContent || "");
    const zh = (txt.match(/[一-龥]/g) || []).length;
    const en = (txt.match(/[A-Za-z]+/g) || []).length;
    const min = Math.max(1, Math.round(zh / 380 + en / 200));
    const bar = $(".topbar");
    const firstPill = bar?.querySelector(".pill");
    if (firstPill) firstPill.before(el("span", { class: "pill read-pill", text: "📖 约 " + min + " 分钟读完" }));
  }

  // ---------- 初始化 ----------
  document.addEventListener("DOMContentLoaded", () => {
    applyHighlight();
    decorateCode();
    buildTOC();
    initTabs();
    initProgress();
    initMobileMenu();
    initTheme();
    initQuiz();
    initRunButtons();
    initClassTimer();
    initAnchors();
    initKeyboard();
    initReadingTime();
    initReveal();
  });
})();
