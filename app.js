const $=s=>document.querySelector(s)
const panel=$('#panel'),content=$('#content'),photo=$('#photo'),home=$('#home')
const icon=name=>`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" viewBox="0 0 24 24">${icons[name]}</svg>`
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i))
$('#gates').innerHTML=halls.map(([name,en,symbol],i)=>`<button class="gate" data-focus="${i}">${icon(symbol)}<span>${name}</span></button>`).join('')
const pool=Object.values(projects)
const hallItems=i=>pool.filter(p=>p.hall===i)
const email='<a class="action" href="mailto:2649149387@qq.com">'+icon('Mail')+'2649149387@qq.com</a>'
const info='<b>长江大学　计算机科学与技术</b><p>本科　2024.09 — 2028.06<br>GPA 3.94 / 5.0　专业前 10%　CET-6</p>'
const gallery=files=>files.length?`<div class="gallery">${files.map((file,i)=>`<button class="thumb" data-img="${file}" aria-label="查看作品图 ${i+1}"><img loading="lazy" decoding="async" fetchpriority="low" src="assets/previews/${file}.webp" alt="作品截图 ${i+1}">${icon('ZoomIn')}</button>`).join('')}</div>`:''
const row=(p,sub)=>`<button data-id="${p.id}" class="row">${icon(halls[p.hall][2])}<span><b>${p.name}</b><small>${sub||p.question}</small></span>${icon('ChevronRight')}</button>`
const cert=a=>`<button class="row accolade" data-img="${a[3]}"><img src="assets/thumbs/${a[3]}.webp" alt="获奖证书"><span>${a[1]}<small>${a[0]}　查看证书</small></span><strong>${icon("Trophy")} ${a[2]}</strong></button>`
const reports=p=>p.evidence.map(file=>`<button class="action" data-img="${file}">${icon('FileText')} 报告 · 第 ${file.match(/\d+/)[0]} 页</button>`).join('')
const external=p=>p.links.map(([title,url])=>`<a href="${url}" class="action primary" target="_blank" rel="noopener noreferrer">${title} ${icon('ArrowUpRight')}</a>`).join('')
let origin='',route=0
const directory=[
  ['resume','个人简历','FileText','island-preview'],['about','关于我','UserRound','plate-6'],
  ['cases','代表案例','Compass','plate-0'],['routes','岗位导览','Route','plate-2'],
  ['awards','荣誉成长','Trophy','plate-5'],['proof','证据库','Files','plate-1'],
  ['future','工作期待','Telescope','plate-4']
]
const plate=file=>`<img class="plate" src="assets/${file}.webp" alt="">`
function show(title,en,body,exhibit){
  stage.stop()
  const current=directory.find(d=>d[0]===origin)
  const list=exhibit?exhibit.items:directory.map(([key,label,symbol])=>`<button data-page="${key}" class="${key===origin?'active':''}">${icon(symbol)}${label}</button>`).join('')
  const metadata=exhibit?exhibit.meta:`${icon(current[2])} 个人作品集 <i></i> ${current[1]}`
  panel.classList.toggle('wide',!!exhibit)
  content.innerHTML=`<aside class="studio">
    <div class="mast"><small>${en}</small><h2 id="heading">${title}</h2></div>
    <div class="orbit">${exhibit?exhibit.art:plate(current[3])}</div>
    <div class="listing"><div class="index-title">${exhibit?exhibit.label:'探索寻境'}<i></i>${exhibit?exhibit.counter:'SEEKVERSE'}</div>
    <div id="items" aria-label="${exhibit?exhibit.label:'作品集目录'}">${list}</div></div>
  </aside>
  <div class="paper"><div class="top">
    ${exhibit&&current?`<button class="return" data-page="${origin}" aria-label="返回">${icon('ChevronLeft')}${current[1]}</button>`:''}
    <div class="metadata">${metadata}</div>
    <button aria-label="关闭展馆" class="round" data-close>${icon('X')}</button>
  </div>
  ${exhibit?`<article>${body}</article>`:`<div class="scroll">${body}</div>`}
  </div>`
  content.scrollTop=0
  panel.setAttribute('aria-labelledby','heading')
  if(!panel.open)panel.showModal()
  $('#items .active').scrollIntoView({block:'nearest',inline:'center'})
  $('[data-close]').focus({preventScroll:true})
}
const profile=`<div class="byline"><img src="assets/face.jpeg" alt="何思源"><div><h1>何思源</h1>${info}</div></div>`
const highlights=[
 ['auto','把产品参数翻译成顾客能体验的差异','我把 50 余款新能源 SUV 的配置按需求分类，再对照 20 余个门店案例，提出试驾体验和交付服务建议。'],
 ['snacks','判断一家新店能否带来新客流','我参与单店盈利测算和湖北分区研究。武汉成熟商圈要先看老店是否被分流，县域则要先算商圈容量和加盟商回本周期。'],
 ['pro','判断优惠券能否带来额外订单','我带队比较不同客群的发券效果。在模拟数据中，购买过 3 至 5 次的用户转化率相差 12.34 个百分点，购买 9 次及以上的用户仅相差 2.66 个百分点。'],
 ['shop','把诊断方法做成店长能用的工具','我带队设计经营诊断原型。系统根据订单表里的字段决定能查到哪一步，再给出目标顾客、预算和店员行动清单。']
]
const cases=highlights.map(([id,title,summary],i)=>`<button class="case-row" data-id="${id}"><img src="assets/case-${id}.webp" alt=""><span><small>0${i+1}　/　${projects[id].name}</small><b>${title}</b>${summary}</span>${icon('ChevronRight')}</button>`).join('')
const guide=`<h3>${icon("Bot")}　向导机器人</h3><p>想查哪段经历？输入项目名、行业或技能，在本地档案中检索。</p><div class="tabs"><button data-query="经营">经营分析</button><button data-query="实习">企业实习</button><button data-query="Agent">智能体经历</button></div><input type="text" id="ask" placeholder="例如　门店、SQL、实习" aria-label="搜索经历"><div id="matches"></div>`
function archive(p){
  const pages=[...p.evidence,...p.images]
  return `<h3>${p.name}</h3>${p.id==='snacks'?p.awards.map(cert).join(''):''}
    <div class="sheets">${pages.map((file,i)=>{
      const label=i<p.evidence.length?'报告 · 第 '+file.match(/\d+/)[0]+' 页':'作品图 '+(i-p.evidence.length+1)
      return `<button data-img="${file}"><img loading="lazy" src="assets/thumbs/${file}.webp" alt=""><span>${label} ${icon('ZoomIn')}</span></button>`
    }).join('')}</div>${external(p)}`
}
function page(key){
  origin=key
  if(key==='about')show('关于何思源','How I work',`${profile}
  <h1>如果一家店销售额下滑，我会先查什么？</h1>
  <p>我希望自己的工作能直接帮到一线同事。拿到一张销售报表，我会先向店员了解最近发生了什么，再用数据缩小排查范围。最后，和负责执行的人商量先试哪一步、用什么结果判断有没有用。</p>
  <h3>先问一线，顾客在哪一步犹豫？</h3>
  <p>在汽车咨询实习中，我一边做车型对比，一边梳理门店接待、试驾和交付案例。参数表能告诉我两款车差在哪里，门店案例让我继续追问，顾客在试驾时有没有机会感受到这个差异？</p>
  ${row(projects.auto,'看我怎样把 50 余款车的配置整理成竞品分析和服务建议')}
  <h3>再拆数字，找到值得优先处理的环节</h3>
  <p>在电商项目里，新客占比只有 8.9%，订单取消率也达到 19.8%。如果只看销售总额，很容易直接建议多投广告。我把用户分层和订单状态分开分析，分别提出老客召回与取消原因排查方案。</p>
  ${row(projects.commerce,'看我如何区分取消订单的金额和实际可挽回的收入')}
  <h3>把判断写成别人能接着做的步骤</h3>
  <p>做店长 AI 副驾时，我把这套问题写进了产品。比如看到营业额下降，先看订单量和客单价。有商品明细，再追到单品。缺少成本数据，就告诉店长还要补什么，避免把销售额当成利润。</p>
  ${row(projects.shop,'查看产品原型、诊断规则和营销方案')}${email}`)
  if(key==='routes')show('岗位匹配导览','Choose a route',`<p>选择招聘方向，按推荐顺序浏览项目。进入项目后，可在岗位路线中切换到下一站。</p><div class="tabs">${routes.map(([name],i)=>`<button class="${i===route?'active':''}" data-route="${i}">${name}</button>`).join('')}</div>${routes[route][1].map((id,i)=>row(projects[id],`0${i+1}　${halls[projects[id].hall][0]}　·　${projects[id].tags.join(' / ')}`)).join('')}${guide}`)
  if(key==='awards')show('荣誉成长长廊','Awards & milestones',`<p>选择奖项查看证书原件。团队比赛按作品获奖等级展示。</p>${[...awards].sort((a,b)=>b[0].localeCompare(a[0])).map(cert).join('')}
  <h3>实践历程</h3><p>2024.09　进入长江大学计算机科学与技术专业学习。</p><p>2026.06 — 08　在上海杰兰路参与新能源 SUV 竞品分析。</p><p>2026 年　带队完成珀莱雅建模项目与店长 AI 副驾，参与赔伴的用户需求研究和路演设计。</p>${row(projects.hack)}`)
  if(key==='future')show('工作期待','What I want to work on',`<h1>我想跟完一次业务改进的全过程</h1>
  <p>在汽车咨询实习中，我做过竞品数据库、门店案例分析和策略建议。下一步，我想参与建议落地后的工作，和一线同事一起试、看结果、再调整。</p>
  <h3>我能先接手的工作</h3>
  <p>接到一个市场或经营问题，我能整理竞品和一线反馈，核对数据口径，找出值得优先验证的原因。对经常重复的分析，我可以做成看板或 AI 工具，让业务同事也能自己查。</p>
  <h3>我想怎样跟进结果</h3>
  <p>以订单取消为例，我会先通过客服记录和订单状态区分缺货、重复下单和支付中断。若主要问题是支付中断，就选一组订单试行提醒，和未提醒的一组比较最终支付率，同时记录投诉和退款。结果合适再扩大范围。</p>
  <h3>我看重的工作环境</h3><p>能接触顾客和一线同事，能看到执行后的数据，也有机会对自己的建议负责。行业可以不同，我希望把一项具体业务做深。</p>
  ${email}<button class="action" data-page="routes">查看岗位匹配导览 ${icon('ArrowRight')}</button>`)
  if(key==='resume')show('个人简历','Experience & selected work',`${profile}
  <div class="statement"><b>我擅长查清业务问题出在哪一步，再和团队判断先改什么。</b>
  <p>做汽车调研时，我把车型差异和顾客的试驾体验联系起来。做零售分析时，我从订单里找出转化流失的环节，再把排查步骤做成经营看板和店长能操作的 AI 助手。</p></div>
  <h3>实习经历</h3><p><strong>上海杰兰路信息科技有限公司</strong> <span class="dates">2026.06 — 2026.08</span></p>
  <p>汽车行业商业数据分析助理</p>
  <button class="row job" data-id="auto">${icon('ChartNoAxesCombined')}<span>建立车型数据库，交付竞品对比和门店服务建议<small>50 余款新能源 SUV　·　10 余个配置维度　·　20 余个门店案例</small></span>${icon('ChevronRight')}</button>
  <h3>代表项目</h3>
  ${row(projects.snacks,'全国总决赛一等奖 · 参与单店盈利测算，按商圈密度和消费潜力提出湖北分区经营建议。')}
  ${row(projects.pro,'项目队长 · 在模拟数据中比较发券与不发券的转化差异，识别值得优先试投的人群，并联动备货预测。')}
  ${row(projects.shop,'项目队长 · 设计三种数据接入方式，将指标计算、异常排查和营销执行步骤做成可体验的网页原型。')}
  ${row(projects.commerce,'分析 5,486 名用户，区分流失预警与已流失人群，用 Power BI 追踪取消率、复购率和用户结构。')}
  <h3>工作方法与工具</h3>
  <p><strong>业务调研</strong>　竞品比较、顾客旅程、单店盈利测算和区域市场分析。</p>
  <p><strong>数据分析</strong>　用 Excel、SQL 和 Python 清洗与关联数据，做用户分层、转化分析和投放评估。</p>
  <p><strong>交付工具</strong>　用 Power BI 和 HTML 展示关键指标，设计 AI 助手的输入要求、执行步骤和复核规则。</p>
  <h3>联系方式与荣誉</h3>${email}<button class="action" data-page="awards">查看竞赛证书 ${icon('Trophy')}</button>`)
  if(key==='cases')show('代表案例','Selected work',`<h1>从顾客选车到店长促销</h1><p>我通常从一线的具体问题入手，用数据判断先解决哪一个，再把建议写进服务流程、经营方案或产品原型。</p>${cases}`)
  if(key==='proof')show('项目证据库','Project archive',`<div class="tabs"><button data-page="awards">${icon('Trophy')} 证书原件</button><button data-id="ming">${icon('Rotate3d')} 游戏模型</button></div>
    ${pool.filter(p=>p.evidence.length||p.images.length).map(archive).join('')}`)
}
function widget(id){
  if(id==='skill')return `<h3>Data Quality Reviewer · 数据质量复核</h3>
    <p>每行输入一笔订单编号和金额，以逗号分隔。标记缺失值、重复编号与无效金额，负数留给人工复核。原始行会保留在本页。</p>
    <textarea rows="5" aria-label="示例订单" id="orders">A001,129.90
A002,89
A002,89
A003,
A004,-35</textarea>
    <button class="action primary" data-run>运行检查</button><pre id="output" aria-live="polite"></pre>`
  if(id==='bi')return `<h3>六平台样本 · 品类比较</h3><select aria-label="平台" id="platform">${['全部平台',...Object.keys(sales)].map(n=>'<option>'+n+'</option>').join('')}</select>
    <select aria-label="比较指标" id="measure"><option>消费金额</option><option>记录数</option></select><div id="chart"></div>`
  if(id==='gallery')return `<h3>Before & After · 信息层级</h3><div class="compare">
    <div>鸣鸣很忙流通商业模式研究<br>企业的营收从 2022 年的 42.9 亿元增长到 2024 年的 393.4 亿元，同期毛利率仍维持在 7.5% 至 7.6% 之间。下一步需要关注单店经营效率。</div>
    <div><b>营收扩张，毛利率为何持平？</b><span>42.9 亿 → 393.4 亿　营收</span><span>7.5% — 7.6%　毛利率</span><small>鸣鸣很忙　2022 — 2024　/　下一步看单店效率</small></div></div>
    <input type="range" aria-label="前后对比" value="65" id="compare"><small class="note">向左看原始段落，向右看提炼后的展示页。</small>`
  return ''
}
function checkOrders(){
  const rows=$('#orders').value.trim().split(/\r?\n/),seen=new Set(),issues=[]
  rows.forEach((line,i)=>{
    const fields=line.split(/[,，]/).map(v=>v.trim()),[id,money]=fields,err=[]
    if(fields.length!==2)err.push('应有两列')
    if(!id)err.push('缺少编号')
    else if(seen.has(id))err.push('重复编号')
    else seen.add(id)
    if(!money)err.push('缺少金额')
    else if(!/^-?\d+(\.\d{1,2})?$/.test(money)||!Number.isFinite(+money))err.push('金额格式无效')
    else if(+money<0)err.push('负数，请核对退款')
    if(err.length)issues.push('第 '+(i+1)+' 行　'+err.join('、'))
  })
  $('#output').textContent='检查 '+rows.length+' 行，需复核 '+issues.length+' 行\n'+issues.join('\n')
}
function chart(){
  const k=$('#measure').selectedIndex?0:1,totals={}
  for(const [platform,data] of Object.entries(sales)){
    if($('#platform').selectedIndex&&platform!==$('#platform').value)continue
    for(const [cat,values] of Object.entries(data))totals[cat]=(totals[cat]||0)+values[k]
  }
  const sorted=Object.entries(totals).sort((a,b)=>b[1]-a[1])
  $('#chart').innerHTML=sorted.map(([cat,v])=>`<div class="bar">${cat}<i style="width:${100*v/sorted[0][1]}%"></i><span>${k?'¥'+(v/100).toLocaleString('zh-CN'):v+' 条'}</span></div>`).join('')
}
const briefs={
 snacks:['湖北市场 · 分区经营建议','下一家店，先看商圈条件',[['武汉成熟城区','先看老店复购和单位面积销售额'],['襄阳、宜昌','结合品类升级，评估新店选址'],['县域市场','先算客群容量和加盟商回本周期']],'snacks58.jpg'],
 shop:['产品规则 · 门店诊断','订单表能回答哪些问题？',[['有订单号与金额','拆分订单量和客单价的变化'],['有商品明细','找出销量变化较大的单品'],['缺少成本数据','提示补充成本，暂不计算利润']],'shop8.jpg'],
 commerce:['电商样本 · 用户分层','三类顾客，三种跟进方式',[['759 名高价值用户','跟踪复购，设计会员权益'],['615 名预警用户','排查购买间隔拉长的原因'],['924 名流失用户','分组测试召回方案']],'orders-1.png'],
 mobility:['模拟调度 · 网格分类节选','哪里需要提前补车？',[['168 个核心需求网格','按高峰需求提前补车'],['136 个潮汐网格','结合早晚流向安排调度'],['100 个低需求网格','控制闲置车辆数量']],'mobility9.jpg'],
 math:['运筹优化 · 路线约束','限行时怎样完成配送？',[['先看时段','优先派新能源车进入限行区'],['再看运力','必要时把燃油车任务延到 16 点后'],['临时改址','保留已完成任务，局部调整后续路线']],'math1.jpg'],
 esg:['统计建模 · 实证研究','技术投入的效果受什么影响？',[['企业内部','考察数字化基础和研发投入'],['企业之间','检验影响能否扩散到周边地区'],['行业之间','比较不同污染强度下的转型压力']],'esg2.jpg'],
 taobao:['行为分析 · 路径示例','没加购，是否意味着流失？',[['浏览 → 加购 → 购买','沿常规路径成交'],['浏览 → 购买','跳过加购，仍然成交'],['浏览 → 加购','需要继续观察后续购买行为']]],
 skill:['订单复核 · 规则演示','哪些行需要人工核对？',[['同一编号出现两次','保留两行，提示重复'],['金额缺失','返回行号，提醒补录'],['金额为负','标记为待核对的退款记录']]],
 hack:['黑客松 · 两次产品实践','从谁的任务开始演示？',[['店长 AI 副驾','从销售异常追查到次日的经营动作'],['赔伴','从理赔材料追溯到条款和计算依据']]],
 campus:['校园社区 · 运营实践','一次互助怎样发生？',[['用户拓展','让有需求的同学找到频道'],['内容策划','按需求组织资源和互助信息'],['活动组织','让成员有机会提问、回应和分享']]]
}
function caseVisual(p){
  if(p.id==='pro'){
    const rows=[['0–2 次',3.24],['3–5 次',12.34],['6–8 次',7.84],['9 次及以上',2.66]]
    return `<div class="brief"><small>模拟测试集　/　历史购买次数</small><h2>哪组顾客对发券更敏感？</h2>
    <p>发券组与对照组的转化率差（百分点）</p>
    ${rows.map(([n,value])=>`<div class="delta"><span>${n}</span><i style="width:${value/12.34*100}%"></i><b>${value}</b></div>`).join('')}
    <button data-img="pro17.jpg">查看原报告 · 表 3-6 ${icon('ZoomIn')}</button></div>`
  }
  if(briefs[p.id]){
    const [sub,title,rows,file]=briefs[p.id]
    return `<div class="brief"><small>${sub}</small><h2>${title}</h2>${rows.map(([label,value])=>`<div class="detail"><b>${label}</b><span>${value}</span></div>`).join('')}
    ${file?`<button data-img="${file}">查看项目原页 ${icon('ZoomIn')}</button>`:''}</div>`
  }
  const image=p.id==='bi'?'categories.png':p.images[0]
  return `<button class="showcase" data-img="${image}"><img decoding="async" src="assets/previews/${image}.webp" alt="${p.name}"><span>${icon('ZoomIn')} ${p.id==='bi'?'六平台样本对比 · 独立演示':'放大查看作品'}</span></button>`
}
function project(id){
  const p=projects[id],h=halls[p.hall]
  const guided=origin==='routes'&&routes[route][1].includes(id)
  const items=guided?routes[route][1].map(k=>projects[k]):hallItems(p.hall)
  const related={snacks:'pro',auto:'shift',commerce:'bi',bi:'commerce',hack:'shop',flower:'pro',pro:'flower'}
  const model=['auto','flower','ming'].includes(id)
  const art=model?`<button class="action art-link" hidden>${icon('ZoomIn')} 看大图</button><div id="viewport" aria-label="可拖动旋转的三维展品"></div><div class="hint">${icon('Rotate3d')} 拖动旋转 / 滚轮或双指缩放</div>`:plate("plate-"+p.hall)
  const step=highlights.find(([key])=>key===id)
  const question=step?step[1]:p.question
  const coverShown=id==='ming'||(!model&&!briefs[id]&&id!=='pro'&&id!=='bi')
  const actions=external(p)+(id==='snacks'?`<button class="prize" data-img="snacks-national.jpg">${icon('Trophy')} 全国总决赛一等奖 <span>查看证书</span>${icon('ArrowUpRight')}</button>`:'')
  show(h[0],h[1],`
   <h1>${p.name}</h1>
   ${actions?`<div class="actions">${actions}</div>`:''}
   <div class="lead"><b>${question}</b><p>${p.role}</p></div>
   ${p.metrics.length?`<div class="metrics">${p.metrics.map(m=>{
     const [value,label]=m.split('｜')
     return `<div><b>${value.replace(/([一-龥]+)/g,'<span>$1</span>')}</b><small class="note">${label}</small></div>`
   }).join('')}</div>`:''}
   ${id==='ming'?`<h3>第二章 · 京师烟火　实机截图</h3>
    <div class="gallery"><button class="thumb gameplay" data-img="${p.images[0]}" aria-label="放大查看京师烟火实机截图"><img width="1440" height="776" fetchpriority="high" decoding="async" src="assets/previews/${p.images[0]}.webp" alt="红衣角色站在京师街市，前方是灯楼，两侧是瓷器铺和染坊">${icon('ZoomIn')}</button></div>`:''}
   ${step?`<h3>${p.question}</h3><p>${p.background}</p>`:''}
   <h3>${p.status==='在研'?'研究设计':'分析与取舍'}</h3><p>${step?'':p.background}${p.method}</p>
   ${model?'':caseVisual(p)}
   <h3>${p.status==='在研'?'研究进度':'项目产出'}</h3><p>${p.result}</p>
   <p class="source">${p.source}</p>
   ${reports(p)}${p.id==='snacks'?'':p.awards.map(cert).join('')}${widget(id)}${gallery(coverShown?p.images.slice(1):p.images)}
   <h3>我的复盘</h3><p>${p.review}</p>
   <div class="tags">${p.tags.map(t=>'<span class="tag">'+t+'</span>').join('')}</div>
   ${related[id]?'<h3>关联作品</h3>'+row(projects[related[id]]):''}${p.hall===2?guide:''}`,{
    art,label:guided?'岗位路线':'展馆项目',
    counter:`0${items.indexOf(p)+1}　/　0${items.length}`,
    meta:`${icon(h[2])} ${p.industry}${p.time?`<i></i>${p.time}`:''}<span class="status">${p.status}</span>`,
    items:items.map((q,i)=>`<button class="${q===p?'active':''}" data-id="${q.id}"><small>0${i+1}</small><span>${q.name.replace(/ · (.*)/,'<span> · $1</span>')}</span>${icon('ChevronRight')}</button>`).join('')
  })
  if(model)stage.open(p)
  if(id==='skill')checkOrders()
  if(id==='bi')chart()
}
document.addEventListener('input',e=>{
  if(e.target.id==='ask'){
    const terms=e.target.value.toLowerCase().match(/[a-z0-9]+|[\u4e00-\u9fa5]{2}/g)||[]
    const matches=pool.filter(p=>terms.some(t=>[p.name,p.industry,...p.tags,p.method,p.role].join(' ').toLowerCase().includes(t)))
    $('#matches').innerHTML=!e.target.value?'':matches.length?matches.slice(0,5).map(p=>row(p,p.role)).join(''):'暂无匹配记录，请试试项目名或技能关键词。'
  }
  if(e.target.id==='compare')$('.compare div+div').style.clipPath='inset(0 '+(100-e.target.value)+'% 0 0)'
})
document.addEventListener('change',e=>{if(['platform','measure'].includes(e.target.id))chart()})
const itinerary=[
 ['auto','理解一线需求','我把 50 余款车的参数和 20 余个门店案例放在一起看，找出不同顾客在试驾和交付环节最值得体验的产品差异。'],
 ['snacks','判断市场机会','在湖北开店，武汉成熟商圈要看新店是否分走老店客流，县域要看客群能否支撑回本。我参与了单店测算和分区建议，团队获全国总决赛一等奖。'],
 ['commerce','定位经营损失','5,486 名用户的样本里，取消订单约占 19.8%。我用订单漏斗定位损失，再把需要预警的顾客和已流失的顾客分开，设计不同的跟进办法。'],
 ['pro','选择投放对象','在竞赛模拟数据中，购买 3 至 5 次人群的发券组与对照组转化率相差 12.34 个百分点，超过高频老客。这是我会优先测试的人群。'],
 ['shop','让一线用得上分析','我带队把诊断顺序做进网页。店长能从销售额变化查到订单量和客单价，再根据已有字段追查单品，生成营销行动清单。'],
 ['bi','让团队复查结果','我把订单取消、复购和用户结构放进看板，便于运营同事跟进变化。项目页还可以切换平台和指标，比较六个平台样本里的品类结构。']
]
let elapsed,tick,last,paused,step
function endTour(){
  clearInterval(tick)
  $('#tour')?.remove()
  home.classList.remove('touring')
  island.reset()
}
function updateTour(){
  const now=performance.now()
  if(!paused)elapsed+=now-last
  last=now
  if(elapsed>=90000){endTour();return}
  const index=Math.floor(elapsed/15000)
  if(index!==step){
    step=index
    const [id,focus,story]=itinerary[step],p=projects[id]
    island.visit(p.hall,true,step)
    $('#tour').innerHTML=`<progress max="90000"></progress><div class="eyebrow" style="color:#ffdeac">0${index+1} / 06　${focus}　<span id="remaining"></span></div><h2>${p.name}</h2><p>${story}</p>
    <div class="controls"><button data-step="-1" class="round" aria-label="上一站">${icon('ChevronLeft')}</button><button class="round" data-pause aria-label="${paused?'继续':'暂停'}">${icon(paused?'Play':'Pause')}</button><button class="round" data-step="1" aria-label="下一站">${icon('ChevronRight')}</button><button data-end>退出</button><button class="action" data-id="${p.id}">查看项目 ${icon('ArrowRight')}</button></div>`
  }
  $('#tour progress').value=elapsed
  $('#remaining').textContent='剩余 '+Math.ceil((90000-elapsed)/1000)+' 秒'
}
panel.addEventListener('close',()=>{stage.stop();origin=''})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#tour'))endTour()})
function showArt(file,preview){
  const full=new Image()
  full.alt='项目原始材料'
  const first=preview?.naturalWidth?new Image():full
  if(first!==full){
    first.alt=preview.alt
    first.src=preview.currentSrc
    full.onload=()=>{
      full.className=first.className
      first.replaceWith(full)
    }
  }
  photo.querySelector('img').replaceWith(first)
  full.src='assets/'+file
  photo.showModal();photo.scrollTo(0,0)
}
document.addEventListener('click',e=>{
  if(e.target===photo.querySelector('img')){e.target.classList.toggle('full');return}
  if(e.target===panel||e.target===photo){e.target.close();return}
  const button=e.target.closest('button')
  if(!button)return
  const d=button.dataset
  if('close'in d)panel.close()
  if('hide'in d)photo.close()
  if(d.img)showArt(d.img,button.querySelector('img'))
  if(d.query){$('#ask').value=d.query;$('#ask').dispatchEvent(new Event('input',{bubbles:true}));$('#ask').scrollIntoView({block:'center'})}
  if(d.page)page(d.page)
  if(d.route!=null){route=+d.route;page('routes')}
  if(d.focus!=null)island.visit(+d.focus)
  if(d.id){if($('#tour'))endTour();project(d.id)}
  if('run'in d)checkOrders()
  if('tour'in d){
    home.classList.add('touring')
    home.insertAdjacentHTML('beforeend','<section id="tour"></section>')
    elapsed=0;step=-1;paused=false;last=performance.now();updateTour();tick=setInterval(updateTour,100)
  }
  if('end'in d)endTour()
  if('pause'in d){paused=!paused;button.innerHTML=icon(paused?'Play':'Pause');button.setAttribute('aria-label',paused?'继续':'暂停')}
  if(d.step){elapsed=Math.max(0,(step+Number(d.step))*15000);updateTour()}
})
