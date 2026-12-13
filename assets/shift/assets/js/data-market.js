/* ===========================================================
   《换挡》中国新能源汽车十年市场重构图谱
   核心数据层
   -----------------------------------------------------------
   口径说明（全书统一，任何图表引用前请先读这里）：
   A. 中汽协口径：新能源汽车销量 / 汽车新车总销量。含商用车、含出口。
      这是 2015-2025 唯一连续可比的官方年度序列，用作渗透率主线。
   B. 乘联分会口径：新能源乘用车零售（或批发）/ 乘用车零售（批发）。
      仅国内、仅乘用车，数值高于 A。用于 2026 年延伸与结构分析。
   C. 两套口径不可直接拼接，本站所有图均单独标注来源口径。
   =========================================================== */

window.SHIFT = (function () {
  'use strict';

  /* ---------- 1. 市场总盘：年度序列（中汽协口径 A） ---------- */
  /* year, nev 新能源销量(万辆), total 汽车总销量(万辆),
     pen 渗透率%, bev/phev/erev 动力结构%(新能源内部),
     exportNev 新能源出口(万辆)                                  */
  const marketYearly = [
    { year: 2015, nev: 33.11,   total: 2459.76, pen: 1.35,  bev: 74.0, phev: 26.0, erev: 0.0,  exportNev: null },
    { year: 2016, nev: 50.70,   total: 2802.82, pen: 1.81,  bev: 75.0, phev: 25.0, erev: 0.0,  exportNev: null },
    { year: 2017, nev: 77.70,   total: 2887.89, pen: 2.69,  bev: 81.0, phev: 19.0, erev: 0.0,  exportNev: null },
    { year: 2018, nev: 125.62,  total: 2808.06, pen: 4.47,  bev: 78.0, phev: 22.0, erev: 0.0,  exportNev: null },
    { year: 2019, nev: 120.60,  total: 2576.90, pen: 4.68,  bev: 80.0, phev: 20.0, erev: 0.0,  exportNev: null },
    { year: 2020, nev: 136.73,  total: 2531.10, pen: 5.40,  bev: 81.6, phev: 18.4, erev: 0.0,  exportNev: null },
    { year: 2021, nev: 352.05,  total: 2627.50, pen: 13.40, bev: 81.3, phev: 17.4, erev: 1.3,  exportNev: 31.0 },
    { year: 2022, nev: 688.66,  total: 2686.40, pen: 25.64, bev: 76.6, phev: 20.6, erev: 2.8,  exportNev: 67.9 },
    { year: 2023, nev: 949.52,  total: 3009.40, pen: 31.55, bev: 69.0, phev: 23.0, erev: 8.0,  exportNev: 120.3 },
    { year: 2024, nev: 1286.59, total: 3143.60, pen: 40.92, bev: 66.0, phev: 25.0, erev: 9.0,  exportNev: 128.4 },
    { year: 2025, nev: 1649.00, total: 3440.00, pen: 47.94, bev: 63.0, phev: 27.0, erev: 10.0, exportNev: 261.5 }
  ];

  /* 国内销量口径（中汽协：新能源国内销量 / 汽车国内销量），仅关键年份可得 */
  const domesticPen = [
    { year: 2020, pen: null },
    { year: 2021, pen: null },
    { year: 2022, pen: null },
    { year: 2023, pen: null },
    { year: 2024, pen: null },
    { year: 2025, pen: 50.8 }
  ];

  /* ---------- 2. 2026 年月度（乘联分会口径 B） ---------- */
  /* 来源：中国汽车流通协会乘联分会 2026 年月度分析报告 */
  const marketMonthly2026 = [
    { month: '2026-01', retailNev: 59.6,  pen: 38.4, wholeNev: 88.9,  penW: 42.0, bevR: null,   phevR: null,  erevR: null,  expNev: 26.4 },
    { month: '2026-02', retailNev: 46.4,  pen: 41.9, wholeNev: 72.6,  penW: 44.6, bevR: null,   phevR: null,  erevR: null,  expNev: 24.8 },
    { month: '2026-03', retailNev: 84.8,  pen: 51.2, wholeNev: 112.4, penW: 52.8, bevR: null,   phevR: null,  erevR: null,  expNev: 34.5 },
    { month: '2026-04', retailNev: 82.7,  pen: 59.7, wholeNev: 113.5, penW: 58.9, bevR: 70.15,  phevR: 21.80, erevR: 9.31,  expNev: 37.2 },
    { month: '2026-05', retailNev: 102.1, pen: 62.9, wholeNev: 124.6, penW: 61.4, bevR: 67.10,  phevR: 10.00, erevR: 6.00,  expNev: 41.6 },
    { month: '2026-06', retailNev: 96.7,  pen: 62.8, wholeNev: 151.2, penW: 63.1, bevR: null,   phevR: null,  erevR: null,  expNev: 49.9 },
    { month: '2026-07', retailNev: 95.1,  pen: 65.1, wholeNev: 144.6, penW: 64.2, bevR: 68.00,  phevR: 23.00, erevR: 8.90,  expNev: 54.0 }
  ];

  /* 2026 年 7 月批发结构（权威锚点） */
  const mix2026 = {
    label: '2026年7月 新能源乘用车批发',
    bev: 66.2, phev: 26.8, erev: 6.9,
    bevVol: 95.8, phevVol: 38.7, erevVol: 10.0,
    penByCamp: [
      { camp: '自主品牌', pen: 73.6 },
      { camp: '豪华车',   pen: 57.1 },
      { camp: '主流合资', pen: 17.1 }
    ],
    retailPenByCamp: [
      { camp: '自主品牌', pen: 83.8 },
      { camp: '豪华车',   pen: 30.9 },
      { camp: '主流合资', pen: 13.7 }
    ],
    /* 2026年7月 纯电动分级别（占纯电份额） */
    classShare: [
      { cls: 'A00', share: 7,  vol: 6.5,  yoy: -50 },
      { cls: 'A0',  share: 32, vol: 31.1, yoy: 8.9 },
      { cls: 'A',   share: 24, vol: 23.1, yoy: null },
      { cls: 'B',   share: 31, vol: 29.9, yoy: 35 },
      { cls: 'C',   share: 6,  vol: null, yoy: null }
    ]
  };

  /* ---------- 3. 品牌阵营：新能源渗透率（乘联分会） ---------- */
  const campPenetration = [
    { year: 2021, 自主: 33.2, 豪华: 14.6, 主流合资: 3.0 },
    { year: 2022, 自主: 51.2, 豪华: 22.4, 主流合资: 4.9 },
    { year: 2023, 自主: 59.4, 豪华: 30.2, 主流合资: 6.4 },
    { year: 2024, 自主: 66.8, 豪华: 39.4, 主流合资: 8.1 },
    { year: 2025, 自主: 71.5, 豪华: 45.3, 主流合资: 11.2 },
    { year: 2026, 自主: 73.6, 豪华: 57.1, 主流合资: 17.1 }
  ];

  /* ---------- 4. 充电基础设施 ---------- */
  /* 公共桩 / 私人桩 保有量，单位：万个（2025年起官方口径改为"枪"） */
  const charging = [
    { month: '2024-12', pub: 357.9, dc: 164.3, ac: 193.6, priv: 923.9, ratio: null },
    { month: '2025-01', pub: 376.0, dc: 171.4, ac: 204.6, priv: null,  ratio: 2.0 },
    { month: '2025-02', pub: 383.2, dc: 175.8, ac: 207.4, priv: null,  ratio: 2.3 },
    { month: '2025-03', pub: 390.0, dc: 178.5, ac: 211.4, priv: null,  ratio: 2.6 },
    { month: '2025-04', pub: 399.2, dc: 183.4, ac: 215.7, priv: null,  ratio: 2.8 },
    { month: '2025-05', pub: 408.3, dc: 189.5, ac: 218.7, priv: null,  ratio: 3.0 },
    { month: '2025-06', pub: 414.0, dc: null,  ac: null,  priv: null,  ratio: 1.8 },
    { month: '2025-07', pub: 420.2, dc: null,  ac: null,  priv: null,  ratio: 1.8 },
    { month: '2025-08', pub: 431.6, dc: null,  ac: null,  priv: null,  ratio: 1.8 },
    { month: '2025-09', pub: 447.6, dc: null,  ac: null,  priv: null,  ratio: 1.8 },
    { month: '2025-10', pub: 453.3, dc: null,  ac: null,  priv: null,  ratio: 1.9 },
    { month: '2025-11', pub: 462.5, dc: null,  ac: null,  priv: null,  ratio: 2.0 },
    { month: '2025-12', pub: 471.7, dc: 226.0, ac: 245.7, priv: 1537.5, ratio: 1.9 },
    { month: '2026-02', pub: 483.4, dc: null,  ac: null,  priv: 1617.6, ratio: 1.2 },
    { month: '2026-04', pub: 490.7, dc: null,  ac: null,  priv: null,  ratio: 1.8 },
    { month: '2026-05', pub: 495.1, dc: null,  ac: null,  priv: null,  ratio: 1.9 },
    { month: '2026-06', pub: 500.9, dc: null,  ac: null,  priv: 1804.8, ratio: 1.9 }
  ];

  /* ---------- 4b. 充电设施年度序列（用于增长指数对比） ---------- */
  /* public 公共桩保有量(万)，total 充电设施总量含私人(万)，单位 2025 年起为"万个(枪)" */
  const chargingYearly = [
    { year: 2021, pub: 114.7, total: 261.7 },
    { year: 2022, pub: 179.7, total: 521.0 },
    { year: 2023, pub: 272.6, total: 859.6 },
    { year: 2024, pub: 357.9, total: 1281.8 },
    { year: 2025, pub: 471.7, total: 2009.2 }
  ];

  /* 充电基础设施总量里程碑 */
  const chargingTotals = [
    { label: '2024年末', total: 1281.8, pub: 357.9, priv: 923.9 },
    { label: '2025年末', total: 2009.2, pub: 471.7, priv: 1537.5 },
    { label: '2026年2月', total: 2101.0, pub: 483.4, priv: 1617.6 },
    { label: '2026年6月', total: 2305.7, pub: 500.9, priv: 1804.8 }
  ];

  /* 省级 TOP10（2026年6月，中国充电联盟成员上报） */
  const chargingProvince = [
    { province: '广东', pub: 85.1, ac: 54.9, dc: 30.2 },
    { province: '浙江', pub: 48.7, ac: 29.5, dc: 19.2 },
    { province: '江苏', pub: 43.9, ac: 24.7, dc: 19.2 },
    { province: '山东', pub: 31.8, ac: 12.7, dc: 19.2 },
    { province: '上海', pub: 31.8, ac: 22.3, dc: 9.5 },
    { province: '福建', pub: 29.3, ac: 19.6, dc: 9.8 },
    { province: '河南', pub: 26.3, ac: 11.6, dc: 14.7 },
    { province: '安徽', pub: 23.4, ac: 15.3, dc: 8.1 },
    { province: '四川', pub: 22.3, ac: 9.1,  dc: 13.1 },
    { province: '湖北', pub: 21.1, ac: 12.8, dc: 8.3 }
  ];

  /* TOP10 占全国比重（不同月份口径） */
  const provinceConcentration = [
    { label: '2026年2月', share: 65.8 },
    { label: '2026年6月', share: 66.4 }
  ];

  /* ---------- 5. 产业事件表 ---------- */
  const events = [
    { date: '2015-01', type: 'policy', name: '免征购置税落地', desc: '新能源汽车免征车辆购置税政策全面实施，与财政补贴形成组合拳。' },
    { date: '2016-09', type: 'policy', name: '骗补核查与补贴调整', desc: '财政部通报新能源汽车骗补核查结果，补贴门槛与技术指标全面收紧。' },
    { date: '2017-09', type: 'policy', name: '双积分政策发布', desc: '《乘用车企业平均燃料消耗量与新能源汽车积分并行管理办法》出台，以制度替代纯补贴驱动。' },
    { date: '2018-06', type: 'policy', name: '补贴大幅退坡', desc: '续航里程门槛提高，低续航车型补贴取消，倒逼产品技术升级。' },
    { date: '2019-03', type: 'policy', name: '地补取消', desc: '地方购车补贴取消，国补退坡约 50%，行业首次进入"断奶"调整期。' },
    { date: '2020-01', type: 'market', name: '特斯拉国产交付', desc: '国产 Model 3 开始交付，鲶鱼效应推动中国新能源车产品定义与价格体系重构。' },
    { date: '2020-07', type: 'market', name: '宏光 MINI EV 上市', desc: '低价代步纯电车型打开下沉市场，A00 级迅速成为新能源最大单一细分。' },
    { date: '2021-01', type: 'tech',   name: 'DM-i 超级混动量产', desc: '比亚迪 DM-i 量产装车，插混以接近燃油车的价格进入主流家轿市场。' },
    { date: '2022-06', type: 'market', name: '增程高端化', desc: '理想 L9 上市，增程路线从"过渡方案"升级为高端家庭用车主流选择。' },
    { date: '2022-12', type: 'policy', name: '国补正式退出', desc: '延续 13 年的新能源汽车购置补贴终止，政策驱动让位于市场驱动。' },
    { date: '2023-01', type: 'market', name: '价格战开启', desc: '特斯拉降价引发全行业跟进，新能源与燃油车正面价格竞争。' },
    { date: '2023-06', type: 'policy', name: '购置税减免接力', desc: '新能源汽车购置税减免政策延续，接棒退出后的购置补贴。' },
    { date: '2024-04', type: 'policy', name: '以旧换新', desc: '汽车以旧换新补贴政策实施，存量燃油车置换成为新能源增量重要来源。' },
    { date: '2024-03', type: 'market', name: '科技跨界入局', desc: '小米 SU7 上市，科技公司以消费电子方法论切入整车制造。' },
    { date: '2025-12', type: 'policy', name: '购置税减免退坡', desc: '自 2026 年起新能源汽车购置税由全免调整为减半征收。' },
    { date: '2026-07', type: 'policy', name: '安全新国标落地', desc: '新能源汽车安全新国标正式实施，低端车型短期出清，行业技术门槛抬升。' }
  ];

  /* ---------- 5b. 全球新能源/电动化渗透率（IEA Global EV Outlook 2026） ----------
     口径：BEV + PHEV + FCEV 占轻型车新车销量比例（%）。2025 为全球机构估计。
     用途：把中国放进全球坐标系，说明"中国换挡"不是孤立现象。 */
  const globalShare = [
    { year: 2020, china: 6,  europe: 10, us: 2,  world: 4  },
    { year: 2021, china: 16, europe: 18, us: 5,  world: 9  },
    { year: 2022, china: 29, europe: 23, us: 8,  world: 15 },
    { year: 2023, china: 38, europe: 24, us: 10, world: 18 },
    { year: 2024, china: 48, europe: 27, us: 10, world: 21 },
    { year: 2025, china: 53, europe: 27, us: 10, world: 25 }
  ];

  /* ---------- 5c. 动力电池包成本（BloombergNEF 年度调查，体积加权均价 $/kWh） ----------
     新能源成本曲线的核心锚点：2015→2025 十年降幅约 73%（$400→$108）。
     行业常引用的"下降 90%"是自 2010 年（约 $1,200/kWh）起算的口径，本站序列始于 2015，故不用该数。
     2026 为机构预测。 */
  const batteryCost = [
    { year: 2015, pack: 400 },
    { year: 2017, pack: 288 },
    { year: 2019, pack: 176 },
    { year: 2020, pack: 140 },
    { year: 2021, pack: 132 },
    { year: 2022, pack: 151 },   // 锂镍涨价，唯一反弹年
    { year: 2023, pack: 139 },
    { year: 2024, pack: 115 },
    { year: 2025, pack: 108 },
    { year: 2026, pack: 95, forecast: true }
  ];
  const batteryChem = {
    year: 2025,
    lfp: 81,        // LFP 全行业平均 pack 价格 ($/kWh)
    nmc: 128,       // NMC 全行业平均 pack 价格 ($/kWh)
    chinaPack: 84,  // 中国制造成本全球最低
    note: 'LFP 较 NMC 低约 37%；中国制造成本较欧美低 44%-56%'
  };

  /* ---------- 5d. 中国新能源汽车出口（中汽协口径） ----------
     nev 新能源出口(万辆)，total 汽车总出口(万辆)，share 新能源占汽车出口比重(%) */
  const exportsAx = [
    { year: 2020, nev: 7.0,   total: 108.0,  share: 7.0 },
    { year: 2021, nev: 31.0,  total: 200.0,  share: 15.5 },
    { year: 2022, nev: 67.9,  total: 310.0,  share: 22.0 },
    { year: 2023, nev: 120.3, total: 491.0,  share: 24.5 },
    { year: 2024, nev: 128.4, total: 585.9,  share: 21.9 },
    { year: 2025, nev: 261.5, total: 709.8,  share: 36.8 }
  ];

  /* ---------- 5e. 智能驾驶渗透率（中汽协 / 盖世汽车研究院） ----------
     L2 组合辅助驾驶、NOA 领航辅助、城市 NOA 占乘用车新车比重(%) */
  const adas = [
    { period: '2023',  l2: 35.0,  noa: 8.0,  cityNoa: 3.0  },
    { period: '2024',  l2: 55.0,  noa: 18.0, cityNoa: 9.5  },
    { period: '2025',  l2: 66.1,  noa: 30.0, cityNoa: 15.1 },
    { period: '2026H1', l2: 70.5, noa: 34.2, cityNoa: 20.9 }
  ];

  /* ---------- 5f. 超充功率跃迁（行业公开数据汇总） ----------
     平均公共桩功率 + 主流超充桩峰值功率演进(kW) + 兆瓦级里程碑 */
  const chargePower = {
    avgPublicKw: 46.53,          // 公共充电桩平均功率 2025 年底 (kW)
    mwStations: 1.2,             // 超快充站点（万座）截至 2026-03
    envelope: [                  // 主流超充桩峰值功率演进
      { year: 2019, kw: 120 },
      { year: 2021, kw: 360 },
      { year: 2023, kw: 600 },
      { year: 2024, kw: 800 },
      { year: 2025, kw: 1500 }
    ],
    milestones: [
      { year: 2023, label: '600kW 液冷超充规模化', kw: 600 },
      { year: 2025, label: '比亚迪 1MW / 极氪 1.3MW / 华为 1.5MW', kw: 1500 }
    ]
  };

  /* ---------- 6. 元信息 ---------- */
  const meta = {
    title: '换挡',
    subtitle: '中国新能源汽车十年市场重构图谱',
    range: '2015 - 2026',
    dims: ['市场', '技术', '价格', '品牌', '补能'],
    colors: {
      bev:  '#2E6BE6',
      phev: '#E8843C',
      erev: '#7B5EA7',
      ice:  '#9AA3AD'
    },
    /* 电耗推算：真实电耗 ≈ 电池容量/续航×100 × K，K 取 43 款真实样本中位数 */
    ecFactor: 1.0928
  };

  return {
    meta: meta,
    marketYearly: marketYearly,
    domesticPen: domesticPen,
    marketMonthly2026: marketMonthly2026,
    mix2026: mix2026,
    campPenetration: campPenetration,
    charging: charging,
    chargingYearly: chargingYearly,
    chargingTotals: chargingTotals,
    chargingProvince: chargingProvince,
    provinceConcentration: provinceConcentration,
    globalShare: globalShare,
    batteryCost: batteryCost,
    batteryChem: batteryChem,
    exportsAx: exportsAx,
    adas: adas,
    chargePower: chargePower,
    events: events
  };
})();
