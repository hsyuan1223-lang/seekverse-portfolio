/* ============================================================
   03 下探：价格结构迁移 / 排名轨迹 / 价格×路线供给矩阵
   ============================================================ */

(function () {
  'use strict';
  const K = window.SHIFT_CORE;
  const D = window.SHIFT;
  const C = K.Colors;
  const BC = K.BandColors, BANDS = K.BandOrder;

  const PRICE = (window.SHIFT_PRICE || []).filter(d => d.share != null);
  const YEARS = Array.from(new Set(PRICE.map(d => d.year))).sort();

  /* 按年份取原始份额表 */
  function shareByYear(year) {
    const rows = PRICE.filter(d => d.year === year);
    const o = {};
    BANDS.forEach(b => {
      const r = rows.find(x => x.band === b);
      o[b] = r ? r.share : 0;
    });
    return o;
  }

  /* 来源自身的归集差异会让部分年份合计不足 100%（如 2025 年为 92.4%）。
     绘图前统一归一化，原始值保留在 tooltip 中展示。 */
  function normByYear(year) {
    const s = shareByYear(year);
    const tot = BANDS.reduce((a, b) => a + (s[b] || 0), 0) || 1;
    const o = {};
    BANDS.forEach(b => o[b] = (s[b] || 0) / tot * 100);
    return o;
  }
  function rawTotal(year) {
    const s = shareByYear(year);
    return BANDS.reduce((a, b) => a + (s[b] || 0), 0);
  }

  /* 排名表：每年每个价格带的名次 */
  function rankTable() {
    return YEARS.map(y => {
      const s = shareByYear(y);
      const sorted = BANDS.slice().sort((a, b) => (s[b] || 0) - (s[a] || 0));
      const o = { year: y };
      sorted.forEach((b, i) => o[b] = i + 1);
      o._share = s;
      return o;
    });
  }

  let matrixYear = YEARS[YEARS.length - 1];

  /* ══════════════ 主图1：100% 堆积面积 ══════════════ */
  function drawArea() {
    const f = K.frame('chart-ch3-area', { top: 20, right: 18, bottom: 34, left: 48 });
    if (!f) return;
    const { g, w, h } = f;

    // 绘图用归一化值，tooltip 展示原始值
    const rows = YEARS.map(y => {
      const o = { year: y };
      const s = normByYear(y);
      BANDS.forEach(b => o[b] = s[b] || 0);
      o._raw = shareByYear(y);
      o._rawTotal = rawTotal(y);
      return o;
    });

    const x = d3.scaleLinear().domain(d3.extent(YEARS)).range([0, w]);
    const y = d3.scaleLinear().domain([0, 100]).range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(5)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(5)).join('text')
      .attr('x', -10).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text')
      .text(d => d + '%');

    const stack = d3.stack().keys(BANDS).order(d3.stackOrderNone)(rows);
    const area = d3.area().curve(d3.curveMonotoneX)
      .x(d => x(d.data.year)).y0(d => y(d[0])).y1(d => y(d[1]));

    const paths = g.append('g').selectAll('path').data(stack).join('path')
      .attr('fill', d => BC[d.key])
      .attr('opacity', .92)
      .attr('d', area);

    // 描边强化边界
    g.append('g').selectAll('path.ln').data(stack).join('path')
      .attr('class', 'ln').attr('fill', 'none')
      .attr('stroke', '#fff').attr('stroke-width', 1.2)
      .attr('d', d3.line().curve(d3.curveMonotoneX)
        .x(dd => x(dd.data.year)).y(dd => y(dd[1])));

    // 交互：悬停显示该年完整结构
    const hoverLine = g.append('line')
      .attr('y1', 0).attr('y2', h)
      .attr('stroke', C.ink).attr('stroke-width', 1)
      .attr('stroke-dasharray', '3 3').attr('opacity', 0);

    g.append('rect').attr('width', w).attr('height', h)
      .attr('fill', 'transparent').style('cursor', 'crosshair')
      .on('mousemove', function (ev) {
        const mx = d3.pointer(ev, this)[0];
        const yr = Math.round(x.invert(mx));
        const row = rows.find(r => r.year === yr) || rows[rows.length - 1];
        hoverLine.attr('x1', x(row.year)).attr('x2', x(row.year)).attr('opacity', .6);
        const html = '<div class="tip__t">' + row.year + ' 年价格结构</div>' +
          BANDS.slice().sort((a, b) => (row._raw[b] || 0) - (row._raw[a] || 0)).map(b =>
            K.Tip.row(b, (row._raw[b] || 0).toFixed(1) + '%', BC[b])).join('') +
          (Math.abs(row._rawTotal - 100) > 1 ?
            '<div style="margin-top:5px;color:rgba(255,255,255,.6);font-size:11px">' +
            '原始合计 ' + row._rawTotal.toFixed(1) + '%，图上已归一化</div>' : '');
        K.Tip.show(html, ev.clientX, ev.clientY);
      })
      .on('mouseleave', () => { hoverLine.attr('opacity', 0); K.Tip.hide(); });

    // x 轴
    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h)
      .attr('class', 'axis-line');
    YEARS.forEach(yr => {
      g.append('text').attr('x', x(yr)).attr('y', h + 19)
        .attr('text-anchor', 'middle').attr('class', 'axis-text').text(yr);
    });

    // 末端标签
    const lastRow = rows[rows.length - 1];
    let acc = 0;
    BANDS.forEach(b => {
      const v = lastRow[b] || 0;
      const mid = y(acc + v / 2);
      acc += v;
      if (v < 4) return;
      g.append('text').attr('x', w - 8).attr('y', mid + 4)
        .attr('text-anchor', 'end')
        .attr('style', 'font-size:11px;font-family:var(--mono);font-weight:600;fill:' +
          (b === '10万以下' || b === '10-20万' ? '#fff' : '#fff'))
        .text(v.toFixed(1) + '%');
    });
  }

  /* ══════════════ 主图2：Bump Chart ══════════════ */
  function drawBump() {
    const f = K.frame('chart-ch3-bump', { top: 24, right: 74, bottom: 34, left: 44 });
    if (!f) return;
    const { g, w, h } = f;
    const rt = rankTable();

    const x = d3.scalePoint().domain(YEARS).range([0, w]).padding(0.06);
    const y = d3.scaleLinear().domain([0.6, BANDS.length + 0.4]).range([0, h]);

    // 排名刻度
    BANDS.forEach((_, i) => {
      g.append('text').attr('x', -12).attr('y', y(i + 1))
        .attr('dy', '0.34em').attr('text-anchor', 'end')
        .attr('class', 'axis-text').text('第 ' + (i + 1));
    });

    const line = d3.line().curve(d3.curveMonotoneX)
      .x(d => x(d.year)).y(d => y(d.v));

    BANDS.forEach(band => {
      const series = rt.map(r => ({ year: r.year, v: r[band], share: r._share[band] || 0 }));
      g.append('path').datum(series)
        .attr('fill', 'none').attr('stroke', BC[band]).attr('stroke-width', 3.2)
        .attr('stroke-linecap', 'round').attr('d', line);

      g.append('g').selectAll('circle').data(series).join('circle')
        .attr('cx', d => x(d.year)).attr('cy', d => y(d.v))
        .attr('r', 4.5).attr('fill', '#fff')
        .attr('stroke', BC[band]).attr('stroke-width', 2)
        .style('cursor', 'pointer')
        .on('mousemove', function (ev, d) {
          K.Tip.show('<div class="tip__t">' + band + '</div>' +
            K.Tip.row(d.year + ' 年排名', '第 ' + d.v, BC[band]) +
            K.Tip.row('份额', (d.share || 0).toFixed(1) + '%'),
            ev.clientX, ev.clientY);
        })
        .on('mouseleave', () => K.Tip.hide());
    });

    // 末端标签
    const last = rt[rt.length - 1];
    BANDS.forEach(band => {
      g.append('text').attr('x', w + 10).attr('y', y(last[band]))
        .attr('dy', '0.34em')
        .attr('style', 'font-size:11.5px;font-weight:600;fill:' + BC[band])
        .text(band);
    });

    // x 轴
    YEARS.forEach(yr => {
      g.append('text').attr('x', x(yr)).attr('y', h + 22)
        .attr('text-anchor', 'middle').attr('class', 'axis-text').text(yr);
    });
  }

  /* ══════════════ 主图3：价格 × 路线供给矩阵 ══════════════ */
  function drawMatrix() {
    const f = K.frame('chart-ch3-matrix', { top: 30, right: 14, bottom: 34, left: 62 });
    if (!f) return;
    const { g, w, h } = f;

    const models = (window.SHIFT_MODELS || []).filter(m => m.year && m.year <= matrixYear);
    const ROUTES = ['BEV', 'PHEV', 'EREV'];

    // 统计在售车型的价格带 × 路线分布
    const cells = [];
    BANDS.forEach(band => {
      ROUTES.forEach(route => {
        const v = models.filter(m => m.price_band === band && m.power_type === route).length;
        cells.push({ band, route, v });
      });
    });
    const max = d3.max(cells, d => d.v) || 1;

    const x = d3.scaleBand().domain(BANDS).range([0, w]).padding(0.16);
    const y = d3.scaleBand().domain(ROUTES).range([0, h]).padding(0.2);
    const r = d3.scaleSqrt().domain([0, max]).range([0, Math.min(x.bandwidth(), y.bandwidth()) / 2]);

    BANDS.forEach(b => {
      g.append('text').attr('x', x(b) + x.bandwidth() / 2).attr('y', -10)
        .attr('text-anchor', 'middle').attr('class', 'axis-text')
        .attr('style', 'font-size:10.5px').text(b);
    });
    ROUTES.forEach(rt => {
      g.append('text').attr('x', -12).attr('y', y(rt) + y.bandwidth() / 2)
        .attr('dy', '0.34em').attr('text-anchor', 'end')
        .attr('style', 'font-size:11px;font-family:var(--mono);font-weight:600;fill:' + C.power[rt])
        .text(rt);
    });

    const gCells = g.append('g').selectAll('g.cell').data(cells).join('g')
      .attr('class', 'cell')
      .attr('transform', d => 'translate(' + (x(d.band) + x.bandwidth() / 2) + ',' +
        (y(d.route) + y.bandwidth() / 2) + ')')
      .style('cursor', 'pointer');

    gCells.append('circle')
      .attr('r', d => d.v ? r(d.v) : 0)
      .attr('fill', d => C.power[d.route])
      .attr('fill-opacity', .2)
      .attr('stroke', d => C.power[d.route])
      .attr('stroke-width', 1.4);

    gCells.filter(d => d.v > 0).append('text')
      .attr('text-anchor', 'middle').attr('dy', '0.34em')
      .attr('style', d => 'font-size:11px;font-family:var(--mono);font-weight:600;fill:' + C.power[d.route])
      .attr('pointer-events', 'none')
      .text(d => d.v);

    gCells.on('mousemove', function (ev, d) {
      K.Tip.show('<div class="tip__t">' + d.band + ' · ' + d.route + '</div>' +
        K.Tip.row('在售车型数', d.v + ' 款', C.power[d.route]) +
        '<div style="margin-top:5px;color:rgba(255,255,255,.6);font-size:11px">截至 ' +
        matrixYear + ' 年技术库累计</div>',
        ev.clientX, ev.clientY);
    }).on('mouseleave', () => K.Tip.hide());

    // 覆盖车型数
    g.append('text').attr('x', w).attr('y', h + 26)
      .attr('text-anchor', 'end').attr('class', 'anno-text')
      .attr('style', 'font-size:10.5px')
      .text('样本：技术库 ' + models.length + ' 款车型');
  }

  /* ══════════════ 结论句 ══════════════ */
  function renderVerdict() {
    const el = document.getElementById('ch3-verdict');
    if (!el) return;
    const first = shareByYear(YEARS[0]);
    const last = shareByYear(YEARS[YEARS.length - 1]);
    const lowGrowth = (last['10万以下'] || 0) - (first['10万以下'] || 0);
    const midGrowth = (last['20-30万'] || 0) - (first['20-30万'] || 0);
    const highGrowth = (last['30-40万'] || 0) - (first['30-40万'] || 0);
    el.innerHTML =
      '新能源市场的扩张同时发生在两端，而不是单向的。<br>' +
      '与 ' + YEARS[0] + ' 年相比，10 万以下档份额变化 <span style="font-family:var(--mono);font-weight:600">' +
      (lowGrowth >= 0 ? '+' : '') + lowGrowth.toFixed(1) + '</span> 个百分点，' +
      '20-30 万档 <span style="font-family:var(--mono);font-weight:600">' +
      (midGrowth >= 0 ? '+' : '') + midGrowth.toFixed(1) + '</span> 个百分点，' +
      '30-40 万档 <span style="font-family:var(--mono);font-weight:600">' +
      (highGrowth >= 0 ? '+' : '') + highGrowth.toFixed(1) + '</span> 个百分点。' +
      '真正的重心不是"向下沉"或"向上走"，而是<b>中间地带的持续加厚与两端的同步扩张</b>。';
  }

  function updateYearLabel() {
    const el = document.getElementById('ch3-yr-label');
    const yl = document.getElementById('ch3-year');
    if (el) el.textContent = matrixYear + ' 年累计在售';
    if (yl) yl.textContent = matrixYear;
  }

  function init() {
    K.renderLegend('lg-ch3', BANDS.map(b => ({ color: BC[b], label: b })));
    const slider = document.getElementById('ch3-slider');
    if (slider) {
      slider.max = String(YEARS.length - 1);
      slider.value = String(YEARS.length - 1);
      slider.addEventListener('input', () => {
        matrixYear = YEARS[+slider.value];
        updateYearLabel();
        drawMatrix();
      });
    }
    updateYearLabel();
    renderVerdict();
  }

  function redraw() {
    drawArea();
    drawBump();
    drawMatrix();
    updateYearLabel();
  }

  window.SHIFT_PAGES = window.SHIFT_PAGES || {};
  window.SHIFT_PAGES.ch3 = { init, redraw };
})();
