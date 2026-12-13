/* ============================================================
   Hero 换挡仪表 + 序章流 + 01 换挡
   ============================================================ */

(function () {
  'use strict';
  const K = window.SHIFT_CORE;
  const D = window.SHIFT;
  const C = K.Colors;

  /* ══════════════ Hero：换挡仪表（渗透率 S 曲线扫动） ══════════════ */
  function drawHeroGauge() {
    const host = document.getElementById('morph');
    if (!host) return;

    const W = 1000, H = 300;
    const svg = d3.select(host).append('svg')
      .attr('viewBox', '0 0 ' + W + ' ' + H)
      .attr('preserveAspectRatio', 'xMidYMid meet');

    const m = { top: 28, right: 22, bottom: 40, left: 24 };
    const iw = W - m.left - m.right;
    const ih = H - m.top - m.bottom;

    const data = D.marketYearly;
    const x = d3.scaleLinear().domain([2015, 2025]).range([m.left, m.left + iw]);
    const y = d3.scaleLinear().domain([0, 55]).range([m.top + ih, m.top]);

    const g = svg.append('g');

    // 时代背景带
    g.append('rect')
      .attr('x', m.left).attr('y', m.top)
      .attr('width', x(2020) - m.left).attr('height', ih)
      .attr('fill', C.ice).attr('opacity', .07);
    g.append('rect')
      .attr('x', x(2022)).attr('y', m.top)
      .attr('width', (m.left + iw) - x(2022)).attr('height', ih)
      .attr('fill', C.bev).attr('opacity', .07);

    // 50% 临界线
    g.append('line').attr('x1', m.left).attr('x2', m.left + iw)
      .attr('y1', y(50)).attr('y2', y(50))
      .attr('stroke', C.ink3).attr('stroke-width', 1).attr('stroke-dasharray', '2 5')
      .attr('opacity', .7);
    g.append('text').attr('x', m.left + iw).attr('y', y(50) - 6)
      .attr('text-anchor', 'end').attr('class', 'anno-text')
      .text('50% 临界');

    // 横向网格 + y 刻度
    y.ticks(4).forEach(v => {
      if (v === 0) return;
      g.append('line').attr('x1', m.left).attr('x2', m.left + iw)
        .attr('y1', y(v)).attr('y2', y(v)).attr('class', 'grid-line');
      g.append('text').attr('x', m.left - 7).attr('y', y(v)).attr('dy', '0.32em')
        .attr('text-anchor', 'end').attr('class', 'axis-text').text(v + '%');
    });

    // 曲线下方渐变填充（用裁剪随游标展开）
    const defs = svg.append('defs');
    const grad = defs.append('linearGradient').attr('id', 'hero-fill')
      .attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
    grad.append('stop').attr('offset', '0%').attr('stop-color', C.bev).attr('stop-opacity', .22);
    grad.append('stop').attr('offset', '100%').attr('stop-color', C.bev).attr('stop-opacity', .02);
    const clipId = 'hero-area-clip';
    defs.append('clipPath').attr('id', clipId).append('rect')
      .attr('x', m.left).attr('y', 0).attr('width', 0).attr('height', H);

    const area = d3.area().curve(d3.curveMonotoneX)
      .x(d => x(d.year)).y0(y(0)).y1(d => y(d.pen));
    const line = d3.line().curve(d3.curveMonotoneX)
      .x(d => x(d.year)).y(d => y(d.pen));

    g.append('path').datum(data).attr('d', area).attr('fill', 'url(#hero-fill)')
      .attr('clip-path', 'url(#' + clipId + ')');

    const curve = g.append('path').datum(data).attr('d', line)
      .attr('fill', 'none').attr('stroke', C.bev).attr('stroke-width', 3)
      .attr('stroke-linecap', 'round');

    // 换挡点（2021 结构加速起点）
    const sx = x(2021);
    g.append('line').attr('x1', sx).attr('x2', sx).attr('y1', m.top).attr('y2', m.top + ih)
      .attr('stroke', C.accent).attr('stroke-width', 1.2).attr('stroke-dasharray', '3 4')
      .attr('opacity', .8);
    g.append('text').attr('x', sx).attr('y', m.top - 9)
      .attr('text-anchor', 'middle').attr('class', 'anno-text')
      .attr('style', 'fill:' + C.accent + ';font-weight:600').text('换挡点 2021');

    // x 轴年份
    g.append('line').attr('x1', m.left).attr('x2', m.left + iw)
      .attr('y1', m.top + ih).attr('y2', m.top + ih).attr('class', 'axis-line');
    data.forEach(d => {
      g.append('text').attr('x', x(d.year)).attr('y', m.top + ih + 18)
        .attr('text-anchor', 'middle').attr('class', 'axis-text')
        .text(d.year);
    });

    // 末期 SHIFT 章戳
    const stamp = g.append('g').attr('opacity', 0);
    stamp.append('text').attr('x', m.left + iw - 4).attr('y', y(47.94) - 16)
      .attr('text-anchor', 'end')
      .attr('style', 'font-family:var(--mono);font-size:11px;letter-spacing:.3em;fill:' + C.ink4)
      .text('SHIFT');

    // 沿曲线移动的游标
    const cursor = g.append('g').attr('opacity', 0);
    cursor.append('line').attr('x1', m.left).attr('x2', m.left).attr('y1', m.top).attr('y2', m.top + ih)
      .attr('stroke', C.ink).attr('stroke-width', 1).attr('stroke-dasharray', '3 3');
    cursor.append('circle').attr('r', 5.5)
      .attr('fill', '#fff').attr('stroke', C.bev).attr('stroke-width', 2.4);
    const lab = cursor.append('g');
    lab.append('rect').attr('rx', 3).attr('height', 22)
      .attr('fill', C.ink).attr('opacity', .92);
    const labYear = lab.append('text')
      .attr('style', 'font-family:var(--mono);font-size:11.5px;font-weight:600;fill:#fff');
    const labVal = lab.append('text')
      .attr('style', 'font-family:var(--mono);font-size:11.5px;fill:rgba(255,255,255,.78)');

    const clipRect = svg.select('#' + clipId + ' rect');

    function placeCursor(e) {
      const pt = curve.node().getPointAtLength(e * totalLen);
      const px = pt.x, py = pt.y;
      const yearF = x.invert(px);
      const penV = y.invert(py);
      cursor.select('line').attr('x1', px).attr('x2', px);
      cursor.select('circle').attr('cx', px).attr('cy', py);
      clipRect.attr('width', Math.max(0, px - m.left));
      const year = Math.round(yearF);
      labYear.text(year);
      labVal.text(penV.toFixed(1) + '%');
      const bw = 88;
      const bx = Math.min(px + 12, m.left + iw - bw);
      const by = Math.max(m.top, py - 34);
      lab.attr('transform', 'translate(' + bx + ',' + by + ')');
      lab.select('rect').attr('width', bw);
      labYear.attr('x', 9).attr('y', 15);
      labVal.attr('x', bw - 9).attr('y', 15).attr('text-anchor', 'end');
    }

    const totalLen = curve.node().getTotalLength();
    curve.attr('stroke-dasharray', totalLen + ' ' + totalLen).attr('stroke-dashoffset', totalLen);

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function showFinal() {
      curve.attr('stroke-dashoffset', 0);
      clipRect.attr('width', iw);
      stamp.attr('opacity', 1);
      cursor.attr('opacity', 1);
      placeCursor(1);
    }
    if (reduce) { showFinal(); return; }

    let start = null;
    const DUR = 2600;
    function step(ts) {
      if (start == null) start = ts;
      const t = Math.min(1, (ts - start) / DUR);
      const e = 1 - Math.pow(1 - t, 3);
      curve.attr('stroke-dashoffset', totalLen * (1 - e));
      cursor.attr('opacity', Math.min(1, e * 1.5));
      placeCursor(e);
      if (t < 1) requestAnimationFrame(step);
      else stamp.attr('opacity', 1);
    }
    // 仪表已移至序章顶部：滚动进入视口后再启动扫动，避免开场白放
    if ('IntersectionObserver' in window) {
      const gio = new IntersectionObserver((entries) => {
        entries.forEach(en => {
          if (en.isIntersecting) { gio.disconnect(); requestAnimationFrame(step); }
        });
      }, { threshold: 0.35 });
      gio.observe(host);
    } else {
      setTimeout(() => requestAnimationFrame(step), 340);
    }
  }

  /* ══════════════ 序章：三年份渗透率并排（一页内） ══════════════ */
  let prologueReady = false;

  function drawPrologueBars() {
    const el = document.getElementById('prologue-bars');
    if (!el) return;

    const W = 1000, H = 360;
    const svg = d3.select(el)
      .attr('viewBox', '0 0 ' + W + ' ' + H)
      .attr('height', H);
    svg.selectAll('*').remove();

    const years = [2015, 2020, 2025];
    const recs = years.map(y => D.marketYearly.find(d => d.year === y)).filter(Boolean);
    const tags = { 2015: '支流', 2020: '变宽', 2025: '交叉' };

    const x0 = 112, x1 = 980, barW = x1 - x0;   // 868
    const top = 66, rowH = 86, barH = 30;

    // 50% 临界线（贯穿三行）
    const x50 = x0 + 0.5 * barW;
    svg.append('line')
      .attr('x1', x50).attr('x2', x50)
      .attr('y1', top - 28).attr('y2', top + recs.length * rowH - 20)
      .attr('stroke', C.ink3).attr('stroke-width', 1)
      .attr('stroke-dasharray', '2 5').attr('opacity', .7);
    svg.append('text').attr('x', x50).attr('y', top - 34)
      .attr('text-anchor', 'middle').attr('class', 'anno-text')
      .attr('style', 'fill:' + C.ink3).text('50% 交叉线');

    const g = svg.append('g');
    recs.forEach((rec, i) => {
      const cy = top + i * rowH;
      const y = cy - barH / 2;
      const fin = (rec.pen / 100) * barW;

      // 轨道（燃油及其余）
      g.append('rect')
        .attr('x', x0).attr('y', y).attr('width', barW).attr('height', barH)
        .attr('fill', C.ice).attr('opacity', .16).attr('rx', 2);

      // 新能源填充
      g.append('rect').attr('class', 'pl-fill')
        .attr('x', x0).attr('y', y)
        .attr('width', prologueReady ? fin : 0)
        .attr('height', barH)
        .attr('fill', C.bev).attr('opacity', .92).attr('rx', 2)
        .attr('data-fin', fin);

      // 左侧年份 + 标签
      g.append('text').attr('x', 0).attr('y', cy - 2)
        .attr('class', 'pl-year').text(rec.year);
      g.append('text').attr('x', 0).attr('y', cy + 16)
        .attr('class', 'pl-tag').text(tags[rec.year] || '');

      // 百分比读数（填充末端右侧）
      g.append('text').attr('x', x0 + fin + 12).attr('y', cy + 5)
        .attr('class', 'pl-pct').text(rec.pen.toFixed(1) + '%');
      if (rec.year === 2025) {
        g.append('text').attr('x', x0 + fin + 12).attr('y', cy + 23)
          .attr('class', 'pl-note').text('国内口径 50.8%');
      }
    });

    // 0 / 100 轴标
    const baseY = top + recs.length * rowH - 2;
    svg.append('text').attr('x', x0).attr('y', baseY).attr('class', 'axis-text').text('0%');
    svg.append('text').attr('x', x1).attr('y', baseY).attr('text-anchor', 'end')
      .attr('class', 'axis-text').text('100%');
  }

  function animatePrologueBars() {
    prologueReady = true;
    const el = document.getElementById('prologue-bars');
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const fills = d3.select(el).selectAll('.pl-fill');
    fills.attr('width', 0);
    fills.transition().duration(1100).delay((d, i) => i * 220).ease(d3.easeCubicOut)
      .attr('width', function () { return +this.getAttribute('data-fin'); });
  }

  function setupPrologueObserver() {
    const sec = document.getElementById('prologue');
    if (!sec || !('IntersectionObserver' in window)) { prologueReady = true; return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) { animatePrologueBars(); io.disconnect(); }
      });
    }, { threshold: 0.3 });
    io.observe(sec);
  }

  /* ══════════════ 01 主图1：市场替代河流 ══════════════ */
  let ch1State = { idx: D.marketYearly.length - 1 };

  function drawCh1Stream() {
    const f = K.frame('chart-ch1-stream', { top: 20, right: 20, bottom: 34, left: 56 });
    if (!f) return;
    const { g, w, h } = f;
    const data = D.marketYearly;

    const stack = data.map(d => ({
      year: d.year,
      NEV: d.nev,
      ICE: Math.max(0, d.total - d.nev),
      pen: d.pen
    }));

    const x = d3.scaleLinear()
      .domain(d3.extent(data, d => d.year))
      .range([0, w]);
    const y = d3.scaleLinear()
      .domain([0, d3.max(stack, d => d.NEV + d.ICE) * 1.04])
      .range([h, 0]);

    // 网格
    g.append('g').selectAll('line').data(y.ticks(5)).join('line')
      .attr('x1', 0).attr('x2', w)
      .attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(5)).join('text')
      .attr('x', -10).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text')
      .text(d => K.shortNum(d));

    // 面积：ICE 在下，NEV 在上
    const area = d3.area()
      .curve(d3.curveMonotoneX)
      .x(d => x(d.data.year));

    const series = d3.stack().keys(['ICE', 'NEV'])(
      stack.map(d => ({ year: d.year, ICE: d.ICE, NEV: d.NEV, pen: d.pen }))
    );

    const colors = { ICE: C.ice, NEV: C.bev };

    g.append('g').selectAll('path').data(series).join('path')
      .attr('fill', d => colors[d.key])
      .attr('opacity', d => d.key === 'ICE' ? .26 : .88)
      .attr('d', area.y0(d => y(d[0])).y1(d => y(d[1])));

    // 分界线：新能源累计上沿
    const nevLine = d3.line()
      .curve(d3.curveMonotoneX)
      .x(d => x(d.year))
      .y(d => y(d.NEV));
    g.append('path').datum(stack)
      .attr('fill', 'none').attr('stroke', C.bev)
      .attr('stroke-width', 2).attr('d', nevLine);

    // x 轴
    const xAxis = g.append('g').attr('transform', 'translate(0,' + h + ')');
    xAxis.selectAll('text').data(data.map(d => d.year).filter(y => y % 2 === 1)).join('text')
      .attr('x', d => x(d)).attr('y', 18)
      .attr('text-anchor', 'middle').attr('class', 'axis-text')
      .text(d => d);
    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h)
      .attr('class', 'axis-line');

    // 事件标记
    const evMap = {
      2018: '补贴大幅退坡',
      2020: '国产 Model 3',
      2022: '国补退出',
      2025: '购置税减半'
    };
    Object.keys(evMap).forEach(yr => {
      const d = stack.find(s => s.year === +yr);
      if (!d) return;
      const px = x(d.year), py = y(d.NEV + d.ICE);
      g.append('line').attr('x1', px).attr('x2', px)
        .attr('y1', py).attr('y2', py - 14)
        .attr('class', 'anno-line');
      g.append('circle').attr('cx', px).attr('cy', py - 14).attr('r', 2.6)
        .attr('fill', C.accent);
      g.append('text').attr('x', px).attr('y', py - 22)
        .attr('text-anchor', 'middle').attr('class', 'anno-text')
        .attr('style', 'font-size:10px').text(evMap[yr]);
    });

    // 当前年份游标
    const cursor = g.append('g').attr('class', 'ch1-cursor');
    cursor.append('line').attr('y1', 0).attr('y2', h)
      .attr('stroke', C.ink).attr('stroke-width', 1).attr('stroke-dasharray', '3 3');

    window.SHIFT_CH1 = { update: (i) => updateCursor(i, x, y, stack, cursor, g, w, h) };
    updateCursor(ch1State.idx, x, y, stack, cursor, g, w, h);
  }

  function updateCursor(i, x, y, stack, cursor, g, w, h) {
    const d = stack[i];
    if (!d) return;
    const px = x(d.year);
    cursor.select('line').attr('x1', px).attr('x2', px);
    g.selectAll('.ch1-marker').remove();
    const mk = g.append('g').attr('class', 'ch1-marker');
    mk.append('circle').attr('cx', px).attr('cy', y(d.NEV)).attr('r', 4.5)
      .attr('fill', '#fff').attr('stroke', C.bev).attr('stroke-width', 2);
    mk.append('circle').attr('cx', px).attr('cy', y(d.NEV + d.ICE)).attr('r', 4)
      .attr('fill', '#fff').attr('stroke', C.ice).attr('stroke-width', 2);
    // 渗透率标注
    mk.append('text').attr('x', Math.min(px + 10, w - 4)).attr('y', y(d.NEV) - 12)
      .attr('text-anchor', px > w - 70 ? 'end' : 'start')
      .attr('style', 'font-size:11.5px;fill:' + C.bev + ';font-family:var(--mono);font-weight:600')
      .text(d.pen.toFixed(1) + '%');
  }

  function updateCh1Readouts(i) {
    const d = D.marketYearly[i];
    const prev = D.marketYearly[i - 1];
    const yoy = prev ? ((d.nev / prev.nev - 1) * 100) : null;
    const host = document.getElementById('ch1-readouts');
    if (!host) return;
    const yEl = document.getElementById('ch1-year');
    if (yEl) yEl.textContent = d.year;

    const items = [
      { k: '新能源销量', v: K.fmt.n1(d.nev), u: '万辆' },
      { k: '市场渗透率', v: K.fmt.pct(d.pen) },
      { k: '同比增速', v: yoy == null ? '—' : K.fmt.sign(yoy) + '%',
        cls: yoy == null ? '' : (yoy >= 0 ? 'up' : 'down') },
      { k: '纯电占比', v: K.fmt.pct(d.bev) },
      { k: '插混占比', v: K.fmt.pct(d.phev) },
      { k: '增程占比', v: d.erev ? K.fmt.pct(d.erev) : '—' }
    ];
    host.innerHTML = items.map(it =>
      '<div class="readout"><p class="readout__k">' + it.k + '</p>' +
      '<p class="readout__v">' + it.v + '<small>' + (it.u || '') + '</small></p>' +
      (it.cls ? '<p class="readout__d ' + it.cls + '">' + it.v + '</p>' : '') +
      '</div>'
    ).join('');
  }

  /* ══════════════ 01 主图2：S 曲线 + 变点检测 ══════════════ */
  function drawCh1Scurve() {
    const f = K.frame('chart-ch1-scurve', { top: 22, right: 24, bottom: 38, left: 46 });
    if (!f) return;
    const { g, w, h } = f;
    const data = D.marketYearly;
    const series = data.map(d => d.pen);

    const segs = K.autoSegments(series, 5);

    const x = d3.scaleLinear().domain(d3.extent(data, d => d.year)).range([0, w]);
    const y = d3.scaleLinear().domain([0, 55]).range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(6)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(6)).join('text')
      .attr('x', -10).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text')
      .text(d => d + '%');

    // 阶段背景带
    const palette = ['#EEF1F5', '#E4EBF5', '#D9E5F7', '#C7DAF6', '#B5CDF5'];
    segs.forEach((s, i) => {
      const y0 = data[s.start].year, y1 = data[s.end].year;
      g.append('rect')
        .attr('x', x(y0)).attr('width', Math.max(2, x(y1) - x(y0)))
        .attr('y', 0).attr('height', h)
        .attr('fill', palette[i % palette.length])
        .attr('opacity', .58);
      // 阶段均值线
      g.append('line')
        .attr('x1', x(y0)).attr('x2', x(y1))
        .attr('y1', y(s.mean)).attr('y2', y(s.mean))
        .attr('stroke', C.ink3).attr('stroke-width', 1.2).attr('stroke-dasharray', '4 3');
    });

    // 变点竖线
    const cutYears = segs.slice(1).map(s => data[s.start].year);
    cutYears.forEach(yr => {
      g.append('line').attr('x1', x(yr)).attr('x2', x(yr))
        .attr('y1', 0).attr('y2', h)
        .attr('stroke', C.accent).attr('stroke-width', 1.4).attr('opacity', .8);
      g.append('text').attr('x', x(yr)).attr('y', -7)
        .attr('text-anchor', 'middle').attr('class', 'axis-text')
        .attr('style', 'fill:' + C.accent + ';font-weight:600')
        .text(yr);
    });

    // 主曲线
    const line = d3.line().curve(d3.curveMonotoneX)
      .x(d => x(d.year)).y(d => y(d.pen));
    g.append('path').datum(data).attr('fill', 'none')
      .attr('stroke', C.bev).attr('stroke-width', 2.6).attr('d', line);

    // 点
    g.append('g').selectAll('circle').data(data).join('circle')
      .attr('cx', d => x(d.year)).attr('cy', d => y(d.pen)).attr('r', 3.4)
      .attr('fill', '#fff').attr('stroke', C.bev).attr('stroke-width', 1.8)
      .style('cursor', 'pointer')
      .on('mousemove', function (ev, d) {
        K.Tip.show(
          '<div class="tip__t">' + d.year + ' 年</div>' +
          K.Tip.row('渗透率', K.fmt.pct(d.pen), C.bev) +
          K.Tip.row('新能源销量', K.fmt.n1(d.nev) + ' 万辆') +
          K.Tip.row('纯电 / 插混 / 增程',
            K.fmt.n1(d.bev) + ' / ' + K.fmt.n1(d.phev) + ' / ' + K.fmt.n1(d.erev)),
          ev.clientX, ev.clientY);
      })
      .on('mouseleave', () => K.Tip.hide());

    // x 轴
    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h)
      .attr('class', 'axis-line');
    g.append('g').selectAll('text').data(data.map(d => d.year)).join('text')
      .attr('x', d => x(d)).attr('y', h + 18)
      .attr('text-anchor', 'middle').attr('class', 'axis-text')
      .text(d => String(d).slice(2));

    // 50% 参考线
    g.append('line').attr('x1', 0).attr('x2', w)
      .attr('y1', y(50)).attr('y2', y(50))
      .attr('stroke', C.ink3).attr('stroke-width', 1).attr('stroke-dasharray', '2 4');
    g.append('text').attr('x', w).attr('y', y(50) - 6)
      .attr('text-anchor', 'end').attr('class', 'anno-text')
      .text('50% 临界线');

    renderCh1Phases(segs, cutYears);
  }

  const PHASE_NAMES = ['萌芽期', '蓄力期', '加速期', '渗透突破期', '主导期'];

  function renderCh1Phases(segs, cutYears) {
    const host = document.getElementById('ch1-phases');
    if (!host) return;
    const data = D.marketYearly;
    const rows = segs.map((s, i) => {
      const y0 = data[s.start].year, y1 = data[s.end].year;
      const first = data[s.start], last = data[s.end];
      const growth = (last.pen / first.pen);
      return {
        name: PHASE_NAMES[i] || ('阶段 ' + (i + 1)),
        span: y0 + (y1 > y0 ? ' - ' + y1 : ''),
        from: first.pen, to: last.pen, growth: growth
      };
    });
    host.innerHTML =
      '<table class="tbl"><thead><tr><th>阶段</th><th>区间</th><th class="n">起</th>' +
      '<th class="n">止</th><th class="n">倍数</th></tr></thead><tbody>' +
      rows.map(r =>
        '<tr><td>' + r.name + '</td><td style="font-family:var(--mono);font-size:12px">' +
        r.span + '</td><td class="n">' + r.from.toFixed(1) + '%</td>' +
        '<td class="n">' + r.to.toFixed(1) + '%</td>' +
        '<td class="n" style="color:' + (r.growth >= 2 ? '#C0392B' : C.ink2) + '">' +
        r.growth.toFixed(1) + '×</td></tr>'
      ).join('') +
      '</tbody></table>' +
      '<p class="caption" style="margin-top:14px">变点年份：<span style="font-family:var(--mono);font-weight:600">' +
      cutYears.join(' / ') + '</span>。每一段的横向虚线是该段的渗透率均值，' +
      '分段使段内离差平方和之和最小。</p>';
  }

  /* ══════════════ 01 主图3：全球坐标 ══════════════ */
  const REGION = {
    china:  { label: '中国', color: C.bev },
    europe: { label: '欧洲', color: '#2FA98C' },
    us:     { label: '美国', color: C.phev },
    world:  { label: '全球', color: C.ice }
  };

  function drawGlobal() {
    const f = K.frame('chart-ch1-global', { top: 26, right: 22, bottom: 38, left: 44 });
    if (!f) return;
    const { g, w, h } = f;
    const data = D.globalShare;
    const years = data.map(d => d.year);
    const keys = ['china', 'europe', 'us', 'world'];

    const x = d3.scalePoint().domain(years).range([0, w]).padding(0.12);
    const y = d3.scaleLinear().domain([0, 60]).range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(6)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(6)).join('text')
      .attr('x', -10).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text').text(d => d + '%');
    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h)
      .attr('class', 'axis-line');
    years.forEach(yr => {
      g.append('text').attr('x', x(yr)).attr('y', h + 19)
        .attr('text-anchor', 'middle').attr('class', 'axis-text').text(yr);
    });

    const line = d3.line().curve(d3.curveMonotoneX)
      .x(d => x(d.year)).y(d => y(d.v));

    keys.forEach(k => {
      const series = data.map(d => ({ year: d.year, v: d[k] }));
      const col = REGION[k].color;
      const isChina = k === 'china';
      g.append('path').datum(series).attr('fill', 'none')
        .attr('stroke', col).attr('stroke-width', isChina ? 3 : 1.8)
        .attr('stroke-opacity', isChina ? 1 : .85)
        .attr('stroke-linecap', 'round').attr('d', line);
      g.append('g').selectAll('circle').data(series).join('circle')
        .attr('cx', d => x(d.year)).attr('cy', d => y(d.v))
        .attr('r', isChina ? 3.6 : 2.8)
        .attr('fill', '#fff').attr('stroke', col)
        .attr('stroke-width', isChina ? 2.2 : 1.6)
        .style('cursor', 'pointer')
        .on('mousemove', function (ev, d) {
          K.Tip.show('<div class="tip__t">' + REGION[k].label + ' · ' + d.year + '</div>' +
            K.Tip.row('新能源/电动化渗透率', d.v + '%', col), ev.clientX, ev.clientY);
        }).on('mouseleave', () => K.Tip.hide());
      // 末端标签
      const last = series[series.length - 1];
      g.append('text').attr('x', x(last.year) + (isChina ? 8 : 7))
        .attr('y', y(last.v) + 3.5)
        .attr('style', 'font-size:11px;font-weight:' + (isChina ? 700 : 500) +
          ';fill:' + col + ';font-family:var(--mono)')
        .text(REGION[k].label + ' ' + last.v + '%');
    });

    K.renderLegend('lg-ch1-global', keys.map(k =>
      ({ color: REGION[k].color, label: REGION[k].label })));
  }

  /* ══════════════ 01 主图4：出海 ══════════════ */
  function drawExport() {
    const f = K.frame('chart-ch1-export', { top: 24, right: 18, bottom: 38, left: 44 });
    if (!f) return;
    const { g, w, h } = f;
    const data = D.exportsAx;
    const x = d3.scaleBand().domain(data.map(d => d.year)).range([0, w]).padding(0.32);
    const y = d3.scaleLinear().domain([0, d3.max(data, d => d.nev) * 1.18]).range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(5)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(5)).join('text')
      .attr('x', -10).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text')
      .text(d => d + '万');
    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h)
      .attr('class', 'axis-line');
    data.forEach(d => {
      g.append('text').attr('x', x(d.year) + x.bandwidth() / 2).attr('y', h + 19)
        .attr('text-anchor', 'middle').attr('class', 'axis-text').text(d.year);
    });

    const grad = g.append('linearGradient').attr('id', 'exp-grad')
      .attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
    grad.append('stop').attr('offset', '0%').attr('stop-color', C.bev).attr('stop-opacity', .95);
    grad.append('stop').attr('offset', '100%').attr('stop-color', C.bev).attr('stop-opacity', .55);

    data.forEach(d => {
      const bx = x(d.year), bw = x.bandwidth();
      const bh = h - y(d.nev);
      g.append('rect').attr('x', bx).attr('y', y(d.nev)).attr('width', bw).attr('height', bh)
        .attr('fill', 'url(#exp-grad)').attr('rx', 1).attr('class', 'hit')
        .on('mousemove', function (ev) {
          K.Tip.show('<div class="tip__t">' + d.year + ' 年</div>' +
            K.Tip.row('新能源出口', d.nev.toFixed(1) + ' 万辆', C.bev) +
            K.Tip.row('占汽车出口', d.share.toFixed(1) + '%') +
            K.Tip.row('汽车总出口', d.total.toFixed(1) + ' 万辆'),
            ev.clientX, ev.clientY);
        }).on('mouseleave', () => K.Tip.hide());
      // 出口量
      g.append('text').attr('x', bx + bw / 2).attr('y', y(d.nev) - 16)
        .attr('text-anchor', 'middle')
        .attr('style', 'font-size:12px;font-weight:600;fill:' + C.bev + ';font-family:var(--mono)')
        .text(d.nev.toFixed(0));
      // 占比
      g.append('text').attr('x', bx + bw / 2).attr('y', y(d.nev) - 3)
        .attr('text-anchor', 'middle')
        .attr('style', 'font-size:10px;fill:' + C.ink3 + ';font-family:var(--mono)')
        .text('占出口 ' + d.share.toFixed(0) + '%');
    });
  }

  /* ══════════════ 初始化 ══════════════ */
  function init() {
    drawHeroGauge();

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    prologueReady = reduce;
    drawPrologueBars();
    if (!reduce) setupPrologueObserver();

    const slider = document.getElementById('ch1-slider');
    if (slider) {
      slider.max = String(D.marketYearly.length - 1);
      slider.addEventListener('input', () => {
        ch1State.idx = +slider.value;
        updateCh1Readouts(ch1State.idx);
        if (window.SHIFT_CH1) window.SHIFT_CH1.update(ch1State.idx);
      });
    }
    updateCh1Readouts(ch1State.idx);
  }

  function redraw() {
    drawCh1Stream();
    drawCh1Scurve();
    drawGlobal();
    drawExport();
  }

  window.SHIFT_PAGES = window.SHIFT_PAGES || {};
  window.SHIFT_PAGES.ch1 = { init, redraw };
})();
