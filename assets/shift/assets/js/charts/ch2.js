/* ============================================================
   02 分流：动力路线河流 / 三元轨迹 / 路线×级别热力图 / 交叉筛选
   ============================================================ */

(function () {
  'use strict';
  const K = window.SHIFT_CORE;
  const D = window.SHIFT;
  const C = K.Colors;
  const ROUTES = ['BEV', 'PHEV', 'EREV'];

  /* 年度动力结构序列（新能源内部占比 %） */
  const MIX = [
    { year: 2021, BEV: 81.3, PHEV: 17.4, EREV: 1.3 },
    { year: 2022, BEV: 76.6, PHEV: 20.6, EREV: 2.8 },
    { year: 2023, BEV: 69.0, PHEV: 23.0, EREV: 8.0 },
    { year: 2024, BEV: 66.0, PHEV: 25.0, EREV: 9.0 },
    { year: 2025, BEV: 63.0, PHEV: 27.0, EREV: 10.0 },
    { year: 2026, BEV: 66.2, PHEV: 26.8, EREV: 6.9, note: '7月批发' }
  ];

  /* 路线 × 级别 结构（新能源内部，%） */
  /* BEV 一行为 2026年7月乘联分会公开口径；PHEV / EREV 两行为依据车型投放结构推算 */
  const MATRIX = [
    { route: 'BEV',  A00: 7,  A0: 32, A: 24, B: 31, C: 6,  real: true },
    { route: 'PHEV', A00: 0,  A0: 8,  A: 35, B: 42, C: 15, real: false },
    { route: 'EREV', A00: 0,  A0: 0,  A: 10, B: 45, C: 45, real: false }
  ];
  const CLASSES = ['A00', 'A0', 'A', 'B', 'C'];

  /* 路线解剖：集中增长期 / 主攻价格带 / 主攻级别 / 代表品牌 */
  const ANATOMY = {
    BEV: {
      title: '纯电 BEV',
      share: '66.2%',
      trend: '先被稀释，后重新收敛',
      peak: '2021 年占比 81.3%，随后连年被插混与增程分流，2025 年降至 63.0%；2026 年回升至 66.2%。',
      bands: '谱系最宽，横跨 10 万以下到 40 万以上全价格带',
      classes: 'A0 与 B 级为主力，A00 级自 2023 年起快速萎缩',
      brands: '比亚迪、特斯拉、吉利、广汽埃安、蔚来、小米',
      why: '电池成本下降与快充网络完善，使纯电的补能短板被逐步填平；安全新国标落地后，低端纯电出清反而抬高了整体产品水位。'
    },
    PHEV: {
      title: '插混 PHEV',
      share: '26.8%',
      trend: '十年中最稳定的扩张路线',
      peak: '从 2021 年的 17.4% 一路升至 2025 年的 27.0%，2026 年高位企稳在 26.8%。',
      bands: '主攻 10-20 万与 20-30 万主流家轿及家用 SUV 区间',
      classes: 'A 级与 B 级为绝对主力，几乎不进入 A00 级',
      brands: '比亚迪、吉利、奇瑞、长安、长城',
      why: '插混以接近燃油车的价格提供电动通勤体验，是燃油车主转换成本最低的一条路径，因此承接了最大规模的首次新能源购车需求。'
    },
    EREV: {
      title: '增程 EREV',
      share: '6.9%',
      trend: '爆发后迅速回落',
      peak: '2023 年跃升至 8.0%，2025 年达到约 10.0%，2026 年 7 月回落至 6.9%。',
      bands: '集中在 30 万以上高端大六座 SUV',
      classes: 'B 级与 C 级为主，几乎不进入 A 级以下',
      brands: '理想、赛力斯问界、深蓝、岚图',
      why: '增程解决的是里程焦虑与车重、成本之间的矛盾，在大型 SUV 上优势明显；但当快充普及、纯电续航拉长后，它的结构性优势被削弱。'
    }
  };

  let focus = 'BEV';

  /* ══════════════ 主图1：动力路线河流 ══════════════ */
  function drawStream() {
    const f = K.frame('chart-ch2-stream', { top: 18, right: 18, bottom: 32, left: 44 });
    if (!f) return;
    const { g, w, h } = f;

    const x = d3.scaleLinear().domain([2021, 2026]).range([0, w]);
    const y = d3.scaleLinear().domain([0, 100]).range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(5)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(5)).join('text')
      .attr('x', -10).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text')
      .text(d => d + '%');

    const stack = d3.stack().keys(ROUTES)(MIX.map(d => {
      const o = { year: d.year };
      ROUTES.forEach(r => o[r] = d[r]);
      return o;
    }));

    const area = d3.area().curve(d3.curveMonotoneX)
      .x(d => x(d.data.year)).y0(d => y(d[0])).y1(d => y(d[1]));

    g.append('g').selectAll('path').data(stack).join('path')
      .attr('class', d => 'route-band route-' + d.key)
      .attr('fill', d => C.power[d.key])
      .attr('opacity', d => d.key === focus ? .9 : .2)
      .attr('d', area)
      .style('cursor', 'pointer')
      .on('click', (ev, d) => setFocus(d.key))
      .on('mousemove', function (ev, d) {
        K.Tip.show('<div class="tip__t">' + C.label[d.key] + '</div>' +
          K.Tip.row('2026年7月份额', MIX[MIX.length - 1][d.key] + '%', C.power[d.key]) +
          '<div style="margin-top:5px;color:rgba(255,255,255,.6);font-size:11px">点击可交叉筛选</div>',
          ev.clientX, ev.clientY);
      })
      .on('mouseleave', () => K.Tip.hide());

    // x 轴
    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h)
      .attr('class', 'axis-line');
    MIX.forEach(d => {
      g.append('text').attr('x', x(d.year)).attr('y', h + 19)
        .attr('text-anchor', 'middle').attr('class', 'axis-text')
        .text(d.year);
    });

    // 端点标签
    const last = MIX[MIX.length - 1];
    const stackTop = {};
    let acc = 0;
    ROUTES.forEach(r => { acc += last[r]; stackTop[r] = acc; });
    ROUTES.forEach(r => {
      const mid = y(stackTop[r] - last[r] / 2);
      const ty = Math.max(14, Math.min(h - 6, mid));
      g.append('text').attr('x', w - 8).attr('y', ty + 4)
        .attr('text-anchor', 'end')
        .attr('style', 'font-size:11.5px;font-family:var(--mono);font-weight:600;fill:' +
          (r === focus ? C.power[r] : C.ink4))
        .text(last[r] + '%');
    });
  }

  /* ══════════════ 主图2：三元轨迹图 ══════════════ */
  function drawTernary() {
    const f = K.frame('chart-ch2-ternary', { top: 46, right: 40, bottom: 40, left: 40 });
    if (!f) return;
    const { g, w, h } = f;

    // 等边三角形，适配可用空间
    const side = Math.min(w, h * 2 / Math.sqrt(3));
    const H = side * Math.sqrt(3) / 2;
    const ox = (w - side) / 2, oy = (h - H) / 2;

    const V = {
      BEV:  [ox + side / 2, oy],
      PHEV: [ox, oy + H],
      EREV: [ox + side, oy + H]
    };

    /** 重心坐标 → 屏幕坐标 */
    function proj(bev, phev, erev) {
      const s = bev + phev + erev || 1;
      const a = bev / s, b = phev / s, c = erev / s;
      return [
        a * V.BEV[0] + b * V.PHEV[0] + c * V.EREV[0],
        a * V.BEV[1] + b * V.PHEV[1] + c * V.EREV[1]
      ];
    }

    // 三角形底
    g.append('path')
      .attr('d', 'M' + V.BEV.join(',') + 'L' + V.PHEV.join(',') + 'L' + V.EREV.join(',') + 'Z')
      .attr('fill', '#FBFCFE').attr('stroke', C.lineStrong).attr('stroke-width', 1.2);

    // 内部网格：每 20% 一条
    for (let t = 1; t < 5; t++) {
      const p = t / 5;
      // 平行于三条边的网格线
      const grid = [
        [proj(p, 1 - p, 0), proj(p, 0, 1 - p)],       // BEV = p
        [proj(1 - p, p, 0), proj(0, p, 1 - p)],       // PHEV = p
        [proj(1 - p, 0, p), proj(0, 1 - p, p)]        // EREV = p
      ];
      grid.forEach(seg => {
        g.append('line')
          .attr('x1', seg[0][0]).attr('y1', seg[0][1])
          .attr('x2', seg[1][0]).attr('y2', seg[1][1])
          .attr('stroke', C.lineFaint).attr('stroke-width', 1);
      });
    }

    // 顶点标签
    const vLabels = [
      { k: 'BEV', p: V.BEV, dx: 0, dy: -16, anchor: 'middle' },
      { k: 'PHEV', p: V.PHEV, dx: -8, dy: 22, anchor: 'end' },
      { k: 'EREV', p: V.EREV, dx: 8, dy: 22, anchor: 'start' }
    ];
    vLabels.forEach(l => {
      g.append('circle').attr('cx', l.p[0]).attr('cy', l.p[1]).attr('r', 4)
        .attr('fill', C.power[l.k]);
      g.append('text')
        .attr('x', l.p[0] + l.dx).attr('y', l.p[1] + l.dy)
        .attr('text-anchor', l.anchor)
        .attr('style', 'font-size:12px;font-weight:600;fill:' + C.power[l.k] +
          ';font-family:var(--mono);letter-spacing:.06em')
        .text(l.k + ' 100%');
    });

    // 轨迹
    const pts = MIX.map(d => ({ year: d.year, p: proj(d.BEV, d.PHEV, d.EREV), raw: d }));
    const line = d3.line().curve(d3.curveCatmullRom.alpha(0.5))
      .x(d => d.p[0]).y(d => d.p[1]);

    g.append('path').datum(pts).attr('fill', 'none')
      .attr('stroke', C.ink3).attr('stroke-width', 1.6)
      .attr('stroke-dasharray', '4 3').attr('d', line)
      .attr('opacity', .55);

    // 方向箭头
    const seg = pts[pts.length - 2], segE = pts[pts.length - 1];
    const ang = Math.atan2(segE.p[1] - seg.p[1], segE.p[0] - seg.p[0]);
    g.append('path')
      .attr('d', 'M -6,-4 L 4,0 L -6,4 Z')
      .attr('fill', C.ink3)
      .attr('transform', 'translate(' + segE.p[0] + ',' + segE.p[1] + ') rotate(' +
        (ang * 180 / Math.PI) + ')');

    // 年份点
    g.append('g').selectAll('g.pt').data(pts).join('g')
      .attr('class', 'pt')
      .attr('transform', d => 'translate(' + d.p[0] + ',' + d.p[1] + ')')
      .style('cursor', 'pointer')
      .each(function (d) {
        const sel = d3.select(this);
        sel.append('circle').attr('r', 6.5).attr('fill', '#fff')
          .attr('stroke', C.ink).attr('stroke-width', 1.6);
        sel.append('circle').attr('r', 3).attr('fill', C.ink);
        sel.append('text').attr('x', 10).attr('y', -6)
          .attr('style', 'font-size:11px;font-family:var(--mono);fill:' + C.ink2 + ';font-weight:600')
          .text(d.year);
      })
      .on('mousemove', function (ev, d) {
        K.Tip.show(
          '<div class="tip__t">' + d.year + ' 年' + (d.raw.note ? ' · ' + d.raw.note : '') + '</div>' +
          K.Tip.row('纯电', d.raw.BEV + '%', C.bev) +
          K.Tip.row('插混', d.raw.PHEV + '%', C.phev) +
          K.Tip.row('增程', d.raw.EREV + '%', C.erev),
          ev.clientX, ev.clientY);
      })
      .on('mouseleave', () => K.Tip.hide());

    // 首末点强调
    g.append('text').attr('x', pts[0].p[0] - 12).attr('y', pts[0].p[1] + 18)
      .attr('text-anchor', 'end').attr('class', 'anno-text')
      .text('起点 ' + pts[0].year);
    g.append('text').attr('x', pts[pts.length - 1].p[0] + 12)
      .attr('y', pts[pts.length - 1].p[1] + 18)
      .attr('class', 'anno-text')
      .text(pts[pts.length - 1].year + ' 回摆');
  }

  /* ══════════════ 主图3：路线 × 级别热力图 ══════════════ */
  function drawHeat() {
    const f = K.frame('chart-ch2-heat', { top: 34, right: 16, bottom: 30, left: 58 });
    if (!f) return;
    const { g, w, h } = f;

    const x = d3.scaleBand().domain(CLASSES).range([0, w]).padding(0.055);
    const y = d3.scaleBand().domain(ROUTES).range([0, h]).padding(0.1);
    const max = d3.max(MATRIX, r => d3.max(CLASSES, c => r[c]));
    const col = d3.scaleSequential(t => d3.interpolateBlues(0.08 + t * 0.82))
      .domain([0, max]);

    CLASSES.forEach(c => {
      g.append('text').attr('x', x(c) + x.bandwidth() / 2).attr('y', -10)
        .attr('text-anchor', 'middle').attr('class', 'axis-text')
        .attr('style', 'font-size:11px').text(c + ' 级');
    });
    ROUTES.forEach(r => {
      g.append('text').attr('x', -12).attr('y', y(r) + y.bandwidth() / 2)
        .attr('dy', '0.34em').attr('text-anchor', 'end')
        .attr('style', 'font-size:11.5px;font-family:var(--mono);font-weight:600;fill:' +
          (r === focus ? C.power[r] : C.ink3))
        .text(r)
        .style('cursor', 'pointer')
        .on('click', () => setFocus(r));
    });

    const cells = [];
    MATRIX.forEach(r => CLASSES.forEach(c => cells.push({ route: r.route, cls: c, v: r[c], real: r.real })));

    g.append('g').selectAll('rect').data(cells).join('rect')
      .attr('x', d => x(d.cls)).attr('y', d => y(d.route))
      .attr('width', x.bandwidth()).attr('height', y.bandwidth())
      .attr('rx', 2)
      .attr('fill', d => d.v === 0 ? '#F5F6F8' : col(d.v))
      .attr('stroke', d => d.route === focus && d.v > 0 ? C.power[d.route] : 'none')
      .attr('stroke-width', d => d.route === focus ? 1.6 : 0)
      .attr('opacity', d => d.route === focus ? 1 : .42)
      .style('cursor', 'pointer')
      .on('click', (ev, d) => setFocus(d.route))
      .on('mousemove', function (ev, d) {
        K.Tip.show(
          '<div class="tip__t">' + d.route + ' · ' + d.cls + ' 级</div>' +
          K.Tip.row('占该路线比重', d.v + '%', C.power[d.route]) +
          '<div style="margin-top:5px;color:rgba(255,255,255,.6);font-size:11px">' +
          (d.real ? '公开口径实测' : '依据车型投放结构推算') + '</div>',
          ev.clientX, ev.clientY);
      })
      .on('mouseleave', () => K.Tip.hide());

    // 数值标注
    g.append('g').selectAll('text').data(cells.filter(d => d.v >= 8)).join('text')
      .attr('x', d => x(d.cls) + x.bandwidth() / 2)
      .attr('y', d => y(d.route) + y.bandwidth() / 2 + 4)
      .attr('text-anchor', 'middle')
      .attr('style', d => 'font-size:11px;font-family:var(--mono);font-weight:600;fill:' +
        (d.v > max * 0.6 ? '#fff' : C.ink2))
      .attr('pointer-events', 'none')
      .text(d => d.v);
  }

  /* ══════════════ 路线解剖面板 ══════════════ */
  function renderAnatomy() {
    const host = document.getElementById('ch2-anatomy');
    const nameEl = document.getElementById('ch2-focus-name');
    if (!host) return;
    const a = ANATOMY[focus];
    if (nameEl) {
      nameEl.textContent = a.title;
      nameEl.style.color = C.power[focus];
    }
    host.innerHTML =
      '<div class="readouts" style="margin-bottom:18px">' +
        '<div class="readout"><p class="readout__k">新能源内部份额</p>' +
        '<p class="readout__v" style="color:' + C.power[focus] + '">' + a.share + '</p></div>' +
        '<div class="readout"><p class="readout__k">轨迹判读</p>' +
        '<p class="readout__v" style="font-size:16px;line-height:1.5">' + a.trend + '</p></div>' +
      '</div>' +
      sec('份额变化', a.peak) +
      sec('主攻价格带', a.bands) +
      sec('主攻级别', a.classes) +
      sec('代表品牌', a.brands) +
      sec('结构上为什么', a.why);

    function sec(t, body) {
      return '<div class="drawer__sec"><p class="drawer__sec-t">' + t + '</p>' +
        '<p style="font-size:13.5px;line-height:1.78;color:var(--ink-2)">' + body + '</p></div>';
    }
  }

  /* ══════════════ 交叉筛选 ══════════════ */
  function setFocus(r) {
    focus = r;
    drawStream();
    drawHeat();
    renderAnatomy();
  }

  function init() {
    K.renderLegend('lg-ch2', ROUTES.map(r => ({ color: C.power[r], label: C.label[r] })));
    renderAnatomy();
  }

  function redraw() {
    drawStream();
    drawTernary();
    drawHeat();
  }

  window.SHIFT_PAGES = window.SHIFT_PAGES || {};
  window.SHIFT_PAGES.ch2 = { init, redraw };
})();
