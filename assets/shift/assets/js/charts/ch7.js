/* ============================================================
   07 合流：产业变迁矩阵 / 领先滞后互相关 / 换挡轨迹
   ============================================================ */

(function () {
  'use strict';
  const K = window.SHIFT_CORE;
  const D = window.SHIFT;
  const C = K.Colors;

  /* ---------- 从车型技术库计算年度技术水平 ---------- */
  function techByYear() {
    const models = (window.SHIFT_MODELS || []).filter(m => m.year && m.range && m.range > 0);
    const years = Array.from(new Set(models.map(m => m.year))).sort();
    const out = [];
    years.forEach(y => {
      const sub = models.filter(m => m.year === y);
      if (!sub.length) return;
      const rangeAvg = d3.mean(sub, m => m.range);
      // 电耗：优先真实值，缺失则按校准系数推算
      const ecs = sub.map(m => {
        if (m.energy_consumption) return m.energy_consumption;
        if (m.battery_energy && m.range) {
          return (m.battery_energy / m.range) * 100 * D.meta.ecFactor;
        }
        return null;
      }).filter(v => v != null);
      out.push({
        year: y,
        range: rangeAvg,
        ec: ecs.length ? d3.mean(ecs) : null,
        n: sub.length
      });
    });
    return out;
  }

  /* ---------- 变量矩阵 ---------- */
  function buildMatrix() {
    const YRS = [2021, 2022, 2023, 2024, 2025];
    const mk = D.marketYearly;
    const tech = techByYear();
    const chg = D.chargingYearly;
    const camp = D.campPenetration;
    const PRICE = window.SHIFT_PRICE || [];

    const row = (label, get, opts) => ({
      label: label,
      note: (opts && opts.note) || '',
      invert: !!(opts && opts.invert),
      vals: YRS.map(y => {
        const v = get(y);
        return (v == null || isNaN(v)) ? null : v;
      })
    });

    const rows = [
      row('新能源渗透率', y => {
        const r = mk.find(d => d.year === y); return r ? r.pen : null;
      }),
      row('纯电在新能源内部占比', y => {
        const r = mk.find(d => d.year === y); return r ? r.bev : null;
      }),
      row('插混占比', y => {
        const r = mk.find(d => d.year === y); return r ? r.phev : null;
      }),
      row('增程占比', y => {
        const r = mk.find(d => d.year === y); return r ? r.erev : null;
      }),
      row('10-20 万价格带份额', y => {
        const r = PRICE.find(p => p.year === y && p.band === '10-20万');
        return r ? r.share : null;
      }),
      row('自主品牌新能源渗透率', y => {
        const r = camp.find(d => d.year === y); return r ? r['自主'] : null;
      }),
      row('主流合资新能源渗透率', y => {
        const r = camp.find(d => d.year === y); return r ? r['主流合资'] : null;
      }),
      row('平均续航水平', y => {
        const r = tech.find(t => t.year === y); return r ? r.range : null;
      }, { note: '技术库' }),
      row('平均电耗水平', y => {
        const r = tech.find(t => t.year === y); return r ? r.ec : null;
      }, { note: '技术库', invert: true }),
      row('充电设施总量', y => {
        const r = chg.find(d => d.year === y); return r ? r.total : null;
      })
    ];

    return { years: YRS, rows: rows };
  }

  /* ══════════════ 主图1：产业变迁矩阵 ══════════════ */
  function drawHeat() {
    const f = K.frame('chart-ch7-heat', { top: 34, right: 24, bottom: 34, left: 178 });
    if (!f) return;
    const { g, w, h } = f;
    const M = buildMatrix();

    const x = d3.scaleBand().domain(M.years).range([0, w]).padding(0.06);
    const y = d3.scaleBand().domain(M.rows.map(r => r.label)).range([0, h]).padding(0.1);

    // 色标：-1 冷 → +1 暖（低饱和，避免霓虹感）
    const col = d3.scaleLinear()
      .domain([-1.6, 0, 1.6])
      .range(['#3E4C68', '#F1F3F6', '#C0563A'])
      .interpolate(d3.interpolateRgb)
      .clamp(true);

    // 列标签
    M.years.forEach(yr => {
      g.append('text').attr('x', x(yr) + x.bandwidth() / 2).attr('y', -11)
        .attr('text-anchor', 'middle').attr('class', 'axis-text')
        .attr('style', 'font-size:11.5px;font-weight:600').text(yr);
    });

    // 行标签：主标签在左，来源注记紧贴图表侧
    M.rows.forEach(r => {
      const labelX = -14 - (r.note ? (r.note.length * 6 + 10) : 0);
      g.append('text').attr('x', labelX).attr('y', y(r.label) + y.bandwidth() / 2)
        .attr('dy', '0.34em').attr('text-anchor', 'end')
        .attr('style', 'font-size:12px;fill:' + C.ink2)
        .text(r.label);
      if (r.note) {
        g.append('text').attr('x', -14).attr('y', y(r.label) + y.bandwidth() / 2)
          .attr('dy', '0.34em').attr('text-anchor', 'end')
          .attr('style', 'font-size:9.5px;font-family:var(--mono);fill:' + C.ink4)
          .text(r.note);
      }
    });

    // 单元格
    const cells = [];
    M.rows.forEach(r => {
      const z = K.zscore(r.vals);
      const zz = r.invert ? z.map(v => -v) : z;
      M.years.forEach((yr, i) => {
        cells.push({ row: r.label, year: yr, raw: r.vals[i], z: zz[i], invert: r.invert });
      });
    });

    g.append('g').selectAll('rect').data(cells).join('rect')
      .attr('x', d => x(d.year)).attr('y', d => y(d.row))
      .attr('width', x.bandwidth()).attr('height', y.bandwidth())
      .attr('rx', 2)
      .attr('fill', d => d.raw == null ? '#F7F8FA' : col(d.z))
      .attr('stroke', d => d.raw == null ? '#EDEFF2' : 'none')
      .style('cursor', 'pointer')
      .on('mousemove', function (ev, d) {
        K.Tip.show(
          '<div class="tip__t">' + d.row + ' · ' + d.year + '</div>' +
          K.Tip.row('原始值', d.raw == null ? '无数据' : d.raw.toFixed(1)) +
          K.Tip.row('行内标准化', d.raw == null ? '—' : d.z.toFixed(2)) +
          (d.invert ? '<div style="margin-top:5px;color:rgba(255,255,255,.6);font-size:11px">该行已反向：数值越低越"好"</div>' : ''),
          ev.clientX, ev.clientY);
      }).on('mouseleave', () => K.Tip.hide());

    // 单元格内数值
    g.append('g').selectAll('text.cellv').data(cells.filter(d => d.raw != null)).join('text')
      .attr('class', 'cellv')
      .attr('x', d => x(d.year) + x.bandwidth() / 2)
      .attr('y', d => y(d.row) + y.bandwidth() / 2 + 4)
      .attr('text-anchor', 'middle')
      .attr('style', d => 'font-size:11px;font-family:var(--mono);font-weight:600;fill:' +
        (Math.abs(d.z) > 0.75 ? '#fff' : C.ink2))
      .attr('pointer-events', 'none')
      .text(d => d.raw >= 100 ? Math.round(d.raw) : d.raw.toFixed(1));

    // 说明
    g.append('text').attr('x', 0).attr('y', h + 26)
      .attr('class', 'anno-text').attr('style', 'font-size:10.5px')
      .text('冷色 = 该变量处于自身低位 · 暖色 = 处于高位。每行为独立标准化，跨行不可比。');
  }

  /* ══════════════ 主图2：领先滞后互相关 ══════════════ */
  function drawLag() {
    const f = K.frame('chart-ch7-lag', { top: 26, right: 20, bottom: 40, left: 46 });
    if (!f) return;
    const { g, w, h } = f;

    const YRS = [2021, 2022, 2023, 2024, 2025];
    const mk = D.marketYearly, chg = D.chargingYearly, camp = D.campPenetration;
    const tech = techByYear();

    const series = (fn) => YRS.map(fn);

    const pairs = [
      {
        name: '充电建设 → 新能源销量',
        a: series(y => (chg.find(d => d.year === y) || {}).total),
        b: series(y => (mk.find(d => d.year === y) || {}).nev),
        color: '#E8843C'
      },
      {
        name: '技术水平 → 新能源销量',
        a: series(y => (tech.find(t => t.year === y) || {}).range),
        b: series(y => (mk.find(d => d.year === y) || {}).nev),
        color: C.bev
      },
      {
        name: '新能源渗透 → 合资渗透',
        a: series(y => (mk.find(d => d.year === y) || {}).pen),
        b: series(y => (camp.find(d => d.year === y) || {})['主流合资']),
        color: '#7B5EA7'
      }
    ];

    const lags = [-1, 0, 1];
    const x0 = d3.scaleBand().domain(pairs.map(p => p.name)).range([0, w]).padding(0.28);
    const x1 = d3.scaleBand().domain(lags).range([0, x0.bandwidth()]).padding(0.18);
    const y = d3.scaleLinear().domain([-1, 1]).range([h, 0]);

    g.append('g').selectAll('line').data(y.ticks(5)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('text').data(y.ticks(5)).join('text')
      .attr('x', -12).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text')
      .text(d => d.toFixed(1));

    // 零线
    g.append('line').attr('x1', 0).attr('x2', w).attr('y1', y(0)).attr('y2', y(0))
      .attr('stroke', C.lineStrong).attr('stroke-width', 1.2);

    pairs.forEach(p => {
      const cc = K.crossCorrelation(p.a, p.b, 1);
      cc.forEach(d => {
        const bx = x0(p.name) + x1(d.lag);
        const v = isNaN(d.r) ? 0 : d.r;
        g.append('rect')
          .attr('x', bx).attr('y', Math.min(y(v), y(0)))
          .attr('width', x1.bandwidth())
          .attr('height', Math.abs(y(v) - y(0)))
          .attr('fill', p.color)
          .attr('opacity', Math.abs(v) > 0.7 ? .85 : .38)
          .attr('rx', 1)
          .style('cursor', 'pointer')
          .on('mousemove', function (ev) {
            K.Tip.show('<div class="tip__t">' + p.name + '</div>' +
              K.Tip.row('滞后阶数', d.lag === 0 ? '同期' : (d.lag > 0 ? '前者领先 ' + d.lag + ' 期' : '前者滞后 ' + Math.abs(d.lag) + ' 期'), p.color) +
              K.Tip.row('相关系数', d.r.toFixed(3)) +
              '<div style="margin-top:5px;color:rgba(255,255,255,.6);font-size:11px">样本仅 5 期，仅作探索性参考</div>',
              ev.clientX, ev.clientY);
          }).on('mouseleave', () => K.Tip.hide());
      });

      g.append('text').attr('x', x0(p.name) + x0.bandwidth() / 2).attr('y', h + 20)
        .attr('text-anchor', 'middle').attr('class', 'axis-text')
        .attr('style', 'font-size:11px').text(p.name.split(' → ')[0]);
      g.append('text').attr('x', x0(p.name) + x0.bandwidth() / 2).attr('y', h + 33)
        .attr('text-anchor', 'middle').attr('class', 'axis-text')
        .attr('style', 'font-size:11px').text('→ ' + p.name.split(' → ')[1]);
    });

    // 柱顶数值
    pairs.forEach(p => {
      const cc = K.crossCorrelation(p.a, p.b, 1);
      cc.forEach(d => {
        const bx = x0(p.name) + x1(d.lag);
        const v = isNaN(d.r) ? 0 : d.r;
        const ty = v >= 0 ? y(v) - 5 : y(v) + 13;
        g.append('text').attr('x', bx + x1.bandwidth() / 2).attr('y', ty)
          .attr('text-anchor', 'middle')
          .attr('style', 'font-size:9.5px;font-family:var(--mono);fill:' +
            (Math.abs(v) > 0.7 ? p.color : C.ink4))
          .text(v.toFixed(2));
      });
    });

    g.append('text').attr('x', 0).attr('y', -10)
      .attr('class', 'anno-text').attr('style', 'font-size:10.5px')
      .text('每组三根柱：左=前者滞后1期，中=同期，右=前者领先1期');
  }

  /* ══════════════ 主图3：换挡轨迹 ══════════════ */
  function drawTrajectory() {
    const f = K.frame('chart-ch7-traj', { top: 28, right: 30, bottom: 42, left: 58 });
    if (!f) return;
    const { g, w, h } = f;

    const tech = techByYear();
    const chg = D.chargingYearly;
    const pts = D.marketYearly
      .filter(d => d.year >= 2021)
      .map(d => {
        const t = tech.find(x => x.year === d.year);
        const c = chg.find(x => x.year === d.year);
        return {
          year: d.year,
          pen: d.pen,
          tech: t ? t.range : null,
          charge: c ? c.total : null
        };
      })
      .filter(d => d.tech != null && d.charge != null);

    if (pts.length < 2) return;

    const x = d3.scaleLinear()
      .domain([d3.min(pts, d => d.pen) - 4, d3.max(pts, d => d.pen) + 5])
      .range([0, w]);
    const y = d3.scaleLinear()
      .domain([d3.min(pts, d => d.tech) - 30, d3.max(pts, d => d.tech) + 30])
      .range([h, 0]);
    const r = d3.scaleSqrt()
      .domain([0, d3.max(pts, d => d.charge)])
      .range([3, Math.min(w, h) / 7]);

    g.append('g').selectAll('line').data(y.ticks(5)).join('line')
      .attr('x1', 0).attr('x2', w).attr('y1', d => y(d)).attr('y2', d => y(d))
      .attr('class', 'grid-line');
    g.append('g').selectAll('line.vg').data(x.ticks(5)).join('line')
      .attr('class', 'grid-line').attr('y1', 0).attr('y2', h)
      .attr('x1', d => x(d)).attr('x2', d => x(d));
    g.append('g').selectAll('text').data(y.ticks(5)).join('text')
      .attr('x', -12).attr('y', d => y(d)).attr('dy', '0.32em')
      .attr('text-anchor', 'end').attr('class', 'axis-text').text(d => Math.round(d));
    g.append('g').selectAll('text.xa').data(x.ticks(5)).join('text')
      .attr('class', 'axis-text').attr('x', d => x(d)).attr('y', h + 21)
      .attr('text-anchor', 'middle').text(d => d.toFixed(0) + '%');

    g.append('text').attr('x', w).attr('y', h + 38).attr('text-anchor', 'end')
      .attr('class', 'axis-title').text('新能源市场渗透（中汽协口径）→');
    g.append('text').attr('transform', 'rotate(-90)').attr('x', 0).attr('y', -42)
      .attr('class', 'axis-title').text('产品技术成熟度（平均续航 km）→');

    // 轨迹线
    const line = d3.line().curve(d3.curveCatmullRom.alpha(0.5))
      .x(d => x(d.pen)).y(d => y(d.tech));
    g.append('path').datum(pts).attr('fill', 'none')
      .attr('stroke', C.ink3).attr('stroke-width', 1.6)
      .attr('stroke-dasharray', '4 3').attr('opacity', .6).attr('d', line);

    // 方向箭头（末段）
    const a = pts[pts.length - 2], b = pts[pts.length - 1];
    const ang = Math.atan2(y(b.tech) - y(a.tech), x(b.pen) - x(a.pen));
    g.append('path').attr('d', 'M -7,-4.5 L 5,0 L -7,4.5 Z')
      .attr('fill', C.ink3)
      .attr('transform', 'translate(' + x(b.pen) + ',' + y(b.tech) + ') rotate(' +
        (ang * 180 / Math.PI) + ')');

    // 点
    pts.forEach((d, i) => {
      const isLast = i === pts.length - 1;
      const gg = g.append('g').attr('transform',
        'translate(' + x(d.pen) + ',' + y(d.tech) + ')')
        .style('cursor', 'pointer');
      gg.append('circle').attr('r', r(d.charge))
        .attr('fill', isLast ? C.bev : C.bev)
        .attr('fill-opacity', isLast ? .28 : .14)
        .attr('stroke', C.bev).attr('stroke-width', isLast ? 2.2 : 1.4)
        .attr('stroke-opacity', isLast ? 1 : .6);
      gg.append('circle').attr('r', 3.2).attr('fill', C.bev);
      gg.append('text').attr('x', r(d.charge) + 7).attr('y', 4)
        .attr('style', 'font-size:11.5px;font-family:var(--mono);font-weight:' +
          (isLast ? 700 : 500) + ';fill:' + (isLast ? C.bev : C.ink2))
        .text(d.year);
      gg.on('mousemove', function (ev) {
        K.Tip.show('<div class="tip__t">' + d.year + ' 年</div>' +
          K.Tip.row('市场渗透', d.pen.toFixed(1) + '%') +
          K.Tip.row('平均续航', d.tech.toFixed(0) + ' km') +
          K.Tip.row('充电设施', d.charge.toFixed(1) + ' 万个') +
          '<div style="margin-top:5px;color:rgba(255,255,255,.6);font-size:11px">圆面积 = 充电设施规模</div>',
          ev.clientX, ev.clientY);
      }).on('mouseleave', () => K.Tip.hide());
    });

    // 起终点注释
    const p0 = pts[0], pN = pts[pts.length - 1];
    g.append('text').attr('x', x(p0.pen) - r(p0.charge) - 6).attr('y', y(p0.tech) - 14)
      .attr('text-anchor', 'end').attr('class', 'anno-text')
      .text('起点');
    g.append('text').attr('x', x(pN.pen) + r(pN.charge) + 8).attr('y', y(pN.tech) - 16)
      .attr('class', 'anno-text').attr('style', 'fill:' + C.bev + ';font-weight:600')
      .text('当前位置');
  }

  function init() {}
  function redraw() {
    drawHeat();
    drawLag();
    drawTrajectory();
  }

  window.SHIFT_PAGES = window.SHIFT_PAGES || {};
  window.SHIFT_PAGES.ch7 = { init, redraw };
})();
