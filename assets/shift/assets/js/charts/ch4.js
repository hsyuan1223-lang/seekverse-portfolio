/* ============================================================
   04 洗牌：品牌排名轨迹 / 阵营渗透 / 品牌解剖
   ============================================================ */

(function () {
  'use strict';
  const K = window.SHIFT_CORE;
  const D = window.SHIFT;
  const C = K.Colors;

  const BRANDS = (window.SHIFT_BRANDS || []).filter(d => d.rank != null && d.sales != null);
  const YEARS = [2021, 2022, 2023, 2024, 2025];

  /* 阵营配色 */
  const CAMP_COLOR = {
    '自主传统': '#2E6BE6',
    '新势力':   '#E8843C',
    '科技跨界': '#7B5EA7',
    '主流合资': '#8C97A3',
    '豪华':     '#3E4C68'
  };

  /* 同阵营内用明度区分 */
  const SHADE = {
    '自主传统': ['#2E6BE6', '#4E86EE', '#6FA0F3', '#1B4FBF', '#8FB6F7'],
    '新势力':   ['#E8843C', '#F0A063', '#F5BC8A', '#D06A22', '#F8D0AC'],
    '科技跨界': ['#7B5EA7', '#9A80C0', '#B5A1D2', '#5F4785', '#C9BCE0'],
    '主流合资': ['#8C97A3', '#A6AEB8', '#BFC5CD'],
    '豪华':     ['#3E4C68', '#5A6B8A', '#7889A6']
  };

  /* 解析动力路线组合 */
  function powerList(s) {
    return (s || '').split('+').map(x => x.trim()).filter(Boolean);
  }

  /* 选入的品牌：至少 3 年有排名 */
  function trackedBrands() {
    const byName = {};
    BRANDS.forEach(d => {
      (byName[d.brand] = byName[d.brand] || []).push(d);
    });
    return Object.keys(byName)
      .filter(n => byName[n].length >= 3)
      .map(n => {
        const recs = byName[n].slice().sort((a, b) => a.year - b.year);
        return {
          brand: n,
          type: recs[0].type,
          power: recs[recs.length - 1].power,
          recs: recs
        };
      })
      .sort((a, b) => {
        const la = a.recs[a.recs.length - 1], lb = b.recs[b.recs.length - 1];
        return (la.rank || 99) - (lb.rank || 99);
      });
  }

  function brandColor(b, idx, group) {
    const shade = SHADE[b.type] || ['#2E6BE6'];
    const sameType = group.filter(x => x.type === b.type);
    const i = sameType.findIndex(x => x.brand === b.brand);
    return shade[i % shade.length];
  }

  let hovered = null;

  /* ══════════════ 主图1：品牌排名轨迹 ══════════════ */
  function drawBump() {
    const host = document.getElementById('chart-ch4-bump');
    if (!host) return;
    const groups = trackedBrands();
    const f = K.frame(host, { top: 26, right: 168, bottom: 36, left: 48 });
    if (!f) return;
    const { g, w, h } = f;

    const maxRank = d3.max(BRANDS, d => d.rank);
    const x = d3.scalePoint().domain(YEARS).range([0, w]).padding(0.05);
    const y = d3.scaleLinear().domain([0.6, maxRank + 0.6]).range([0, h]);

    // 排名刻度
    d3.range(1, maxRank + 1, 2).forEach(rk => {
      g.append('line').attr('x1', 0).attr('x2', w)
        .attr('y1', y(rk)).attr('y2', y(rk))
        .attr('class', 'grid-line');
      g.append('text').attr('x', -12).attr('y', y(rk)).attr('dy', '0.34em')
        .attr('text-anchor', 'end').attr('class', 'axis-text').text(rk);
    });

    const line = d3.line().curve(d3.curveMonotoneX)
      .defined(d => d.rank != null)
      .x(d => x(d.year)).y(d => y(d.rank));

    groups.forEach((b, i) => {
      const col = brandColor(b, i, groups);
      const on = !hovered || hovered === b.brand;
      const gp = g.append('g')
        .attr('class', 'brand-line')
        .attr('data-brand', b.brand)
        .style('opacity', on ? 1 : .12);

      gp.append('path').datum(b.recs)
        .attr('fill', 'none').attr('stroke', col)
        .attr('stroke-width', b.brand === '比亚迪' ? 3.6 : 2.6)
        .attr('stroke-linecap', 'round').attr('d', line);

      gp.selectAll('circle').data(b.recs).join('circle')
        .attr('cx', d => x(d.year)).attr('cy', d => y(d.rank))
        .attr('r', 4.6).attr('fill', '#fff').attr('stroke', col)
        .attr('stroke-width', 2);

      // 末端标签
      const last = b.recs[b.recs.length - 1];
      if (last.rank != null) {
        gp.append('text')
          .attr('x', w + 12).attr('y', y(last.rank)).attr('dy', '0.34em')
          .attr('style', 'font-size:12px;font-weight:600;fill:' + col + ';cursor:pointer')
          .text(b.brand);
        gp.append('text')
          .attr('x', w + 12).attr('y', y(last.rank) + 14)
          .attr('style', 'font-size:10px;font-family:var(--mono);fill:' + C.ink4)
          .text(K.fmt.n1(last.sales) + ' 万辆');
      }

      // 交互层
      gp.append('g').selectAll('rect').data(b.recs).join('rect')
        .attr('x', d => x(d.year) - 16).attr('y', d => y(d.rank) - 13)
        .attr('width', 32).attr('height', 26).attr('fill', 'transparent')
        .style('cursor', 'pointer')
        .on('mouseenter', () => { hovered = b.brand; highlight(); })
        .on('mousemove', (ev, d) => {
          K.Tip.show('<div class="tip__t">' + b.brand + ' · ' + d.year + '</div>' +
            K.Tip.row('排名', '第 ' + d.rank, col) +
            K.Tip.row('销量', K.fmt.n1(d.sales) + ' 万辆') +
            K.Tip.row('份额', d.share != null ? d.share + '%' : '—') +
            K.Tip.row('阵营', b.type) +
            '<div style="margin-top:5px;color:rgba(255,255,255,.6);font-size:11px">点击展开解剖</div>',
            ev.clientX, ev.clientY);
        })
        .on('mouseleave', () => K.Tip.hide())
        .on('click', (ev, d) => openDrawer(b.brand));
    });

    // 清空高亮的热区
    g.append('rect').attr('width', w).attr('height', h)
      .attr('fill', 'transparent').lower()
      .on('mouseenter', () => { hovered = null; highlight(); });

    // x 轴
    YEARS.forEach(yr => {
      g.append('text').attr('x', x(yr)).attr('y', h + 24)
        .attr('text-anchor', 'middle').attr('class', 'axis-text').text(yr);
    });

    // 阵营图例
    const camps = Object.keys(CAMP_COLOR);
    const lg = g.append('g').attr('transform', 'translate(0,' + (h + 30) + ')');
    let lx = 0;
    camps.forEach(cm => {
      const item = lg.append('g').attr('transform', 'translate(' + lx + ',0)');
      item.append('rect').attr('width', 10).attr('height', 10).attr('y', -9)
        .attr('fill', CAMP_COLOR[cm]).attr('rx', 2);
      item.append('text').attr('x', 15)
        .attr('style', 'font-size:11.5px;fill:' + C.ink2).text(cm);
      lx += 20 + cm.length * 12 + 14;
    });
  }

  function highlight() {
    d3.selectAll('.brand-line').each(function () {
      const b = this.getAttribute('data-brand');
      d3.select(this).transition().duration(180)
        .style('opacity', (!hovered || hovered === b) ? 1 : .12);
    });
  }

  /* ══════════════ 主图2：阵营渗透 ══════════════ */
  function drawCamp() {
    const f = K.frame('chart-ch4-camp', { top: 22, right: 16, bottom: 34, left: 44 });
    if (!f) return;
    const { g, w, h } = f;
    const data = D.campPenetration;
    const KEYS = ['自主', '豪华', '主流合资'];
    const COL = { '自主': '#2E6BE6', '豪华': '#3E4C68', '主流合资': '#8C97A3' };

    const x = d3.scalePoint().domain(data.map(d => d.year)).range([0, w]).padding(0.05);
    const y = d3.scaleLinear().domain([0, 80]).range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(5)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(5)).join('text')
      .attr('x', -10).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text').text(d => d + '%');

    const line = d3.line().curve(d3.curveMonotoneX)
      .x(d => x(d.year)).y(d => y(d.v));

    KEYS.forEach(k => {
      const series = data.map(d => ({ year: d.year, v: d[k] }));
      g.append('path').datum(series).attr('fill', 'none')
        .attr('stroke', COL[k]).attr('stroke-width', 2.8)
        .attr('stroke-linecap', 'round').attr('d', line);
      g.append('g').selectAll('circle').data(series).join('circle')
        .attr('cx', d => x(d.year)).attr('cy', d => y(d.v)).attr('r', 4)
        .attr('fill', '#fff').attr('stroke', COL[k]).attr('stroke-width', 2)
        .style('cursor', 'pointer')
        .on('mousemove', function (ev, d) {
          K.Tip.show('<div class="tip__t">' + k + ' · ' + d.year + '</div>' +
            K.Tip.row('新能源渗透率', d.v + '%', COL[k]), ev.clientX, ev.clientY);
        })
        .on('mouseleave', () => K.Tip.hide());
      const last = series[series.length - 1];
      g.append('text').attr('x', x(last.year) - 6).attr('y', y(last.v) - 10)
        .attr('text-anchor', 'end')
        .attr('style', 'font-size:11.5px;font-weight:600;fill:' + COL[k])
        .text(k + ' ' + last.v + '%');
    });

    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h)
      .attr('class', 'axis-line');
    data.forEach(d => {
      g.append('text').attr('x', x(d.year)).attr('y', h + 20)
        .attr('text-anchor', 'middle').attr('class', 'axis-text').text(d.year);
    });

    // 缺口标注
    const lastY = data[data.length - 1].year;
    const top = y(data[data.length - 1]['自主']);
    const bot = y(data[data.length - 1]['主流合资']);
    g.append('line').attr('x1', x(lastY)).attr('x2', x(lastY))
      .attr('y1', top).attr('y2', bot)
      .attr('stroke', C.ink3).attr('stroke-width', 1).attr('stroke-dasharray', '2 3');
    g.append('text').attr('x', x(lastY) - 8).attr('y', (top + bot) / 2)
      .attr('text-anchor', 'end').attr('class', 'anno-text')
      .attr('style', 'font-size:10.5px')
      .text('差距 ' + (data[data.length - 1]['自主'] - data[data.length - 1]['主流合资']).toFixed(1) + ' pt');
  }

  /* ══════════════ 品牌解剖 ══════════════ */
  function brandRecords(name) {
    return BRANDS.filter(d => d.brand === name).sort((a, b) => a.year - b.year);
  }

  function renderAnatomyInline(name) {
    const host = document.getElementById('ch4-anatomy');
    const label = document.getElementById('ch4-sel-label');
    if (!host) return;
    if (!name) {
      if (label) label.textContent = '未选择';
      host.innerHTML = '<p style="font-size:13.5px;line-height:1.8;color:var(--ink-3)">' +
        '在上方排名轨迹中点击任意品牌，这里会展开它的份额轨迹、动力路线结构与排名变化。' +
        '也可以点击品牌名打开右侧抽屉查看更完整的信息。</p>';
      return;
    }
    const recs = brandRecords(name);
    if (!recs.length) return;
    const last = recs[recs.length - 1];
    const first = recs[0];
    const meta = trackedBrands().find(b => b.brand === name);
    if (label) label.textContent = name;

    // 迷你份额轨迹
    const W = 300, H = 56;
    const xs = d3.scalePoint().domain(recs.map(d => d.year)).range([4, W - 4]);
    const ys = d3.scaleLinear().domain([0, d3.max(recs, d => d.share || 0) * 1.15 || 1])
      .range([H - 6, 6]);
    const path = d3.line().defined(d => d.share != null)
      .x(d => xs(d.year)).y(d => ys(d.share))(recs);

    const col = meta ? brandColor(meta, 0, trackedBrands()) : C.accent;

    host.innerHTML =
      '<div class="drawer__sec">' +
        '<p class="drawer__sec-t">市场份额轨迹</p>' +
        '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:' + H + 'px">' +
          '<path d="' + path + '" fill="none" stroke="' + col + '" stroke-width="2.2"/>' +
          recs.map(d => '<circle cx="' + xs(d.year) + '" cy="' + ys(d.share || 0) +
            '" r="3.4" fill="#fff" stroke="' + col + '" stroke-width="1.8"/>').join('') +
          recs.map(d => '<text x="' + xs(d.year) + '" y="' + (H - 1) +
            '" text-anchor="middle" style="font-size:9px;font-family:var(--mono);fill:#9AA3AD">' +
            d.year + '</text>').join('') +
        '</svg>' +
      '</div>' +
      '<div class="readouts" style="margin-bottom:16px">' +
        ro('最新销量', K.fmt.n1(last.sales) + '<small>万辆</small>') +
        ro('最新份额', last.share != null ? last.share + '%' : '—') +
        ro('最新排名', last.rank != null ? ('第 ' + last.rank) : '—') +
        ro('排名变化', (first.rank != null && last.rank != null) ?
          ((first.rank - last.rank > 0 ? '↑' : (first.rank - last.rank < 0 ? '↓' : '')) +
            Math.abs(first.rank - last.rank)) : '—') +
      '</div>' +
      sec('动力路线', powerList(last.power).map(p => C.label[p] || p).join(' / ') || '—') +
      sec('品牌阵营', last.type || '—') +
      sec('覆盖年份', recs.map(d => d.year).join(' / '));

    function ro(k, v) {
      return '<div class="readout"><p class="readout__k">' + k + '</p>' +
        '<p class="readout__v" style="font-size:19px">' + v + '</p></div>';
    }
    function sec(t, body) {
      return '<div class="drawer__sec"><p class="drawer__sec-t">' + t + '</p>' +
        '<p style="font-size:13.5px;line-height:1.78;color:var(--ink-2)">' + body + '</p></div>';
    }
  }

  /* ══════════════ 抽屉 ══════════════ */
  function openDrawer(name) {
    const recs = brandRecords(name);
    if (!recs.length) return;
    const last = recs[recs.length - 1];
    const meta = trackedBrands().find(b => b.brand === name);
    const drawer = document.getElementById('drawer');
    const bd = document.getElementById('backdrop');
    document.getElementById('drawer-name').textContent = name;
    document.getElementById('drawer-type').textContent =
      (last.type || '') + (last.power ? ' · ' + powerList(last.power).join(' / ') : '');

    const W = 380, H = 150;
    const xs = d3.scalePoint().domain(recs.map(d => d.year)).range([20, W - 12]);
    const ys = d3.scaleLinear().domain([0, d3.max(recs, d => d.sales) * 1.12]).range([H - 24, 12]);
    const col = meta ? brandColor(meta, 0, trackedBrands()) : C.accent;
    const linePath = d3.line().x(d => xs(d.year)).y(d => ys(d.sales))(recs);
    const areaPath = d3.area().x(d => xs(d.year)).y0(H - 24).y1(d => ys(d.sales))(recs);

    document.getElementById('drawer-body').innerHTML =
      '<div class="drawer__sec">' +
        '<p class="drawer__sec-t">销量轨迹（万辆）</p>' +
        '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto">' +
          '<defs><linearGradient id="dg-' + name + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + col + '" stop-opacity=".22"/>' +
          '<stop offset="100%" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs>' +
          '<path d="' + areaPath + '" fill="url(#dg-' + name + ')"/>' +
          '<path d="' + linePath + '" fill="none" stroke="' + col + '" stroke-width="2.4"/>' +
          recs.map(d => '<circle cx="' + xs(d.year) + '" cy="' + ys(d.sales) +
            '" r="4" fill="#fff" stroke="' + col + '" stroke-width="2"/>').join('') +
          recs.map(d => '<text x="' + xs(d.year) + '" y="' + ys(d.sales) + '" dy="-10" text-anchor="middle" ' +
            'style="font-size:10px;font-family:var(--mono);fill:#454C57">' +
            (Math.round(d.sales * 10) / 10) + '</text>').join('') +
          recs.map(d => '<text x="' + xs(d.year) + '" y="' + (H - 6) + '" text-anchor="middle" ' +
            'style="font-size:10px;font-family:var(--mono);fill:#9AA3AD">' + d.year + '</text>').join('') +
        '</svg>' +
      '</div>' +
      '<div class="drawer__sec">' +
        '<p class="drawer__sec-t">历年明细</p>' +
        '<table class="tbl"><thead><tr><th>年份</th><th class="n">销量</th>' +
        '<th class="n">份额</th><th class="n">排名</th></tr></thead><tbody>' +
        recs.map(d => '<tr><td>' + d.year + '</td><td class="n">' + K.fmt.n1(d.sales) +
          '</td><td class="n">' + (d.share != null ? d.share + '%' : '—') +
          '</td><td class="n">' + (d.rank != null ? d.rank : '—') + '</td></tr>').join('') +
        '</tbody></table>' +
      '</div>' +
      '<div class="drawer__sec">' +
        '<p class="drawer__sec-t">路线与阵营</p>' +
        '<p style="font-size:13.5px;line-height:1.8;color:var(--ink-2)">' +
        '动力路线：' + (powerList(last.power).map(p => C.label[p] || p).join(' / ') || '—') + '<br>' +
        '品牌阵营：' + (last.type || '—') +
        '</p>' +
      '</div>' +
      '<div class="drawer__sec">' +
        '<p class="drawer__sec-t">口径提示</p>' +
        '<p style="font-size:12.5px;line-height:1.78;color:var(--ink-3)">' +
        '以上为新能源乘用车<b>批发</b>口径，含出口。与国内零售口径数值不同，不可直接比较。' +
        '主流合资与豪华品牌在公开批发细分中覆盖有限，部分年份留空未补。' +
        '</p>' +
      '</div>';

    drawer.classList.add('is-open');
    bd.classList.add('is-on');
    renderAnatomyInline(name);
  }

  function closeDrawer() {
    document.getElementById('drawer').classList.remove('is-open');
    document.getElementById('backdrop').classList.remove('is-on');
  }

  function init() {
    document.getElementById('drawer-close').addEventListener('click', closeDrawer);
    document.getElementById('backdrop').addEventListener('click', closeDrawer);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
    renderAnatomyInline(null);
  }

  function redraw() {
    drawBump();
    drawCamp();
  }

  window.SHIFT_PAGES = window.SHIFT_PAGES || {};
  window.SHIFT_PAGES.ch4 = { init, redraw, openDrawer };
})();
