/* ============================================================
   05 跃迁：续航×电耗 / 帕累托前沿 / 平行坐标 / 技术生态 Hexbin
   ============================================================ */

(function () {
  'use strict';
  const K = window.SHIFT_CORE;
  const D = window.SHIFT;
  const C = K.Colors;
  const EC_FACTOR = D.meta.ecFactor;

  /* ---------- 数据准备 ---------- */
  const ALL = (window.SHIFT_MODELS || []).map(m => {
    let ec = m.energy_consumption;
    let ecReal = ec != null;
    if (!ecReal && m.battery_energy && m.range) {
      // 依据 43 款真实样本校准的系数推算：电耗 ≈ 容量/续航×100 × 1.09
      ec = (m.battery_energy / m.range) * 100 * EC_FACTOR;
      ec = Math.round(ec * 10) / 10;
    }
    return Object.assign({}, m, { ec: ec, ecReal: ecReal });
  }).filter(m => m.range && m.ec && m.range > 0 && m.ec > 0 && m.ec < 40);

  const YEARS = Array.from(new Set(ALL.map(m => m.year))).sort();
  const STANDARDS = ['CLTC', 'NEDC'];

  let ui = {
    std: 'CLTC',
    years: [2024, 2025],
    pcBrand: null
  };

  function pool() {
    return ALL.filter(m => m.test_standard === ui.std);
  }
  function byYears() {
    return pool().filter(m => ui.years.indexOf(m.year) >= 0);
  }

  /* ---------- Hexbin 实现（不依赖 d3-hexbin） ---------- */
  function makeHexbin(R) {
    const bins = new Map();
    function add(x, y, d) {
      // 轴向坐标
      const q = (Math.sqrt(3) / 3 * x - y / 3) / R;
      const r = (2 / 3 * y) / R;
      // cube rounding
      let s = -q - r;
      let rq = Math.round(q), rr = Math.round(r), rs = Math.round(s);
      const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
      if (dq > dr && dq > ds) rq = -rr - rs;
      else if (dr > ds) rr = -rq - rs;
      const key = rq + ',' + rr;
      let b = bins.get(key);
      if (!b) {
        b = {
          key: key, q: rq, r: rr,
          x: R * Math.sqrt(3) * (rq + rr / 2),
          y: R * 1.5 * rr,
          items: []
        };
        bins.set(key, b);
      }
      b.items.push(d);
      return b;
    }
    function path(cx, cy, rr) {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 180) * (60 * i - 30);
        pts.push((cx + rr * Math.cos(a)).toFixed(2) + ',' + (cy + rr * Math.sin(a)).toFixed(2));
      }
      return 'M' + pts.join('L') + 'Z';
    }
    return { bins: () => Array.from(bins.values()), add, path };
  }

  /* ══════════════ 主图1：续航 × 电耗散点 + 帕累托前沿 ══════════════ */
  function drawScatter() {
    const f = K.frame('chart-ch5-scatter', { top: 22, right: 24, bottom: 44, left: 58 });
    if (!f) return;
    const { g, w, h } = f;

    const data = byYears();
    const allStd = pool();

    const x = d3.scaleLinear()
      .domain([0, d3.max(allStd, d => d.range) * 1.06]).nice().range([0, w]);
    const y = d3.scaleLinear()
      .domain([
        Math.max(6, d3.min(allStd, d => d.ec) - 1.5),
        d3.max(allStd, d => d.ec) + 1.5
      ]).range([h, 0]);

    // 网格
    g.append('g').selectAll('line').data(y.ticks(6)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('line.vg').data(x.ticks(7)).join('line')
      .attr('class', 'grid-line').attr('y1', 0).attr('y2', h)
      .attr('x1', d => x(d)).attr('x2', d => x(d));
    g.append('g').selectAll('text').data(y.ticks(6)).join('text')
      .attr('x', -12).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text')
      .text(d => d.toFixed(1));
    g.append('g').selectAll('text.xa').data(x.ticks(7)).join('text')
      .attr('class', 'axis-text').attr('x', d => x(d)).attr('y', h + 20)
      .attr('text-anchor', 'middle').text(d => d);

    // 轴标题
    g.append('text').attr('x', w).attr('y', h + 40).attr('text-anchor', 'end')
      .attr('class', 'axis-title').text('续航里程 (km) →');
    g.append('text').attr('transform', 'rotate(-90)').attr('x', 0).attr('y', -42)
      .attr('class', 'axis-title').text('百公里电耗 (kWh/100km) →');

    if (!data.length) {
      g.append('text').attr('x', w / 2).attr('y', h / 2).attr('text-anchor', 'middle')
        .attr('style', 'font-size:13px;fill:' + C.ink4)
        .text('该口径下暂无数据，请切换年份或测试标准');
      return;
    }

    // 点
    const pts = g.append('g').selectAll('g.pt').data(data).join('g')
      .attr('class', 'pt')
      .attr('transform', d => 'translate(' + x(d.range) + ',' + y(d.ec) + ')')
      .style('cursor', 'pointer');

    pts.filter(d => !d.ecReal).append('circle')
      .attr('r', 4.6).attr('fill', C.bev).attr('fill-opacity', .12)
      .attr('stroke', C.bev).attr('stroke-width', 1.3).attr('stroke-opacity', .55);
    pts.filter(d => d.ecReal).append('circle')
      .attr('r', 5).attr('fill', C.bev).attr('fill-opacity', .82)
      .attr('stroke', '#fff').attr('stroke-width', 1.1);

    pts.on('mousemove', function (ev, d) {
      K.Tip.show(
        '<div class="tip__t">' + d.brand + ' ' + d.model + ' · ' + d.year + '</div>' +
        K.Tip.row('续航', d.range + ' km ' + d.test_standard, C.bev) +
        K.Tip.row('电耗', d.ec.toFixed(1) + ' kWh/100km' + (d.ecReal ? '' : '（推算）')) +
        K.Tip.row('电池容量', d.battery_energy ? d.battery_energy + ' kWh' : '—') +
        K.Tip.row('整备质量', d.curb_weight ? d.curb_weight + ' kg' : '—') +
        K.Tip.row('电机功率', d.motor_power ? d.motor_power + ' kW' : '—') +
        K.Tip.row('电池类型', d.battery_type || '—') +
        '<div style="margin-top:5px;color:rgba(255,255,255,.6);font-size:11px">' +
        d.vehicle_class + ' 级 · ' + d.body_type + ' · ' + d.power_type + '</div>',
        ev.clientX, ev.clientY);
    }).on('mouseleave', () => K.Tip.hide());

    // 前沿线：每个选中年份一条
    const yearList = ui.years.slice().sort();
    const shade = d3.scaleLinear()
      .domain([yearList[0] || 2020, yearList[yearList.length - 1] || 2025])
      .range(['#9DBBEF', '#12409B']);

    yearList.forEach(yr => {
      const sub = pool().filter(m => m.year === yr);
      if (sub.length < 3) return;
      const front = K.paretoFrontier(sub.map(m => ({ x: m.range, y: m.ec, raw: m })));
      const col = yearList.length > 1 ? shade(yr) : '#12409B';

      const fl = d3.line().curve(d3.curveStepAfter)
        .x(d => x(d.x)).y(d => y(d.y));
      g.append('path').datum(front).attr('fill', 'none')
        .attr('stroke', col).attr('stroke-width', 2.6)
        .attr('stroke-linejoin', 'round').attr('d', fl)
        .attr('opacity', .95);

      // 前沿上的点强调
      g.append('g').selectAll('circle').data(front).join('circle')
        .attr('cx', d => x(d.x)).attr('cy', d => y(d.y))
        .attr('r', 3.6).attr('fill', col).attr('stroke', '#fff').attr('stroke-width', 1.4)
        .style('cursor', 'pointer')
        .on('mousemove', function (ev, d) {
          K.Tip.show('<div class="tip__t">技术前沿 · ' + yr + '</div>' +
            '<div class="tip__r"><span>' + d.raw.brand + ' ' + d.raw.model + '</span></div>' +
            K.Tip.row('续航', d.x + ' km', col) +
            K.Tip.row('电耗', d.y.toFixed(1) + ' kWh/100km') +
            '<div style="margin-top:5px;color:rgba(255,255,255,.6);font-size:11px">' +
            '在续航与电耗两个维度上无法被同年其他车型同时超越</div>',
            ev.clientX, ev.clientY);
        })
        .on('mouseleave', () => K.Tip.hide());

      // 年份标签放在前沿线末端
      const lastPt = front[front.length - 1];
      if (lastPt) {
        g.append('text')
          .attr('x', Math.min(x(lastPt.x) + 8, w - 4))
          .attr('y', y(lastPt.y) - 6)
          .attr('text-anchor', x(lastPt.x) > w - 60 ? 'end' : 'start')
          .attr('style', 'font-size:11.5px;font-family:var(--mono);font-weight:700;fill:' + col)
          .text(yr + ' 前沿');
      }
    });

    // 理想方向标注
    g.append('text').attr('x', w - 10).attr('y', h - 10)
      .attr('text-anchor', 'end')
      .attr('style', 'font-size:11px;fill:' + C.ink4 + ';font-family:var(--mono);letter-spacing:.08em')
      .text('↘ 理想方向：跑得远、吃得少');
  }

  /* ══════════════ 主图2：平行坐标 ══════════════ */
  const PC_DIMS = [
    { key: 'range', label: '续航 km' },
    { key: 'battery_energy', label: '电池 kWh' },
    { key: 'curb_weight', label: '整备 kg' },
    { key: 'motor_power', label: '电机 kW' },
    { key: 'ec', label: '电耗 kWh/100km' }
  ];

  function drawParallel() {
    const f = K.frame('chart-ch5-parallel', { top: 30, right: 24, bottom: 30, left: 34 });
    if (!f) return;
    const { g, w, h } = f;

    const data = pool().filter(m => m.year >= 2023);
    if (!data.length) return;

    const y = {};
    PC_DIMS.forEach(dim => {
      const ext = d3.extent(data, m => m[dim.key]).filter(v => v != null);
      y[dim.key] = d3.scaleLinear()
        .domain(ext.length === 2 ? [ext[0], ext[1]] : [0, 1])
        .range([h, 0]);
    });
    const x = d3.scalePoint().domain(PC_DIMS.map(d => d.key)).range([0, w]);

    // 轴
    PC_DIMS.forEach(dim => {
      const sc = y[dim.key];
      g.append('line').attr('x1', x(dim.key)).attr('x2', x(dim.key))
        .attr('y1', 0).attr('y2', h).attr('stroke', C.line).attr('stroke-width', 1);
      g.append('text').attr('x', x(dim.key)).attr('y', -12)
        .attr('text-anchor', 'middle').attr('class', 'axis-text')
        .attr('style', 'font-size:10.5px').text(dim.label);
      [0, .5, 1].forEach(t => {
        const v = sc.invert(h * (1 - t));
        g.append('text').attr('x', x(dim.key) + 6).attr('y', h * (1 - t) + 3)
          .attr('class', 'axis-text').attr('style', 'font-size:9.5px')
          .text(Math.round(v));
      });
    });

    // 线
    const position = d => PC_DIMS.map(dim => d[dim.key]);
    const lineGen = d3.line().defined(v => v != null);

    const lines = g.append('g').selectAll('path').data(data).join('path')
      .attr('fill', 'none')
      .attr('stroke', d => d.power_type === 'BEV' ? C.bev : (d.power_type === 'PHEV' ? C.phev : C.erev))
      .attr('stroke-width', 1.1)
      .attr('stroke-opacity', .3)
      .attr('d', d => lineGen(PC_DIMS.map((dim, i) => {
        const v = d[dim.key];
        return v == null ? null : [x(dim.key), y[dim.key](v)];
      })))
      .style('cursor', 'pointer');

    lines.on('mousemove', function (ev, d) {
      d3.select(this).attr('stroke-width', 2.6).attr('stroke-opacity', 1).raise();
      K.Tip.show('<div class="tip__t">' + d.brand + ' ' + d.model + '</div>' +
        PC_DIMS.map(dim => K.Tip.row(dim.label, d[dim.key] != null ?
          (dim.key === 'ec' ? d[dim.key].toFixed(1) : Math.round(d[dim.key])) : '—')).join(''),
        ev.clientX, ev.clientY);
    }).on('mouseleave', function () {
      d3.select(this).attr('stroke-width', 1.1).attr('stroke-opacity', .3);
      K.Tip.hide();
    });

    applyPcFilter();
  }

  function renderPcBrands() {
    const host = document.getElementById('ch5-pc-brands');
    if (!host) return;
    const counts = {};
    pool().filter(m => m.year >= 2023).forEach(m => {
      counts[m.brand] = (counts[m.brand] || 0) + 1;
    });
    const brands = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 12);
    host.innerHTML = brands.map(b =>
      '<button class="chip' + (ui.pcBrand === b ? ' is-on' : '') + '" data-brand="' + b + '">' +
      b + ' <span style="opacity:.55;font-family:var(--mono);font-size:11px">' + counts[b] + '</span></button>'
    ).join('');
    host.querySelectorAll('button').forEach(el => {
      el.addEventListener('click', () => {
        ui.pcBrand = ui.pcBrand === el.dataset.brand ? null : el.dataset.brand;
        renderPcBrands();
        applyPcFilter();
      });
    });
  }

  function applyPcFilter() {
    const svg = d3.select('#chart-ch5-parallel');
    svg.selectAll('path').each(function (d) {
      const on = !ui.pcBrand || d.brand === ui.pcBrand;
      d3.select(this)
        .attr('stroke-opacity', on ? (ui.pcBrand ? .75 : .3) : .04)
        .attr('stroke-width', ui.pcBrand && on ? 1.8 : 1.1);
    });
  }

  /* ══════════════ 主图3：技术生态 Hexbin ══════════════ */
  function drawHex() {
    const f = K.frame('chart-ch5-hex', { top: 24, right: 20, bottom: 44, left: 54 });
    if (!f) return;
    const { g, w, h } = f;

    const data = pool().filter(m => m.curb_weight && m.range && m.ec);
    if (data.length < 5) return;

    const x = d3.scaleLinear().domain(d3.extent(data, d => d.curb_weight)).nice().range([0, w]);
    const y = d3.scaleLinear().domain(d3.extent(data, d => d.range)).nice().range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(5)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(5)).join('text')
      .attr('x', -12).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text').text(d => d);
    g.append('g').selectAll('text.xa').data(x.ticks(6)).join('text')
      .attr('class', 'axis-text').attr('x', d => x(d)).attr('y', h + 20)
      .attr('text-anchor', 'middle').text(d => d);

    g.append('text').attr('x', w).attr('y', h + 40).attr('text-anchor', 'end')
      .attr('class', 'axis-title').text('整备质量 (kg) →');
    g.append('text').attr('transform', 'rotate(-90)').attr('x', 0).attr('y', -40)
      .attr('class', 'axis-title').text('续航 (km) →');

    // 分箱
    const R = Math.max(11, Math.min(w, h) / 22);
    const hb = makeHexbin(R);
    data.forEach(d => hb.add(x(d.curb_weight), y(d.range), d));
    const bins = hb.bins().filter(b => b.items.length > 0);

    const avg = b => d3.mean(b.items, d => d.ec);
    const ext = d3.extent(bins, avg);
    const col = d3.scaleSequential(d3.interpolateRdYlBu)
      .domain([ext[1], ext[0]]);   // 反转：低电耗=蓝（好）

    g.append('g').selectAll('path').data(bins).join('path')
      .attr('d', b => hb.path(b.x, b.y, R * 0.92))
      .attr('fill', b => col(avg(b)))
      .attr('stroke', '#fff').attr('stroke-width', .8)
      .attr('opacity', .9)
      .style('cursor', 'pointer')
      .on('mousemove', function (ev, b) {
        const names = b.items.slice(0, 4).map(d => d.brand + ' ' + d.model).join('、');
        K.Tip.show(
          '<div class="tip__t">' + b.items.length + ' 款车型</div>' +
          K.Tip.row('平均电耗', avg(b).toFixed(1) + ' kWh/100km') +
          K.Tip.row('平均质量', Math.round(d3.mean(b.items, d => d.curb_weight)) + ' kg') +
          K.Tip.row('平均续航', Math.round(d3.mean(b.items, d => d.range)) + ' km') +
          '<div style="margin-top:5px;color:rgba(255,255,255,.6);font-size:11px">' +
          names + (b.items.length > 4 ? ' 等' : '') + '</div>',
          ev.clientX, ev.clientY);
      })
      .on('mouseleave', () => K.Tip.hide());

    // 色标
    const lgW = 116, lgH = 8;
    const lg = g.append('g').attr('transform', 'translate(' + (w - lgW) + ',' + 2 + ')');
    const gradId = 'hex-grad';
    const defs = d3.select('#chart-ch5-hex').append('defs');
    defs.selectAll('*').remove();
    const grad = defs.append('linearGradient').attr('id', gradId)
      .attr('x1', '0%').attr('x2', '100%');
    d3.range(0, 1.05, 0.1).forEach(t => {
      grad.append('stop').attr('offset', (t * 100) + '%')
        .attr('stop-color', col(ext[1] + t * (ext[0] - ext[1])));
    });
    lg.append('rect').attr('width', lgW).attr('height', lgH).attr('rx', 1)
      .attr('fill', 'url(#' + gradId + ')');
    lg.append('text').attr('x', 0).attr('y', lgH + 12)
      .attr('class', 'axis-text').attr('style', 'font-size:9.5px')
      .text('低电耗');
    lg.append('text').attr('x', lgW).attr('y', lgH + 12)
      .attr('text-anchor', 'end').attr('class', 'axis-text')
      .attr('style', 'font-size:9.5px').text('高电耗');
  }

  /* ══════════════ 技术图4：电池包成本曲线 ══════════════ */
  function drawBatteryCost() {
    const f = K.frame('chart-ch5-cost', { top: 24, right: 22, bottom: 38, left: 50 });
    if (!f) return;
    const { g, w, h } = f;
    const data = D.batteryCost;

    const x = d3.scaleLinear().domain([2015, 2026]).range([0, w]);
    const y = d3.scaleLinear().domain([0, 460]).range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(6)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(6)).join('text')
      .attr('x', -10).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text')
      .text(d => '$' + d);
    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h)
      .attr('class', 'axis-line');
    data.forEach(d => {
      if (d.year % 2 === 0 || d.year === 2025) {
        g.append('text').attr('x', x(d.year)).attr('y', h + 19)
          .attr('text-anchor', 'middle').attr('class', 'axis-text').text(d.year);
      }
    });
    g.append('text').attr('x', w).attr('y', -8).attr('text-anchor', 'end')
      .attr('class', 'axis-title').text('体积加权均价 ($/kWh) →');

    const line = d3.line().curve(d3.curveMonotoneX).x(d => x(d.year)).y(d => y(d.pack));
    const area = d3.area().curve(d3.curveMonotoneX)
      .x(d => x(d.year)).y0(h).y1(d => y(d.pack));

    const defs = d3.select('#chart-ch5-cost').append('defs');
    const grad = defs.append('linearGradient').attr('id', 'cost-grad')
      .attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
    grad.append('stop').attr('offset', '0%').attr('stop-color', C.bev).attr('stop-opacity', .22);
    grad.append('stop').attr('offset', '100%').attr('stop-color', C.bev).attr('stop-opacity', .02);

    g.append('path').datum(data).attr('d', area).attr('fill', 'url(#cost-grad)');
    const real = data.filter(d => !d.forecast);
    g.append('path').datum(real).attr('fill', 'none')
      .attr('stroke', C.bev).attr('stroke-width', 2.8).attr('stroke-linecap', 'round').attr('d', line);
    const fc = data.filter(d => d.forecast);
    if (fc.length) {
      const seg = real.concat(fc).slice(-2);
      g.append('path').datum(seg).attr('fill', 'none')
        .attr('stroke', C.bev).attr('stroke-width', 2.4)
        .attr('stroke-dasharray', '4 4').attr('d', line);
    }

    g.append('g').selectAll('circle').data(data).join('circle')
      .attr('cx', d => x(d.year)).attr('cy', d => y(d.pack))
      .attr('r', d => d.forecast ? 3 : 4)
      .attr('fill', d => d.forecast ? '#fff' : C.bev)
      .attr('stroke', C.bev).attr('stroke-width', 2).style('cursor', 'pointer')
      .on('mousemove', function (ev, d) {
        K.Tip.show('<div class="tip__t">' + d.year + (d.forecast ? ' 预测' : '') + '</div>' +
          K.Tip.row('电池包均价', '$' + d.pack + ' /kWh', C.bev) +
          (d.year === 2022 ? '<div style="margin-top:4px;color:rgba(255,255,255,.6);font-size:11px">锂镍涨价，唯一反弹年</div>' : ''),
          ev.clientX, ev.clientY);
      }).on('mouseleave', () => K.Tip.hide());

    const d22 = data.find(d => d.year === 2022);
    if (d22) {
      g.append('text').attr('x', x(2022)).attr('y', y(d22.pack) - 12)
        .attr('text-anchor', 'middle')
        .attr('style', 'font-size:10px;fill:' + C.ink3).text('↑ 锂镍涨价');
    }
    g.append('text').attr('x', x(2025)).attr('y', y(108) + 26)
      .attr('text-anchor', 'middle')
      .attr('style', 'font-size:11px;font-weight:600;fill:' + C.bev + ';font-family:var(--mono)')
      .text('十年 ≈ -73%');
  }

  /* ══════════════ 技术图5：化学体系成本剪刀差 ══════════════ */
  function drawBatteryChem() {
    const f = K.frame('chart-ch5-chem', { top: 22, right: 20, bottom: 34, left: 96 });
    if (!f) return;
    const { g, w, h } = f;
    const ch = D.batteryChem;
    const rows = [
      { k: 'LFP', v: ch.lfp, color: C.bev, note: '磷酸铁锂' },
      { k: '中国平均', v: ch.chinaPack, color: '#2FA98C', note: '全球最低制造成本' },
      { k: 'NMC', v: ch.nmc, color: C.phev, note: '三元锂' }
    ];
    const y = d3.scaleBand().domain(rows.map(d => d.k)).range([0, h]).padding(0.34);
    const x = d3.scaleLinear().domain([0, ch.nmc * 1.12]).range([0, w]);

    g.append('g').selectAll('line').data(x.ticks(4)).join('line')
      .attr('class', 'grid-line').attr('y1', 0).attr('y2', h)
      .attr('x1', d => x(d)).attr('x2', d => x(d));

    rows.forEach(d => {
      const by = y(d.k), bh = y.bandwidth();
      g.append('rect').attr('x', 0).attr('y', by).attr('width', x(d.v)).attr('height', bh)
        .attr('fill', d.color).attr('opacity', .9).attr('rx', 1).attr('class', 'hit')
        .on('mousemove', function (ev) {
          K.Tip.show('<div class="tip__t">' + d.k + '</div>' +
            K.Tip.row('平均 pack 价', '$' + d.v + ' /kWh', d.color) +
            K.Tip.row('说明', d.note), ev.clientX, ev.clientY);
        }).on('mouseleave', () => K.Tip.hide());
      g.append('text').attr('x', x(d.v) + 8).attr('y', by + bh / 2).attr('dy', '0.34em')
        .attr('style', 'font-size:13px;font-weight:600;fill:' + C.ink + ';font-family:var(--mono)')
        .text('$' + d.v);
      g.append('text').attr('x', -10).attr('y', by + bh / 2).attr('dy', '0.34em')
        .attr('text-anchor', 'end').attr('style', 'font-size:13px;fill:' + C.ink2 + ';font-weight:500')
        .text(d.k);
      g.append('text').attr('x', -10).attr('y', by + bh / 2 + 14).attr('dy', '0.34em')
        .attr('text-anchor', 'end').attr('class', 'axis-text').text(d.note);
    });
    g.append('text').attr('x', w).attr('y', -8).attr('text-anchor', 'end')
      .attr('class', 'axis-title').text('LFP 较 NMC 低 $' + (ch.nmc - ch.lfp) + ' /kWh（≈37%）');
  }

  /* ══════════════ 技术图6：智能驾驶渗透 ══════════════ */
  function drawAdas() {
    const f = K.frame('chart-ch5-adas', { top: 24, right: 18, bottom: 36, left: 44 });
    if (!f) return;
    const { g, w, h } = f;
    const data = D.adas;
    const keys = [
      { k: 'l2', label: 'L2 辅助驾驶', color: C.bev },
      { k: 'noa', label: 'NOA 领航辅助', color: C.phev },
      { k: 'cityNoa', label: '城市 NOA', color: C.erev }
    ];
    const x = d3.scalePoint().domain(data.map(d => d.period)).range([0, w]).padding(0.2);
    const y = d3.scaleLinear().domain([0, 80]).range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(5)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(5)).join('text')
      .attr('x', -10).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text').text(d => d + '%');
    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', h).attr('y2', h)
      .attr('class', 'axis-line');
    data.forEach(d => {
      g.append('text').attr('x', x(d.period)).attr('y', h + 19)
        .attr('text-anchor', 'middle').attr('class', 'axis-text').text(d.period);
    });
    g.append('text').attr('x', w).attr('y', -8).attr('text-anchor', 'end')
      .attr('class', 'axis-title').text('占乘用车新车比重 (%) →');

    const line = d3.line().curve(d3.curveMonotoneX).x(d => x(d.period)).y(d => y(d.v));
    keys.forEach(k => {
      const series = data.map(d => ({ period: d.period, v: d[k.k] }));
      const isL2 = k.k === 'l2';
      g.append('path').datum(series).attr('fill', 'none')
        .attr('stroke', k.color).attr('stroke-width', isL2 ? 2.8 : 2)
        .attr('stroke-opacity', isL2 ? 1 : .9).attr('stroke-linecap', 'round').attr('d', line);
      g.append('g').selectAll('circle').data(series).join('circle')
        .attr('cx', d => x(d.period)).attr('cy', d => y(d.v))
        .attr('r', isL2 ? 3.6 : 3).attr('fill', '#fff').attr('stroke', k.color)
        .attr('stroke-width', 2).style('cursor', 'pointer')
        .on('mousemove', function (ev, d) {
          K.Tip.show('<div class="tip__t">' + k.label + ' · ' + d.period + '</div>' +
            K.Tip.row('渗透率', d.v + '%', k.color), ev.clientX, ev.clientY);
        }).on('mouseleave', () => K.Tip.hide());
      const last = series[series.length - 1];
      g.append('text').attr('x', x(last.period) + 8).attr('y', y(last.v) + 3.5)
        .attr('style', 'font-size:10.5px;font-weight:600;fill:' + k.color + ';font-family:var(--mono)')
        .text(last.v + '%');
    });
    K.renderLegend('lg-ch5-adas', keys.map(k => ({ color: k.color, label: k.label })));
  }

  /* ══════════════ UI ══════════════ */
  function renderYearChips() {
    const host = document.getElementById('ch5-year-chips');
    if (!host) return;
    const years = YEARS.filter(y => y >= 2021);
    host.innerHTML = years.map(y => {
      const n = pool().filter(m => m.year === y).length;
      return '<button class="chip' + (ui.years.indexOf(y) >= 0 ? ' is-on' : '') +
        '" data-year="' + y + '">' + y +
        ' <span style="opacity:.55;font-family:var(--mono);font-size:11px">' + n + '</span></button>';
    }).join('');
    host.querySelectorAll('button').forEach(el => {
      el.addEventListener('click', () => {
        const y = +el.dataset.year;
        const i = ui.years.indexOf(y);
        if (i >= 0) { if (ui.years.length > 1) ui.years.splice(i, 1); }
        else ui.years.push(y);
        ui.years.sort();
        renderYearChips();
        drawScatter();
      });
    });
  }

  function init() {
    const seg = document.getElementById('ch5-std');
    if (seg) {
      seg.querySelectorAll('button').forEach(b => {
        b.addEventListener('click', () => {
          ui.std = b.dataset.std;
          seg.querySelectorAll('button').forEach(x => x.classList.toggle('is-on', x === b));
          renderYearChips();
          drawScatter();
          drawParallel();
          drawHex();
          renderPcBrands();
        });
      });
    }
    K.renderLegend('lg-ch5', [
      { color: C.bev, label: '公开实测电耗' },
      { color: 'rgba(46,107,230,.25)', label: '推算电耗（容量/续航×1.09）' },
      { color: '#12409B', label: '帕累托前沿' }
    ]);
    renderYearChips();
    renderPcBrands();
  }

  function redraw() {
    drawScatter();
    drawParallel();
    drawHex();
    drawBatteryCost();
    drawBatteryChem();
    drawAdas();
  }

  window.SHIFT_PAGES = window.SHIFT_PAGES || {};
  window.SHIFT_PAGES.ch5 = { init, redraw };
})();
