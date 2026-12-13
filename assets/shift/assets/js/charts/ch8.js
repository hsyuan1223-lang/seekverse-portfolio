/* ============================================================
   08 数据探索实验室：多维筛选联动 + 年份对照
   ============================================================ */

(function () {
  'use strict';
  const K = window.SHIFT_CORE;
  const D = window.SHIFT;
  const C = K.Colors;

  const ALL = (window.SHIFT_MODELS || []).map(m => {
    let ec = m.energy_consumption, real = ec != null;
    if (!real && m.battery_energy && m.range) {
      ec = Math.round((m.battery_energy / m.range) * 100 * D.meta.ecFactor * 10) / 10;
    }
    return Object.assign({}, m, { ec: ec, ecReal: real });
  }).filter(m => m.year && m.range);

  const YEARS = Array.from(new Set(ALL.map(m => m.year))).sort();
  const POWERS = ['BEV', 'PHEV', 'EREV'];
  const CLASSES = ['A00', 'A0', 'A', 'B', 'C'];
  const BODIES = ['轿车', 'SUV', 'MPV'];

  let ui = {
    mode: 'single',
    yearA: YEARS[YEARS.length - 1],
    yearB: YEARS[Math.max(0, YEARS.length - 3)],
    powers: POWERS.slice(),
    classes: CLASSES.slice(),
    bodies: BODIES.slice()
  };

  /** 截至某年累计在售且满足筛选条件的车型 */
  function subset(year) {
    return ALL.filter(m =>
      m.year <= year &&
      ui.powers.indexOf(m.power_type) >= 0 &&
      ui.classes.indexOf(m.vehicle_class) >= 0 &&
      ui.bodies.indexOf(m.body_type) >= 0
    );
  }

  function metrics(year) {
    const s = subset(year);
    const avg = k => {
      const v = s.map(m => m[k]).filter(x => x != null);
      return v.length ? d3.mean(v) : null;
    };
    return {
      count: s.length,
      range: avg('range'),
      ec: avg('ec'),
      battery: avg('battery_energy'),
      weight: avg('curb_weight'),
      power: avg('motor_power')
    };
  }

  const METRIC_DEFS = [
    { key: 'count', label: '车型数量', unit: '款', digits: 0, better: null },
    { key: 'range', label: '平均续航', unit: 'km', digits: 0, better: 'up' },
    { key: 'ec', label: '平均电耗', unit: 'kWh/100km', digits: 1, better: 'down' },
    { key: 'battery', label: '平均电池容量', unit: 'kWh', digits: 1, better: 'up' },
    { key: 'weight', label: '平均整备质量', unit: 'kg', digits: 0, better: 'down' },
    { key: 'power', label: '平均电机功率', unit: 'kW', digits: 0, better: 'up' }
  ];

  /* ══════════════ 指标对照 ══════════════ */
  function renderMetrics() {
    const host = document.getElementById('lab-metrics');
    const label = document.getElementById('lab-cmp-label');
    if (!host) return;

    const mA = metrics(ui.yearA);
    const mB = ui.mode === 'compare' ? metrics(ui.yearB) : null;
    if (label) {
      label.textContent = mB ? (ui.yearB + ' → ' + ui.yearA) : (ui.yearA + ' 年累计');
    }

    if (!mA.count) {
      host.innerHTML = '<p style="font-size:13.5px;color:var(--ink-3);line-height:1.8">' +
        '当前筛选条件下没有匹配的车型。请放宽左侧条件。</p>';
      return;
    }

    host.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:18px">' +
      METRIC_DEFS.map(def => {
        const a = mA[def.key], b = mB ? mB[def.key] : null;
        let delta = '', cls = '';
        if (b != null && a != null && b !== 0) {
          const d = a - b;
          const pct = (d / b) * 100;
          delta = (d >= 0 ? '+' : '') + (Math.abs(d) >= 100 ? Math.round(d) : d.toFixed(def.digits));
          const good = def.better === 'up' ? d > 0 : (def.better === 'down' ? d < 0 : null);
          cls = good === null ? '' : (good ? 'up' : 'down');
        }
        const val = a == null ? '—' :
          (def.digits ? a.toFixed(def.digits) : Math.round(a).toLocaleString('en-US'));
        return '<div style="padding:14px 16px;background:var(--bg-sunken);border-radius:2px">' +
          '<p style="font-size:11.5px;color:var(--ink-4);margin-bottom:5px">' + def.label + '</p>' +
          '<p style="font-family:var(--mono);font-size:24px;font-weight:600;line-height:1.15;letter-spacing:-.02em">' +
          val + '<span style="font-size:12px;font-weight:500;color:var(--ink-3);margin-left:3px">' +
          def.unit + '</span></p>' +
          (delta ? '<p style="font-family:var(--mono);font-size:11.5px;margin-top:4px" class="' + cls + '">' +
            delta + ' <span style="color:var(--ink-4)">较 ' + ui.yearB + '</span></p>' : '') +
          '</div>';
      }).join('') + '</div>';
  }

  /* ══════════════ 价格带结构 ══════════════ */
  function drawPrice() {
    const f = K.frame('chart-lab-price', { top: 16, right: 12, bottom: 44, left: 52 });
    if (!f) return;
    const { g, w, h } = f;
    const s = subset(ui.yearA);
    const BANDS = K.BandOrder;
    const counts = BANDS.map(b => ({
      band: b, v: s.filter(m => m.price_band === b).length
    }));
    const max = d3.max(counts, d => d.v) || 1;

    const x = d3.scaleBand().domain(BANDS).range([0, w]).padding(0.34);
    const y = d3.scaleLinear().domain([0, max * 1.12]).range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(4)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(4)).join('text')
      .attr('x', -10).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text').text(d => Math.round(d));

    counts.forEach(d => {
      g.append('rect').attr('x', x(d.band)).attr('y', y(d.v))
        .attr('width', x.bandwidth()).attr('height', Math.max(0, h - y(d.v)))
        .attr('fill', K.BandColors[d.band]).attr('opacity', .88).attr('rx', 1)
        .style('cursor', 'pointer')
        .on('mousemove', function (ev) {
          K.Tip.show('<div class="tip__t">' + d.band + '</div>' +
            K.Tip.row('车型数', d.v + ' 款', K.BandColors[d.band]) +
            K.Tip.row('占比', (d.v / s.length * 100).toFixed(1) + '%'), ev.clientX, ev.clientY);
        }).on('mouseleave', () => K.Tip.hide());
      if (d.v > 0) {
        g.append('text').attr('x', x(d.band) + x.bandwidth() / 2).attr('y', y(d.v) - 6)
          .attr('text-anchor', 'middle')
          .attr('style', 'font-size:11px;font-family:var(--mono);font-weight:600;fill:' + C.ink2)
          .text(d.v);
      }
      g.append('text').attr('x', x(d.band) + x.bandwidth() / 2).attr('y', h + 20)
        .attr('text-anchor', 'middle').attr('class', 'axis-text')
        .attr('style', 'font-size:10px').text(d.band);
    });
  }

  /* ══════════════ 级别分布 ══════════════ */
  function drawClass() {
    const f = K.frame('chart-lab-class', { top: 16, right: 12, bottom: 34, left: 52 });
    if (!f) return;
    const { g, w, h } = f;
    const s = subset(ui.yearA);
    const counts = CLASSES.map(c => ({
      cls: c,
      v: s.filter(m => m.vehicle_class === c).length
    }));
    const tot = d3.sum(counts, d => d.v) || 1;
    const max = d3.max(counts, d => d.v) || 1;

    const x = d3.scaleBand().domain(CLASSES).range([0, w]).padding(0.34);
    const y = d3.scaleLinear().domain([0, max * 1.12]).range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(4)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(4)).join('text')
      .attr('x', -10).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text').text(d => Math.round(d));

    counts.forEach(d => {
      g.append('rect').attr('x', x(d.cls)).attr('y', y(d.v))
        .attr('width', x.bandwidth()).attr('height', Math.max(0, h - y(d.v)))
        .attr('fill', C.bev).attr('opacity', .8).attr('rx', 1)
        .style('cursor', 'pointer')
        .on('mousemove', function (ev) {
          K.Tip.show('<div class="tip__t">' + d.cls + ' 级</div>' +
            K.Tip.row('车型数', d.v + ' 款', C.bev) +
            K.Tip.row('占比', (d.v / tot * 100).toFixed(1) + '%'), ev.clientX, ev.clientY);
        }).on('mouseleave', () => K.Tip.hide());
      if (d.v > 0) {
        g.append('text').attr('x', x(d.cls) + x.bandwidth() / 2).attr('y', y(d.v) - 6)
          .attr('text-anchor', 'middle')
          .attr('style', 'font-size:11px;font-family:var(--mono);font-weight:600;fill:' + C.ink2)
          .text(d.v);
      }
      g.append('text').attr('x', x(d.cls) + x.bandwidth() / 2).attr('y', h + 19)
        .attr('text-anchor', 'middle').attr('class', 'axis-text').text(d.cls);
    });
  }

  /* ══════════════ 技术散点 ══════════════ */
  function drawScatter() {
    const f = K.frame('chart-lab-scatter', { top: 16, right: 14, bottom: 38, left: 46 });
    if (!f) return;
    const { g, w, h } = f;
    const s = subset(ui.yearA).filter(m => m.ec != null);
    if (!s.length) {
      g.append('text').attr('x', w / 2).attr('y', h / 2).attr('text-anchor', 'middle')
        .attr('style', 'font-size:12.5px;fill:' + C.ink4).text('无匹配数据');
      return;
    }
    const x = d3.scaleLinear().domain([0, d3.max(s, d => d.range) * 1.07]).range([0, w]);
    const y = d3.scaleLinear()
      .domain([Math.max(5, d3.min(s, d => d.ec) - 1), d3.max(s, d => d.ec) + 1])
      .range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(4)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(4)).join('text')
      .attr('x', -10).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text').text(d => d.toFixed(1));
    g.append('g').selectAll('text.xa').data(x.ticks(5)).join('text')
      .attr('class', 'axis-text').attr('x', d => x(d)).attr('y', h + 19)
      .attr('text-anchor', 'middle').text(d => d);

    // 前沿
    if (s.length >= 3) {
      const front = K.paretoFrontier(s.map(m => ({ x: m.range, y: m.ec, raw: m })));
      g.append('path').datum(front).attr('fill', 'none')
        .attr('stroke', '#12409B').attr('stroke-width', 2)
        .attr('d', d3.line().curve(d3.curveStepAfter).x(d => x(d.x)).y(d => y(d.y)));
    }

    g.append('g').selectAll('circle').data(s).join('circle')
      .attr('cx', d => x(d.range)).attr('cy', d => y(d.ec))
      .attr('r', 4.6)
      .attr('fill', d => C.power[d.power_type] || C.bev)
      .attr('fill-opacity', d => d.ecReal ? .78 : .16)
      .attr('stroke', d => C.power[d.power_type] || C.bev)
      .attr('stroke-width', 1.3)
      .style('cursor', 'pointer')
      .on('mousemove', function (ev, d) {
        K.Tip.show('<div class="tip__t">' + d.brand + ' ' + d.model + '</div>' +
          K.Tip.row('续航', d.range + ' km') +
          K.Tip.row('电耗', d.ec.toFixed(1) + (d.ecReal ? '' : '（推算）')) +
          K.Tip.row('级别', d.vehicle_class + ' 级 · ' + d.body_type), ev.clientX, ev.clientY);
      }).on('mouseleave', () => K.Tip.hide());

    g.append('text').attr('x', w).attr('y', h + 34).attr('text-anchor', 'end')
      .attr('class', 'axis-title').attr('style', 'font-size:10.5px').text('续航 km →');
  }

  /* ══════════════ 品牌构成 ══════════════ */
  function drawBrand() {
    const f = K.frame('chart-lab-brand', { top: 16, right: 12, bottom: 30, left: 66 });
    if (!f) return;
    const { g, w, h } = f;
    const s = subset(ui.yearA);
    const byBrand = {};
    s.forEach(m => {
      byBrand[m.brand] = byBrand[m.brand] || { brand: m.brand, n: 0, powers: {} };
      byBrand[m.brand].n++;
      byBrand[m.brand].powers[m.power_type] = (byBrand[m.brand].powers[m.power_type] || 0) + 1;
    });
    const rows = Object.values(byBrand).sort((a, b) => b.n - a.n).slice(0, 10);
    if (!rows.length) {
      g.append('text').attr('x', w / 2).attr('y', h / 2).attr('text-anchor', 'middle')
        .attr('style', 'font-size:12.5px;fill:' + C.ink4).text('无匹配数据');
      return;
    }
    const y = d3.scaleBand().domain(rows.map(d => d.brand)).range([0, h]).padding(0.3);
    const x = d3.scaleLinear().domain([0, d3.max(rows, d => d.n)]).range([0, w]);

    rows.forEach(d => {
      g.append('text').attr('x', -10).attr('y', y(d.brand) + y.bandwidth() / 2)
        .attr('dy', '0.34em').attr('text-anchor', 'end')
        .attr('style', 'font-size:12px;fill:' + C.ink2).text(d.brand);

      let cx = 0;
      POWERS.forEach(p => {
        const v = d.powers[p] || 0;
        if (!v) return;
        const bw = x(v);
        g.append('rect').attr('x', cx).attr('y', y(d.brand))
          .attr('width', Math.max(0, bw)).attr('height', y.bandwidth())
          .attr('fill', C.power[p]).attr('opacity', .82).attr('rx', 1);
        if (bw > 20) {
          g.append('text').attr('x', cx + bw / 2).attr('y', y(d.brand) + y.bandwidth() / 2 + 3.5)
            .attr('text-anchor', 'middle')
            .attr('style', 'font-size:10px;font-family:var(--mono);font-weight:600;fill:#fff')
            .text(v);
        }
        cx += bw;
      });
      g.append('text').attr('x', cx + 7).attr('y', y(d.brand) + y.bandwidth() / 2 + 3.5)
        .attr('style', 'font-size:10.5px;font-family:var(--mono);fill:' + C.ink3)
        .text(d.n + ' 款');
    });
  }

  /* ══════════════ 控件 ══════════════ */
  function renderChips(hostId, options, selected, onToggle) {
    const host = document.getElementById(hostId);
    if (!host) return;
    host.innerHTML = options.map(o =>
      '<button class="chip' + (selected.indexOf(o) >= 0 ? ' is-on' : '') + '">' + o + '</button>'
    ).join('');
    host.querySelectorAll('button').forEach(el => {
      el.addEventListener('click', () => {
        const v = el.textContent.trim();
        onToggle(v);
      });
    });
  }

  function renderYearChips() {
    ['lab-year-a', 'lab-year-b'].forEach(id => {
      const host = document.getElementById(id);
      if (!host) return;
      const cur = id === 'lab-year-a' ? ui.yearA : ui.yearB;
      host.innerHTML = YEARS.map(y =>
        '<button class="chip' + (y === cur ? ' is-on' : '') + '">' + y + '</button>').join('');
      host.querySelectorAll('button').forEach(el => {
        el.addEventListener('click', () => {
          const y = +el.textContent.trim();
          if (id === 'lab-year-a') ui.yearA = y; else ui.yearB = y;
          renderYearChips();
          update();
        });
      });
    });
    const wrap = document.getElementById('lab-year-b-wrap');
    const ya = document.getElementById('lab-ya-label');
    if (wrap) wrap.style.display = ui.mode === 'compare' ? '' : 'none';
    if (ya) ya.textContent = ui.mode === 'compare' ? '基准年份' : '年份';
  }

  function update() {
    renderMetrics();
    drawPrice();
    drawClass();
    drawScatter();
    drawBrand();
  }

  function init() {
    const toggle = document.getElementById('lab-compare-toggle');
    if (toggle) {
      toggle.querySelectorAll('button').forEach(b => {
        b.addEventListener('click', () => {
          ui.mode = b.dataset.mode;
          toggle.querySelectorAll('button').forEach(x => x.classList.toggle('is-on', x === b));
          renderYearChips();
          update();
        });
      });
    }
    renderYearChips();
    renderControls();

    const reset = document.getElementById('lab-reset');
    if (reset) {
      reset.addEventListener('click', () => {
        ui.powers = POWERS.slice();
        ui.classes = CLASSES.slice();
        ui.bodies = BODIES.slice();
        ui.mode = 'single';
        ui.yearA = YEARS[YEARS.length - 1];
        document.querySelectorAll('#lab-compare-toggle button')
          .forEach(x => x.classList.toggle('is-on', x.dataset.mode === 'single'));
        renderControls();
        renderYearChips();
        update();
      });
    }
    update();
  }

  function renderControls() {
    renderChips('lab-power', POWERS, ui.powers, v => toggleIn('powers', v));
    renderChips('lab-class', CLASSES, ui.classes, v => toggleIn('classes', v));
    renderChips('lab-body', BODIES, ui.bodies, v => toggleIn('bodies', v));
  }

  function toggleIn(key, v) {
    const arr = ui[key];
    const i = arr.indexOf(v);
    if (i >= 0) { if (arr.length > 1) arr.splice(i, 1); }
    else arr.push(v);
    renderControls();
    update();
  }

  function redraw() { update(); }

  window.SHIFT_PAGES = window.SHIFT_PAGES || {};
  window.SHIFT_PAGES.ch8 = { init, redraw };
})();
