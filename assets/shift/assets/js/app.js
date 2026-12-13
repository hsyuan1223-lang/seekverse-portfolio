/* ============================================================
   app.js · 主控
   章节轨 / 滚动高亮 / 页面初始化 / 响应式重绘
   ============================================================ */

(function () {
  'use strict';
  const K = window.SHIFT_CORE;

  const CHAPTERS = [
    { id: 'prologue', label: '序', nav: 'prologue' },
    { id: 'ch1', label: '换挡', nav: 'ch1' },
    { id: 'ch2', label: '分流', nav: 'ch2' },
    { id: 'ch3', label: '下探', nav: 'ch3' },
    { id: 'ch4', label: '洗牌', nav: 'ch4' },
    { id: 'ch5', label: '跃迁', nav: 'ch5' },
    { id: 'ch6', label: '跟进', nav: 'ch6' },
    { id: 'ch7', label: '合流', nav: 'ch7' },
    { id: 'ch8', label: '实验室', nav: 'ch8' }
  ];

  /* ---------- 侧边章节轨 ---------- */
  function buildRail() {
    const rail = document.getElementById('rail');
    if (!rail) return;
    rail.innerHTML = CHAPTERS.map((c, i) =>
      '<div class="rail__item" data-target="' + c.id + '">' +
        '<span class="rail__dot"></span>' +
        '<span class="rail__label">' + c.label + '</span>' +
      '</div>'
    ).join('');
    rail.querySelectorAll('.rail__item').forEach(el => {
      el.addEventListener('click', () => {
        const t = document.getElementById(el.dataset.target);
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  /* ---------- 滚动高亮（IntersectionObserver，不用 scroll 事件） ---------- */
  function setupScrollSpy() {
    const topbar = document.getElementById('topbar');
    const navLinks = document.querySelectorAll('#topnav a');
    const railItems = document.querySelectorAll('.rail__item');
    if (!('IntersectionObserver' in window)) return;

    // 顶栏状态
    const sentinel = document.createElement('div');
    sentinel.style.cssText = 'position:absolute;top:0;height:1px;width:100%';
    document.body.prepend(sentinel);
    new IntersectionObserver(([e]) => {
      topbar.classList.toggle('is-stuck', !e.isIntersecting);
    }, { threshold: 0 }).observe(sentinel);

    // 章节高亮
    const sections = CHAPTERS
      .map(c => document.getElementById(c.id))
      .filter(Boolean);

    const visible = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) visible.add(en.target.id);
        else visible.delete(en.target.id);
      });
      if (!visible.size) return;
      // 取当前可见且在文档顺序上最靠后的一个
      let activeId = null;
      for (const c of CHAPTERS) {
        if (visible.has(c.id)) { activeId = c.id; break; }
      }
      if (!activeId) return;
      railItems.forEach(el =>
        el.classList.toggle('is-active', el.dataset.target === activeId));
      navLinks.forEach(a =>
        a.classList.toggle('is-active', a.getAttribute('href') === '#' + activeId));
    }, {
      // 视口中部区域作为判定带，避免相邻章节同时命中
      rootMargin: '-20% 0px -55% 0px',
      threshold: 0
    });
    sections.forEach(s => io.observe(s));
  }

  /* ---------- 初始化与重绘 ---------- */
  function bootAll() {
    const pages = window.SHIFT_PAGES || {};
    // init 先于 redraw：init 绑定事件，redraw 负责测量与绘制
    Object.keys(pages).forEach(k => {
      try { pages[k].init && pages[k].init(); }
      catch (e) { console.error('[init] ' + k, e); }
    });
    redrawAll();
  }

  function redrawAll() {
    const pages = window.SHIFT_PAGES || {};
    Object.keys(pages).forEach(k => {
      try { pages[k].redraw && pages[k].redraw(); }
      catch (e) { console.error('[redraw] ' + k, e); }
    });
  }

  /* ---------- 十年数字：迷你趋势线 ---------- */
  function drawSparks() {
    const D = window.SHIFT;
    if (!D) return;
    const SRC = {
      pen:    D.marketYearly.map(d => d.pen),
      cost:   D.batteryCost.map(d => d.pack),
      export: D.exportsAx.map(d => d.nev),
      power:  D.chargePower.envelope.map(d => d.kw),
      adas:   D.adas.map(d => d.l2)
    };
    document.querySelectorAll('.keyfig__spark').forEach(svg => {
      const vals = SRC[svg.dataset.spark];
      if (!vals || !vals.length) return;
      const W = 100, H = 30, pad = 3;
      const sel = d3.select(svg)
        .attr('viewBox', '0 0 ' + W + ' ' + H)
        .attr('preserveAspectRatio', 'none');
      sel.selectAll('*').remove();
      const mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
      const span = (mx - mn) || 1;
      const x = d3.scaleLinear().domain([0, vals.length - 1]).range([pad, W - pad]);
      const y = d3.scaleLinear().domain([mn - span * .14, mx + span * .14]).range([H - pad, pad]);
      const line = d3.line().curve(d3.curveMonotoneX).x((d, i) => x(i)).y(d => y(d));
      const area = d3.area().curve(d3.curveMonotoneX).x((d, i) => x(i)).y0(H).y1(d => y(d));
      const v = svg.parentElement.querySelector('.keyfig__v');
      const tone = (v && v.dataset.cls === 'down') ? '#4CC38A'
        : (v && v.dataset.cls === 'up') ? '#FF6B5B'
        : 'rgba(255,255,255,.62)';
      sel.append('path').datum(vals).attr('d', area).attr('fill', tone).attr('opacity', .13);
      sel.append('path').datum(vals).attr('d', line).attr('fill', 'none')
        .attr('stroke', tone).attr('stroke-width', 1.7)
        .attr('stroke-linecap', 'round').attr('vector-effect', 'non-scaling-stroke');
      sel.append('circle')
        .attr('cx', x(vals.length - 1)).attr('cy', y(vals[vals.length - 1]))
        .attr('r', 2.3).attr('fill', tone);
    });
  }

  /* ---------- 十年数字：数字滚动动画 ---------- */
  function setupKeyfigs() {
    const figs = Array.prototype.slice.call(document.querySelectorAll('.keyfig__v'));
    if (!figs.length) return;
    drawSparks();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function fmt(v, dec) {
      if (dec > 0) return v.toFixed(dec);
      return Math.round(v).toString();
    }
    function render(el, v) {
      const dec = +(el.dataset.dec || 0);
      const pre = el.dataset.prefix || '';
      const suf = el.dataset.suffix || '';
      el.innerHTML = pre + fmt(v, dec) +
        (suf ? '<span class="u">' + suf + '</span>' : '');
    }

    if (reduce) {
      figs.forEach(el => {
        if (el.dataset.cls) el.classList.add(el.dataset.cls);
        render(el, +el.dataset.to);
      });
      return;
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target;
        io.unobserve(el);
        if (el.dataset.cls) el.classList.add(el.dataset.cls);
        const to = +el.dataset.to;
        const dur = 1300;
        let start = null;
        function step(ts) {
          if (start == null) start = ts;
          const t = Math.min(1, (ts - start) / dur);
          const e = 1 - Math.pow(1 - t, 3);
          render(el, to * e);
          if (t < 1) requestAnimationFrame(step);
          else render(el, to);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    figs.forEach(el => io.observe(el));
  }

  /* ---------- 启动 ---------- */
  function main() {
    buildRail();
    setupScrollSpy();
    K.observeReveal('.reveal');
    setupKeyfigs();
    bootAll();

    // 窗口尺寸变化时重绘（图表依赖容器宽度）
    let lastW = window.innerWidth;
    window.addEventListener('resize', K.debounce(() => {
      // 移动端地址栏收放只改高度，不重绘，避免抖动
      if (Math.abs(window.innerWidth - lastW) < 40) return;
      lastW = window.innerWidth;
      redrawAll();
    }, 220));

    // 字体加载完成后再量一次，避免文字错位
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => redrawAll());
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', main);
  } else {
    main();
  }
})();
