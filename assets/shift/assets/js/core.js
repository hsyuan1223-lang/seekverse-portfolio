/* ============================================================
   core.js · 共享内核
   颜色 / 格式化 / 绘图基元 / 统计算法
   ============================================================ */

(function () {
  'use strict';

  const C = window.SHIFT.meta.colors;

  /* ---------- 颜色 ---------- */
  const Colors = {
    bev: C.bev, phev: C.phev, erev: C.erev, ice: C.ice,
    BEV: C.bev, PHEV: C.phev, EREV: C.erev, ICE: C.ice,
    accent: '#2E6BE6',
    ink: '#16191D', ink2: '#454C57', ink3: '#737C88', ink4: '#9AA3AD',
    line: '#E3E6EA', lineStrong: '#CFD4DA', lineFaint: '#EDEFF2',
    grid: '#EDEFF2',
    power: { BEV: C.bev, PHEV: C.phev, EREV: C.erev, ICE: C.ice },
    soft: { BEV: '#E8EFFC', PHEV: '#FDEEE2', EREV: '#F0EAF7', ICE: '#EEF0F3' },
    label: { BEV: '纯电 BEV', PHEV: '插混 PHEV', EREV: '增程 EREV', ICE: '燃油 ICE' }
  };

  /* 价格带配色：由低到高，冷到暖，与动力色区分开 */
  const BandColors = {
    '10万以下': '#B8C4D0',
    '10-20万':  '#5B9BD5',
    '20-30万':  '#2E6BE6',
    '30-40万':  '#7B5EA7',
    '40万以上': '#3E4C68'
  };
  const BandOrder = ['10万以下', '10-20万', '20-30万', '30-40万', '40万以上'];

  /* ---------- 格式化 ---------- */
  const fmt = {
    n1: v => (v == null ? '—' : (Math.round(v * 10) / 10).toFixed(1)),
    n2: v => (v == null ? '—' : (Math.round(v * 100) / 100).toFixed(2)),
    int: v => (v == null ? '—' : Math.round(v).toLocaleString('en-US')),
    pct: v => (v == null ? '—' : (Math.round(v * 10) / 10).toFixed(1) + '%'),
    sign: v => (v == null ? '—' : (v > 0 ? '+' : '') + (Math.round(v * 10) / 10).toFixed(1))
  };

  /* ---------- Tooltip ---------- */
  const tipEl = () => document.getElementById('tip');

  const Tip = {
    show(html, x, y) {
      const t = tipEl();
      t.innerHTML = html;
      t.classList.add('is-on');
      // 先渲染再量宽度，避免边缘溢出
      const w = t.offsetWidth, h = t.offsetHeight;
      let px = x, py = y - 12;
      if (px - w / 2 < 8) px = w / 2 + 8;
      if (px + w / 2 > window.innerWidth - 8) px = window.innerWidth - w / 2 - 8;
      if (py - h < 8) py = y + h + 20;
      t.style.left = px + 'px';
      t.style.top = py + 'px';
    },
    move(x, y) {
      const t = tipEl();
      if (!t.classList.contains('is-on')) return;
      const w = t.offsetWidth, h = t.offsetHeight;
      let px = x, py = y - 12;
      if (px - w / 2 < 8) px = w / 2 + 8;
      if (px + w / 2 > window.innerWidth - 8) px = window.innerWidth - w / 2 - 8;
      if (py - h < 8) py = y + h + 20;
      t.style.left = px + 'px';
      t.style.top = py + 'px';
    },
    hide() { tipEl().classList.remove('is-on'); },
    row(k, v, color) {
      return '<div class="tip__r"><span>' +
        (color ? '<i class="tip__sw" style="background:' + color + '"></i>' : '') +
        k + '</span><b>' + v + '</b></div>';
    }
  };

  /* ---------- SVG 基元 ---------- */
  function svgSel(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (!el) return null;
    return d3.select(el);
  }

  /** 建立带边距的绘图区，返回 {svg, g, w, h}（w/h 为内容区尺寸） */
  function frame(id, margin) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const W = rect.width || 640;
    const H = parseFloat(el.style.height) || el.getAttribute('height') || rect.height || 320;
    const m = Object.assign({ top: 18, right: 18, bottom: 32, left: 44 }, margin || {});
    const svg = d3.select(el);
    svg.selectAll('*').remove();
    svg.attr('viewBox', '0 0 ' + W + ' ' + H).attr('width', W).attr('height', H);
    const g = svg.append('g').attr('transform', 'translate(' + m.left + ',' + m.top + ')');
    return { svg, g, w: W - m.left - m.right, h: H - m.top - m.bottom, W, H, m };
  }

  /* ---------- 滚动揭示 ---------- */
  function observeReveal(selector) {
    const els = document.querySelectorAll(selector || '.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach(e => e.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    els.forEach(e => io.observe(e));
  }

  /* ============================================================
     统计算法
     ============================================================ */

  /**
   * 变点检测：把长度为 n 的序列切成 k 段，使段内离差平方和之和最小。
   * 用动态规划求全局最优，不是贪心。
   * @returns {Array} 每段的起止索引 [{start, end, mean}]
   */
  function segmentSeries(y, k) {
    const n = y.length;
    k = Math.max(1, Math.min(k, n));
    // 前缀和，O(1) 求任意区间 SSE
    const pre = new Array(n + 1).fill(0), pre2 = new Array(n + 1).fill(0);
    for (let i = 0; i < n; i++) {
      pre[i + 1] = pre[i] + y[i];
      pre2[i + 1] = pre2[i] + y[i] * y[i];
    }
    const sse = (i, j) => {           // 区间 [i, j)
      const len = j - i;
      if (len <= 0) return 0;
      const s = pre[j] - pre[i], s2 = pre2[j] - pre2[i];
      return s2 - (s * s) / len;
    };
    const INF = Infinity;
    // dp[p][i] = 前 i 个点切成 p 段的最小代价
    const dp = [], cut = [];
    for (let p = 0; p <= k; p++) {
      dp.push(new Array(n + 1).fill(INF));
      cut.push(new Array(n + 1).fill(-1));
    }
    dp[0][0] = 0;
    for (let p = 1; p <= k; p++) {
      for (let i = p; i <= n; i++) {
        for (let j = p - 1; j < i; j++) {
          const cost = dp[p - 1][j] + sse(j, i);
          if (cost < dp[p][i]) { dp[p][i] = cost; cut[p][i] = j; }
        }
      }
    }
    // 回溯
    const segs = [];
    let i = n;
    for (let p = k; p >= 1; p--) {
      const j = cut[p][i];
      segs.unshift({ start: j, end: i - 1 });
      i = j;
    }
    segs.forEach(s => {
      let s2 = 0;
      for (let t = s.start; t <= s.end; t++) s2 += y[t];
      s.mean = s2 / (s.end - s.start + 1);
    });
    return segs.filter(s => s.end >= s.start);
  }

  /**
   * 用拐点准则自动选段数：不断增加 k，直到边际改善不再显著。
   */
  function autoSegments(y, maxK) {
    maxK = maxK || 5;
    const n = y.length;
    const costs = [];
    for (let k = 1; k <= Math.min(maxK, n); k++) {
      const segs = segmentSeries(y, k);
      costs.push(segs.reduce((a, s) => {
        let ss = 0;
        for (let t = s.start; t <= s.end; t++) ss += (y[t] - s.mean) ** 2;
        return a + ss;
      }, 0));
    }
    // 取使收益递减最明显的 k（肘部）
    let best = 2, bestGain = -1;
    for (let k = 2; k < costs.length; k++) {
      const gain = (costs[k - 2] - costs[k - 1]) / (costs[k - 1] + 1e-9);
      if (gain > bestGain) { bestGain = gain; best = k; }
    }
    return segmentSeries(y, Math.max(best, 3));
  }

  /**
   * 帕累托前沿：在 (x 越大越好, y 越小越好) 的意义下，
   * 找出无法被其他点同时超越的点集。
   * @param {Array} pts [{x, y, ...}]
   */
  function paretoFrontier(pts) {
    const sorted = pts.slice().sort((a, b) => b.x - a.x || a.y - b.y);
    const front = [];
    let bestY = Infinity;
    for (const p of sorted) {
      if (p.y < bestY) { front.push(p); bestY = p.y; }
    }
    // 前沿需按 x 升序以便连线
    return front.sort((a, b) => a.x - b.x);
  }

  /**
   * 互相关：返回不同滞后阶数下的皮尔逊相关系数。
   * @param {Array} a 前序变量
   * @param {Array} b 后序变量
   * @param {Number} maxLag
   * @returns [{lag, r}]，lag > 0 表示 a 领先 b
   */
  function crossCorrelation(a, b, maxLag) {
    const n = Math.min(a.length, b.length);
    maxLag = Math.min(maxLag || 2, Math.floor(n / 2) - 1);
    const mean = v => v.reduce((s, x) => s + x, 0) / v.length;
    const out = [];
    for (let lag = -maxLag; lag <= maxLag; lag++) {
      const xs = [], ys = [];
      for (let i = 0; i < n; i++) {
        const j = i + lag;
        if (j >= 0 && j < n) { xs.push(a[i]); ys.push(b[j]); }
      }
      if (xs.length < 3) continue;
      const mx = mean(xs), my = mean(ys);
      let num = 0, dx = 0, dy = 0;
      for (let i = 0; i < xs.length; i++) {
        num += (xs[i] - mx) * (ys[i] - my);
        dx += (xs[i] - mx) ** 2;
        dy += (ys[i] - my) ** 2;
      }
      const r = (dx && dy) ? num / Math.sqrt(dx * dy) : 0;
      out.push({ lag: lag, r: r });
    }
    return out;
  }

  /** 皮尔逊相关 */
  function corr(a, b) {
    const n = Math.min(a.length, b.length);
    if (n < 3) return 0;
    const x = a.slice(0, n), y = b.slice(0, n);
    const mx = x.reduce((s, v) => s + v, 0) / n;
    const my = y.reduce((s, v) => s + v, 0) / n;
    let num = 0, dx = 0, dy = 0;
    for (let i = 0; i < n; i++) {
      num += (x[i] - mx) * (y[i] - my);
      dx += (x[i] - mx) ** 2;
      dy += (y[i] - my) ** 2;
    }
    return (dx && dy) ? num / Math.sqrt(dx * dy) : 0;
  }

  /** 行内 z 分数标准化 */
  function zscore(arr) {
    const v = arr.filter(x => x != null);
    if (!v.length) return arr.map(() => 0);
    const m = v.reduce((s, x) => s + x, 0) / v.length;
    const sd = Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / v.length);
    if (!sd) return arr.map(() => 0);
    return arr.map(x => (x == null ? null : (x - m) / sd));
  }

  /** 线性插值补缺（用于充电月度序列中的空档） */
  function fillGaps(arr, key) {
    const out = arr.map(d => Object.assign({}, d));
    for (let i = 0; i < out.length; i++) {
      if (out[i][key] != null) continue;
      let prev = -1, next = -1;
      for (let j = i - 1; j >= 0; j--) if (out[j][key] != null) { prev = j; break; }
      for (let j = i + 1; j < out.length; j++) if (out[j][key] != null) { next = j; break; }
      if (prev >= 0 && next >= 0) {
        const t = (i - prev) / (next - prev);
        out[i][key] = out[prev][key] + t * (out[next][key] - out[prev][key]);
        out[i][key + '_imputed'] = true;
      }
    }
    return out;
  }

  /** 图例渲染 */
  function renderLegend(containerId, items) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = items.map(it =>
      '<span class="legend__item"><i class="legend__sw" style="background:' + it.color + '"></i>' + it.label + '</span>'
    ).join('');
  }

  /** 防抖 */
  function debounce(fn, ms) {
    let t;
    return function () {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, arguments), ms || 120);
    };
  }

  /** 简化数字（用于轴标签） */
  function shortNum(v) {
    if (v == null) return '';
    if (Math.abs(v) >= 10000) return (v / 10000).toFixed(1) + '万';
    if (Math.abs(v) >= 1000) return (v / 1000).toFixed(1) + 'k';
    return String(Math.round(v * 10) / 10);
  }

  window.SHIFT_CORE = {
    Colors, BandColors, BandOrder, fmt, Tip,
    svgSel, frame, observeReveal,
    segmentSeries, autoSegments, paretoFrontier, crossCorrelation, corr, zscore, fillGaps,
    renderLegend, debounce, shortNum
  };
})();
