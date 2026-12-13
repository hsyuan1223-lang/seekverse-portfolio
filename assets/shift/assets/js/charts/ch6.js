/* ============================================================
   06 跟进：增长指数 / 桩车增量比 / 直流交流结构 / 省级集中度
   ============================================================ */

(function () {
  'use strict';
  const K = window.SHIFT_CORE;
  const D = window.SHIFT;
  const C = K.Colors;

  const YR = D.chargingYearly;
  const BASE_YEAR = 2021;

  /** 折算成增长指数：基准年 = 100 */
  function index(arr, key) {
    const base = arr.find(d => d.year === BASE_YEAR);
    if (!base) return arr;
    return arr.map(d => ({ year: d.year, v: (d[key] / base[key]) * 100 }));
  }

  /* ══════════════ 主图1：车与桩的赛跑 ══════════════ */
  function drawIndex() {
    const f = K.frame('chart-ch6-index', { top: 24, right: 22, bottom: 36, left: 52 });
    if (!f) return;
    const { g, w, h } = f;

    const series = [
      { key: 'NEV', label: '新能源销量', color: C.bev, data: index(D.marketYearly.filter(d => d.year >= BASE_YEAR), 'nev') },
      { key: 'TOTAL', label: '充电设施总量', color: '#E8843C', data: index(YR, 'total') },
      { key: 'PUB', label: '公共充电桩', color: '#7B5EA7', data: index(YR, 'pub') }
    ];

    const years = series[0].data.map(d => d.year);
    const x = d3.scalePoint().domain(years).range([0, w]).padding(0.06);
    const y = d3.scaleLinear()
      .domain([90, d3.max(series, s => d3.max(s.data, d => d.v)) * 1.05])
      .range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(6)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(6)).join('text')
      .attr('x', -12).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text')
      .text(d => Math.round(d));

    // 基准线
    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', y(100)).attr('y2', y(100))
      .attr('stroke', C.ink3).attr('stroke-width', 1).attr('stroke-dasharray', '3 3');
    g.append('text').attr('x', 4).attr('y', y(100) - 7)
      .attr('class', 'anno-text').attr('style', 'font-size:10.5px')
      .text('基准 ' + BASE_YEAR + ' = 100');

    const line = d3.line().curve(d3.curveMonotoneX)
      .x(d => x(d.year)).y(d => y(d.v));

    series.forEach(s => {
      g.append('path').datum(s.data).attr('fill', 'none')
        .attr('stroke', s.color).attr('stroke-width', 2.8)
        .attr('stroke-linecap', 'round').attr('d', line);
      g.append('g').selectAll('circle').data(s.data).join('circle')
        .attr('cx', d => x(d.year)).attr('cy', d => y(d.v))
        .attr('r', 4).attr('fill', '#fff').attr('stroke', s.color)
        .attr('stroke-width', 2).style('cursor', 'pointer')
        .on('mousemove', function (ev, d) {
          K.Tip.show('<div class="tip__t">' + s.label + ' · ' + d.year + '</div>' +
            K.Tip.row('增长指数', d.v.toFixed(1), s.color) +
            K.Tip.row('相对基准', (d.v - 100 >= 0 ? '+' : '') + (d.v - 100).toFixed(1) + '%'),
            ev.clientX, ev.clientY);
        }).on('mouseleave', () => K.Tip.hide());

      const last = s.data[s.data.length - 1];
      g.append('text').attr('x', x(last.year) - 8).attr('y', y(last.v) - 11)
        .attr('text-anchor', 'end')
        .attr('style', 'font-size:11.5px;font-weight:600;fill:' + s.color)
        .text(s.label + ' ' + last.v.toFixed(0));
    });

    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h)
      .attr('class', 'axis-line');
    years.forEach(yr => {
      g.append('text').attr('x', x(yr)).attr('y', h + 21)
        .attr('text-anchor', 'middle').attr('class', 'axis-text').text(yr);
    });
  }

  /* ══════════════ 主图2：桩车增量比 ══════════════ */
  function drawRatio() {
    const f = K.frame('chart-ch6-ratio', { top: 22, right: 18, bottom: 34, left: 44 });
    if (!f) return;
    const { g, w, h } = f;
    const data = D.charging.filter(d => d.ratio != null);

    const x = d3.scalePoint().domain(data.map(d => d.month)).range([0, w]).padding(0.3);
    const y = d3.scaleLinear().domain([0, 3.4]).range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(5)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(5)).join('text')
      .attr('x', -12).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text')
      .text(d => '1:' + d.toFixed(1));

    // 面积带
    const area = d3.area().curve(d3.curveMonotoneX)
      .x(d => x(d.month)).y0(h).y1(d => y(d.ratio));
    g.append('path').datum(data).attr('fill', C.bev).attr('opacity', .1).attr('d', area);
    g.append('path').datum(data).attr('fill', 'none')
      .attr('stroke', C.bev).attr('stroke-width', 2.4).attr('d',
        d3.line().curve(d3.curveMonotoneX).x(d => x(d.month)).y(d => y(d.ratio)));

    g.append('g').selectAll('circle').data(data).join('circle')
      .attr('cx', d => x(d.month)).attr('cy', d => y(d.ratio))
      .attr('r', 3.8).attr('fill', '#fff').attr('stroke', C.bev)
      .attr('stroke-width', 2).style('cursor', 'pointer')
      .on('mousemove', function (ev, d) {
        K.Tip.show('<div class="tip__t">' + d.month + '</div>' +
          K.Tip.row('桩车增量比', '1 : ' + d.ratio.toFixed(1), C.bev) +
          '<div style="margin-top:5px;color:rgba(255,255,255,.6);font-size:11px">' +
          '数值越低，补能建设越宽裕</div>', ev.clientX, ev.clientY);
      }).on('mouseleave', () => K.Tip.hide());

    // 均值线
    const mean = d3.mean(data, d => d.ratio);
    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', y(mean)).attr('y2', y(mean))
      .attr('stroke', C.ink3).attr('stroke-width', 1).attr('stroke-dasharray', '2 3');
    g.append('text').attr('x', w).attr('y', y(mean) - 6).attr('text-anchor', 'end')
      .attr('class', 'anno-text').text('均值 1:' + mean.toFixed(2));

    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h)
      .attr('class', 'axis-line');
    data.forEach(d => {
      if (d.month.indexOf('-01') > 0 || d.month.indexOf('-06') > 0 || d.month.indexOf('-12') > 0) {
        g.append('text').attr('x', x(d.month)).attr('y', h + 21)
          .attr('text-anchor', 'middle').attr('class', 'axis-text')
          .text(d.month.slice(2));
      }
    });
  }

  /* ══════════════ 主图3：直流 / 交流结构 ══════════════ */
  function drawDcac() {
    const f = K.frame('chart-ch6-dcac', { top: 22, right: 18, bottom: 34, left: 50 });
    if (!f) return;
    const { g, w, h } = f;
    const data = D.charging.filter(d => d.dc != null && d.ac != null)
      .map(d => ({ month: d.month, dc: d.dc, ac: d.ac, dcShare: d.dc / (d.dc + d.ac) * 100 }));

    const x = d3.scaleBand().domain(data.map(d => d.month)).range([0, w]).padding(0.34);
    const y = d3.scaleLinear().domain([0, 100]).range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(5)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(5)).join('text')
      .attr('x', -12).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text').text(d => d + '%');

    data.forEach(d => {
      const bx = x(d.month), bw = x.bandwidth();
      // 直流在下
      g.append('rect').attr('x', bx).attr('y', y(d.dcShare))
        .attr('width', bw).attr('height', h - y(d.dcShare))
        .attr('fill', C.bev).attr('opacity', .88).attr('rx', 1);
      // 交流在上
      g.append('rect').attr('x', bx).attr('y', 0)
        .attr('width', bw).attr('height', y(d.dcShare))
        .attr('fill', C.phev).attr('opacity', .5).attr('rx', 1);

      g.append('text').attr('x', bx + bw / 2).attr('y', y(d.dcShare) + 16)
        .attr('text-anchor', 'middle')
        .attr('style', 'font-size:10.5px;font-family:var(--mono);font-weight:600;fill:#fff')
        .text(d.dcShare.toFixed(0) + '%');
    });

    // 图例
    const lg = g.append('g').attr('transform', 'translate(0,-4)');
    lg.append('rect').attr('x', 0).attr('y', -8).attr('width', 9).attr('height', 9)
      .attr('fill', C.phev).attr('opacity', .5).attr('rx', 1);
    lg.append('text').attr('x', 14).attr('style', 'font-size:11px;fill:' + C.ink2).text('交流 AC');
    lg.append('rect').attr('x', 74).attr('y', -8).attr('width', 9).attr('height', 9)
      .attr('fill', C.bev).attr('opacity', .88).attr('rx', 1);
    lg.append('text').attr('x', 88).attr('style', 'font-size:11px;fill:' + C.ink2).text('直流 DC');

    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h)
      .attr('class', 'axis-line');
    data.forEach(d => {
      g.append('text').attr('x', x(d.month) + x.bandwidth() / 2).attr('y', h + 20)
        .attr('text-anchor', 'middle').attr('class', 'axis-text')
        .attr('style', 'font-size:10px').text(d.month.slice(2));
    });
  }

  /* ══════════════ 主图4：省级 Lollipop ══════════════ */
  function drawProvince() {
    const f = K.frame('chart-ch6-prov', { top: 26, right: 92, bottom: 36, left: 76 });
    if (!f) return;
    const { g, w, h } = f;

    const data = D.chargingProvince;
    const total = d3.sum(data, d => d.pub);
    const natPub = 500.9;   // 2026年6月全国公共桩，用于计算占全国比重

    const y = d3.scaleBand().domain(data.map(d => d.province)).range([0, h]).padding(0.42);
    const x = d3.scaleLinear().domain([0, d3.max(data, d => d.pub) * 1.1]).range([0, w]);

    g.append('g').selectAll('line.vg').data(x.ticks(6)).join('line')
      .attr('class', 'grid-line').attr('y1', 0).attr('y2', h)
      .attr('x1', d => x(d)).attr('x2', d => x(d));
    g.append('g').selectAll('text.xa').data(x.ticks(6)).join('text')
      .attr('class', 'axis-text').attr('x', d => x(d)).attr('y', h + 21)
      .attr('text-anchor', 'middle').text(d => d);

    data.forEach(d => {
      const cy = y(d.province) + y.bandwidth() / 2;
      g.append('text').attr('x', -14).attr('y', cy).attr('dy', '0.34em')
        .attr('text-anchor', 'end')
        .attr('style', 'font-size:13px;fill:' + C.ink + ';font-weight:500')
        .text(d.province);

      // 杆：交流 + 直流分段
      const acW = x(d.ac), dcW = x(d.pub) - x(d.ac);
      g.append('rect').attr('x', 0).attr('y', cy - 5).attr('width', acW).attr('height', 10)
        .attr('fill', C.phev).attr('opacity', .42).attr('rx', 1);
      g.append('rect').attr('x', acW).attr('y', cy - 5).attr('width', Math.max(0, dcW))
        .attr('height', 10).attr('fill', C.bev).attr('opacity', .85).attr('rx', 1);

      // 端头
      g.append('circle').attr('cx', x(d.pub)).attr('cy', cy).attr('r', 5)
        .attr('fill', '#fff').attr('stroke', C.bev).attr('stroke-width', 2);

      // 数值与占比
      const share = (d.pub / natPub) * 100;
      g.append('text').attr('x', x(d.pub) + 12).attr('y', cy).attr('dy', '0.34em')
        .attr('style', 'font-size:12px;font-family:var(--mono);font-weight:600;fill:' + C.ink)
        .text(d.pub.toFixed(1) + '万');
      g.append('text').attr('x', x(d.pub) + 12 + 58).attr('y', cy).attr('dy', '0.34em')
        .attr('style', 'font-size:11px;font-family:var(--mono);fill:' + C.ink3)
        .text(share.toFixed(1) + '%');

      // 悬停
      g.append('rect').attr('x', 0).attr('y', y(d.province)).attr('width', w).attr('height', y.bandwidth())
        .attr('fill', 'transparent').style('cursor', 'pointer')
        .on('mousemove', function (ev) {
          K.Tip.show('<div class="tip__t">' + d.province + '</div>' +
            K.Tip.row('公共桩总量', d.pub.toFixed(1) + ' 万个') +
            K.Tip.row('直流 DC', d.dc.toFixed(1) + ' 万个', C.bev) +
            K.Tip.row('交流 AC', d.ac.toFixed(1) + ' 万个', C.phev) +
            K.Tip.row('直流占比', (d.dc / d.pub * 100).toFixed(1) + '%') +
            K.Tip.row('占全国比重', share.toFixed(1) + '%'), ev.clientX, ev.clientY);
        }).on('mouseleave', () => K.Tip.hide());
    });

    // 轴标题
    g.append('text').attr('x', w).attr('y', h + 21 + 0).attr('text-anchor', 'end')
      .attr('class', 'axis-title').attr('style', 'font-size:11px')
      .text('公共充电设施保有量（万个）');

    // 图例
    const lg = g.append('g').attr('transform', 'translate(0,-6)');
    lg.append('rect').attr('x', 0).attr('y', -8).attr('width', 9).attr('height', 9)
      .attr('fill', C.bev).attr('opacity', .85).attr('rx', 1);
    lg.append('text').attr('x', 14).attr('style', 'font-size:11px;fill:' + C.ink2).text('直流快充');
    lg.append('rect').attr('x', 76).attr('y', -8).attr('width', 9).attr('height', 9)
      .attr('fill', C.phev).attr('opacity', .42).attr('rx', 1);
    lg.append('text').attr('x', 90).attr('style', 'font-size:11px;fill:' + C.ink2).text('交流');

    // 合计提示
    const top10 = d3.sum(data, d => d.pub);
    g.append('text').attr('x', 0).attr('y', -18)
      .attr('style', 'font-size:11.5px;fill:' + C.ink3)
      .text('TOP10 合计 ' + top10.toFixed(1) + ' 万个，占全国 ' +
        (top10 / natPub * 100).toFixed(1) + '%');
  }

  /* ══════════════ 主图5：超充功率跃迁 ══════════════ */
  function drawPower() {
    const f = K.frame('chart-ch6-power', { top: 34, right: 20, bottom: 38, left: 56 });
    if (!f) return;
    const { g, w, h } = f;
    const cp = D.chargePower;
    const data = cp.envelope;

    const x = d3.scaleLinear().domain([2019, 2025]).range([0, w]);
    const y = d3.scaleLinear().domain([0, 1600]).range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(5)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(5)).join('text')
      .attr('x', -12).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text')
      .text(d => (d >= 1000 ? (d / 1000) + 'MW' : d + 'kW'));
    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h)
      .attr('class', 'axis-line');
    data.forEach(d => {
      g.append('text').attr('x', x(d.year)).attr('y', h + 19)
        .attr('text-anchor', 'middle').attr('class', 'axis-text').text(d.year);
    });
    g.append('text').attr('x', w).attr('y', -10).attr('text-anchor', 'end')
      .attr('class', 'axis-title').text('主流超充桩峰值功率 →');

    const line = d3.line().curve(d3.curveStepAfter).x(d => x(d.year)).y(d => y(d.kw));
    const area = d3.area().curve(d3.curveStepAfter).x(d => x(d.year)).y0(h).y1(d => y(d.kw));

    const defs = d3.select('#chart-ch6-power').append('defs');
    const grad = defs.append('linearGradient').attr('id', 'pow-grad')
      .attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
    grad.append('stop').attr('offset', '0%').attr('stop-color', C.phev).attr('stop-opacity', .24);
    grad.append('stop').attr('offset', '100%').attr('stop-color', C.phev).attr('stop-opacity', .02);
    g.append('path').datum(data).attr('d', area).attr('fill', 'url(#pow-grad)');
    g.append('path').datum(data).attr('fill', 'none')
      .attr('stroke', C.phev).attr('stroke-width', 2.8).attr('stroke-linecap', 'round').attr('d', line);

    g.append('g').selectAll('circle').data(data).join('circle')
      .attr('cx', d => x(d.year)).attr('cy', d => y(d.kw)).attr('r', 4)
      .attr('fill', '#fff').attr('stroke', C.phev).attr('stroke-width', 2.2)
      .style('cursor', 'pointer')
      .on('mousemove', function (ev, d) {
        K.Tip.show('<div class="tip__t">' + d.year + '</div>' +
          K.Tip.row('主流超充峰值', d.kw >= 1000 ? (d.kw / 1000) + ' MW' : d.kw + ' kW', C.phev) +
          '<div style="margin-top:4px;color:rgba(255,255,255,.6);font-size:11px">从 120kW 到 1.5MW，约六年 12×</div>',
          ev.clientX, ev.clientY);
      }).on('mouseleave', () => K.Tip.hide());

    // 兆瓦级里程碑标注
    cp.milestones.forEach(m => {
      const d = data.find(x => x.year === m.year);
      if (!d) return;
      const px = x(d.year), py = y(d.kw);
      g.append('line').attr('x1', px).attr('x2', px)
        .attr('y1', py).attr('y2', py - 22)
        .attr('class', 'anno-line');
      g.append('text').attr('x', px).attr('y', py - 28)
        .attr('text-anchor', 'end')
        .attr('style', 'font-size:10px;fill:' + C.phev + ';font-weight:600')
        .text((d.kw / 1000) + 'MW ' + m.label);
    });

    // 顶部上下文徽标
    const badge = g.append('g').attr('transform', 'translate(2,2)');
    badge.append('text')
      .attr('style', 'font-size:11px;font-family:var(--mono);font-weight:600;fill:' + C.ink)
      .text('平均公共桩功率 ' + cp.avgPublicKw.toFixed(1) + 'kW (2025)');
    badge.append('text').attr('y', 15)
      .attr('style', 'font-size:11px;font-family:var(--mono);font-weight:600;fill:' + C.ink3)
      .text('超快充站点 >' + cp.mwStations + ' 万座 (2026.03)');
  }

  function init() {
    K.renderLegend('lg-ch6', [
      { color: C.bev, label: '新能源销量' },
      { color: '#E8843C', label: '充电设施总量（含私人）' },
      { color: '#7B5EA7', label: '公共充电桩' }
    ]);
  }

  function redraw() {
    drawIndex();
    drawRatio();
    drawDcac();
    drawProvince();
    drawPower();
  }

  window.SHIFT_PAGES = window.SHIFT_PAGES || {};
  window.SHIFT_PAGES.ch6 = { init, redraw };
})();
