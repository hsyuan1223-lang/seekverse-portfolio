/* ============================================================
   章节间「数据海报」：三条斜率（市场 / 成本 / 出海）
   每个海报 = 一个巨型数字 + 一张支撑图 + 一句话
   进入视口时绘制并触发数字滚动；redraw 只重画不重播动画
   ============================================================ */

(function () {
  'use strict';
  const K = window.SHIFT_CORE;
  const D = window.SHIFT;
  const C = K.Colors;

  const VB = { w: 560, h: 360 };
  /* 琥珀色：仅用于「成本」海报。电池成本不是动力路线数据，
     不能占用全站锁死的 BEV/PHEV/EREV/ICE 路线色 */
  const AMBER = '#D99A33';

  function host(id) {
    const el = document.getElementById(id);
    if (!el) return null;
    const svg = d3.select(el)
      .attr('viewBox', '0 0 ' + VB.w + ' ' + VB.h)
      .attr('preserveAspectRatio', 'xMidYMid meet');
    svg.selectAll('*').remove();
    return svg;
  }

  /* ---------- 海报 A：渗透率 S 曲线 ---------- */
  function vizA(animate) {
    const svg = host('poster-a-viz');
    if (!svg) return;
    const data = D.marketYearly;
    const m = { t: 30, r: 34, b: 44, l: 50 };
    const w = VB.w - m.l - m.r, h = VB.h - m.t - m.b;
    const g = svg.append('g').attr('transform', 'translate(' + m.l + ',' + m.t + ')');
    const x = d3.scaleLinear().domain([2015, 2025]).range([0, w]);
    const y = d3.scaleLinear().domain([0, 56]).range([h, 0]);

    // 50% 临界
    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', y(50)).attr('y2', y(50))
      .attr('stroke', C.ink4).attr('stroke-width', 1).attr('stroke-dasharray', '3 5');
    g.append('text').attr('x', w + 4).attr('y', y(50) + 4)
      .attr('style', 'font-size:10.5px;font-family:var(--mono);fill:' + C.ink4).text('50%');

    const defs = svg.append('defs');
    const grad = defs.append('linearGradient').attr('id', 'pa-grad')
      .attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
    grad.append('stop').attr('offset', '0%').attr('stop-color', C.bev).attr('stop-opacity', .28);
    grad.append('stop').attr('offset', '100%').attr('stop-color', C.bev).attr('stop-opacity', .02);

    const area = d3.area().curve(d3.curveMonotoneX)
      .x(d => x(d.year)).y0(h).y1(d => y(d.pen));
    const line = d3.line().curve(d3.curveMonotoneX)
      .x(d => x(d.year)).y(d => y(d.pen));

    g.append('path').datum(data).attr('d', area).attr('fill', 'url(#pa-grad)');
    const p = g.append('path').datum(data).attr('fill', 'none')
      .attr('stroke', C.bev).attr('stroke-width', 3.6)
      .attr('stroke-linecap', 'round').attr('d', line);

    // 2021 换挡点
    const d21 = data.find(d => d.year === 2021);
    g.append('line').attr('x1', x(2021)).attr('x2', x(2021))
      .attr('y1', y(d21.pen)).attr('y2', h)
      .attr('stroke', C.accent).attr('stroke-width', 1).attr('stroke-dasharray', '2 4');
    g.append('circle').attr('cx', x(2021)).attr('cy', y(d21.pen)).attr('r', 6.5)
      .attr('fill', '#fff').attr('stroke', C.accent).attr('stroke-width', 2.8);
    g.append('text').attr('x', x(2021)).attr('y', y(d21.pen) - 16)
      .attr('text-anchor', 'middle')
      .attr('style', 'font-size:11px;font-family:var(--mono);font-weight:600;fill:' + C.accent)
      .text('换挡点 2021');

    // 起止标注
    const first = data[0], last = data[data.length - 1];
    g.append('circle').attr('cx', x(first.year)).attr('cy', y(first.pen)).attr('r', 4.2).attr('fill', C.bev);
    g.append('circle').attr('cx', x(last.year)).attr('cy', y(last.pen)).attr('r', 4.2).attr('fill', C.bev);
    g.append('text').attr('x', x(first.year)).attr('y', y(first.pen) + 24)
      .attr('text-anchor', 'middle')
      .attr('style', 'font-size:11px;font-family:var(--mono);fill:' + C.ink3).text('1.35%');
    g.append('text').attr('x', x(last.year)).attr('y', y(last.pen) - 14)
      .attr('text-anchor', 'end')
      .attr('style', 'font-size:13px;font-family:var(--mono);font-weight:700;fill:' + C.bev).text('47.94%');

    // x 轴
    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h).attr('class', 'axis-line');
    [2015, 2018, 2021, 2025].forEach(yr => {
      g.append('text').attr('x', x(yr)).attr('y', h + 22)
        .attr('text-anchor', 'middle').attr('class', 'axis-text').text(yr);
    });

    if (animate) {
      const L = p.node().getTotalLength();
      p.attr('stroke-dasharray', L + ' ' + L).attr('stroke-dashoffset', L)
        .transition().duration(1600).ease(d3.easeCubicOut).attr('stroke-dashoffset', 0);
    }
  }

  /* ---------- 海报 B：电池成本曲线（深色底） ---------- */
  function vizB(animate) {
    const svg = host('poster-b-viz');
    if (!svg) return;
    const data = D.batteryCost;
    const m = { t: 34, r: 34, b: 44, l: 54 };
    const w = VB.w - m.l - m.r, h = VB.h - m.t - m.b;
    const g = svg.append('g').attr('transform', 'translate(' + m.l + ',' + m.t + ')');
    const x = d3.scaleLinear().domain([2015, 2026]).range([0, w]);
    const y = d3.scaleLinear().domain([0, 440]).range([h, 0]);

    const grid = 'rgba(255,255,255,.10)';
    const axisTxt = 'rgba(255,255,255,.45)';

    g.append('g').selectAll('line').data(y.ticks(5)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('stroke', grid).attr('stroke-width', 1);
    g.append('g').selectAll('text').data(y.ticks(5)).join('text')
      .attr('x', -10).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end')
      .attr('style', 'font-size:10.5px;font-family:var(--mono);fill:' + axisTxt)
      .text(d => '$' + d);

    const defs = svg.append('defs');
    const grad = defs.append('linearGradient').attr('id', 'pb-grad')
      .attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
    grad.append('stop').attr('offset', '0%').attr('stop-color', AMBER).attr('stop-opacity', .38);
    grad.append('stop').attr('offset', '100%').attr('stop-color', AMBER).attr('stop-opacity', .03);

    const area = d3.area().curve(d3.curveMonotoneX).x(d => x(d.year)).y0(h).y1(d => y(d.pack));
    const line = d3.line().curve(d3.curveMonotoneX).x(d => x(d.year)).y(d => y(d.pack));

    g.append('path').datum(data).attr('d', area).attr('fill', 'url(#pb-grad)');
    const p = g.append('path').datum(data).attr('fill', 'none')
      .attr('stroke', AMBER).attr('stroke-width', 3.6)
      .attr('stroke-linecap', 'round').attr('d', line);

    g.append('g').selectAll('circle').data(data).join('circle')
      .attr('cx', d => x(d.year)).attr('cy', d => y(d.pack)).attr('r', 3.8)
      .attr('fill', d => d.forecast ? '#15181C' : AMBER)
      .attr('stroke', AMBER).attr('stroke-width', 2);

    // 2022 反弹标注
    const d22 = data.find(d => d.year === 2022);
    g.append('line').attr('x1', x(2022)).attr('x2', x(2022))
      .attr('y1', y(d22.pack)).attr('y2', y(d22.pack) - 26)
      .attr('stroke', 'rgba(255,255,255,.35)').attr('stroke-width', 1).attr('stroke-dasharray', '2 3');
    g.append('text').attr('x', x(2022)).attr('y', y(d22.pack) - 32)
      .attr('text-anchor', 'middle')
      .attr('style', 'font-size:10.5px;font-family:var(--mono);fill:rgba(255,255,255,.75)')
      .text('↑ 锂镍涨价');

    // 起止
    g.append('text').attr('x', x(2015)).attr('y', y(400) - 12).attr('text-anchor', 'middle')
      .attr('style', 'font-size:13px;font-family:var(--mono);font-weight:700;fill:#fff').text('$400');
    g.append('text').attr('x', x(2025)).attr('y', y(108) + 26).attr('text-anchor', 'middle')
      .attr('style', 'font-size:13px;font-family:var(--mono);font-weight:700;fill:' + AMBER).text('$108');
    g.append('text').attr('x', x(2026)).attr('y', y(95) + 26).attr('text-anchor', 'middle')
      .attr('style', 'font-size:10.5px;font-family:var(--mono);fill:rgba(255,255,255,.5)').text('$95 预测');

    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h)
      .attr('stroke', 'rgba(255,255,255,.18)').attr('stroke-width', 1);
    [2015, 2018, 2021, 2024, 2026].forEach(yr => {
      g.append('text').attr('x', x(yr)).attr('y', h + 22)
        .attr('text-anchor', 'middle')
        .attr('style', 'font-size:10.5px;font-family:var(--mono);fill:' + axisTxt).text(yr);
    });

    if (animate) {
      const L = p.node().getTotalLength();
      p.attr('stroke-dasharray', L + ' ' + L).attr('stroke-dashoffset', L)
        .transition().duration(1600).ease(d3.easeCubicOut).attr('stroke-dashoffset', 0);
    }
  }

  /* ---------- 海报 C：出口柱状（蓝调底） ---------- */
  function vizC(animate) {
    const svg = host('poster-c-viz');
    if (!svg) return;
    const data = D.exportsAx;
    const m = { t: 40, r: 30, b: 44, l: 52 };
    const w = VB.w - m.l - m.r, h = VB.h - m.t - m.b;
    const g = svg.append('g').attr('transform', 'translate(' + m.l + ',' + m.t + ')');
    const x = d3.scaleBand().domain(data.map(d => d.year)).range([0, w]).padding(0.34);
    const y = d3.scaleLinear().domain([0, 300]).range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(5)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('stroke', C.line).attr('stroke-width', 1);
    g.append('g').selectAll('text').data(y.ticks(5)).join('text')
      .attr('x', -10).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text')
      .text(d => d + '万');

    const defs = svg.append('defs');
    const grad = defs.append('linearGradient').attr('id', 'pc-grad')
      .attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
    grad.append('stop').attr('offset', '0%').attr('stop-color', C.bev).attr('stop-opacity', .95);
    grad.append('stop').attr('offset', '100%').attr('stop-color', C.bev).attr('stop-opacity', .42);

    const bars = g.append('g').selectAll('g').data(data).join('g');
    bars.append('rect')
      .attr('x', d => x(d.year)).attr('width', x.bandwidth())
      .attr('y', animate ? h : d => y(d.nev))
      .attr('height', animate ? 0 : d => h - y(d.nev))
      .attr('fill', 'url(#pc-grad)').attr('rx', 2);

    bars.append('text')
      .attr('x', d => x(d.year) + x.bandwidth() / 2)
      .attr('y', d => y(d.nev) - 20)
      .attr('text-anchor', 'middle')
      .attr('style', 'font-size:12.5px;font-family:var(--mono);font-weight:700;fill:' + C.bev)
      .text(d => d.nev >= 100 ? d.nev.toFixed(0) : d.nev.toFixed(1));

    bars.append('text')
      .attr('x', d => x(d.year) + x.bandwidth() / 2)
      .attr('y', d => y(d.nev) - 6)
      .attr('text-anchor', 'middle')
      .attr('style', 'font-size:10px;font-family:var(--mono);fill:' + C.ink4)
      .text(d => '占 ' + d.share.toFixed(0) + '%');

    if (animate) {
      bars.select('rect').transition().duration(1100)
        .delay((d, i) => i * 90).ease(d3.easeCubicOut)
        .attr('y', d => y(d.nev))
        .attr('height', d => h - y(d.nev));
    }

    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h).attr('class', 'axis-line');
    data.forEach(d => {
      g.append('text').attr('x', x(d.year) + x.bandwidth() / 2).attr('y', h + 22)
        .attr('text-anchor', 'middle').attr('class', 'axis-text').text(d.year);
    });
  }

  /* ---------- 数字滚动 ---------- */
  function countUp(el) {
    const to = +el.dataset.countTo;
    if (isNaN(to)) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { el.textContent = String(to); return; }
    const dur = 1400;
    let start = null;
    function step(ts) {
      if (start == null) start = ts;
      const t = Math.min(1, (ts - start) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      el.textContent = String(Math.round(to * e));
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = String(to);
    }
    requestAnimationFrame(step);
  }

  /* ---------- 控制 ---------- */
  const VIZ = { a: vizA, b: vizB, c: vizC };
  const shown = { a: false, b: false, c: false };

  function setup(id, kind) {
    const sec = document.getElementById(id);
    if (!sec) return;
    const play = () => {
      shown[kind] = true;
      VIZ[kind](true);
      const num = sec.querySelector('[data-count-to]');
      if (num) countUp(num);
      sec.classList.add('is-in');
    };
    if (!('IntersectionObserver' in window)) { play(); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        io.disconnect();
        play();
      });
    }, { threshold: 0.32 });
    io.observe(sec);
  }

  function init() {
    setup('poster-a', 'a');
    setup('poster-b', 'b');
    setup('poster-c', 'c');
  }

  function redraw() {
    Object.keys(shown).forEach(k => { if (shown[k]) VIZ[k](false); });
  }

  window.SHIFT_PAGES = window.SHIFT_PAGES || {};
  window.SHIFT_PAGES.posters = { init, redraw };
})();
