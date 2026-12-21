const island=(()=>{
 const T=THREE,canvas=$('#world'),info=$('#explore'),labels=[...document.querySelectorAll('.gate')],star=$('#star')
 const spots=[[0,1.85,-7.23],[-9.08,1.06,-2.13],[9.08,1.06,-2.13],[-7.37,.04,6.51],[7.37,.04,6.51]].map(p=>new T.Vector3(...p))
 const angles=[0,.23,-.23,.16,-.16]
 let life,world,planet,visitor,pose,haze,shadow,snowPath,renderer,focus=-1,touring=false,width,height,then=0,dirty=true
 const camera=new T.PerspectiveCamera(23,1,.09,320),scene=new T.Scene(),ray=new T.Raycaster()
 const center=new T.Vector3(0,0.74,0),goal=center.clone(),v=new T.Vector3()
 const pointers=new Map()
 let yaw=0,pitch=.426,zoom=1,az=yaw,el=pitch,scale=zoom
 const clamp=T.MathUtils.clamp
 let fullRatio,moveRatio,visibleHall=-2
 function resize(){
  width=canvas.clientWidth;height=canvas.clientHeight
  camera.aspect=width/height
  camera.updateProjectionMatrix()
  fullRatio=clamp(devicePixelRatio,1.2,1.8)
  moveRatio=width*height*fullRatio**2>2400000?Math.sqrt(1800000/(width*height)):fullRatio
  dirty=true
 }
 let portrait=false
 const plaza=center.clone()
 function zoomBy(f,x,y){
  if(f>1&&focus<0&&!portrait&&x!==undefined){
   const r=canvas.getBoundingClientRect()
   v.copy(visitor.position);v.y=1.37;v.project(camera)
   const radius=Math.max(28,1.6*zoom*Math.min(height/20.4,width/31.8))
   portrait=v.z<1&&Math.hypot(x-r.left-width*(1+v.x)/2,y-r.top-height*(1-v.y)/2)<radius
  }
  scale=clamp(scale*f,.64,portrait&&width>height?5.5:6.5)
  if(portrait){
   v.copy(visitor.position);v.y=1.235
   goal.lerpVectors(plaza,v,T.MathUtils.smoothstep(scale,1,2.75))
   if(scale<=1)portrait=false
  }
  dirty=true
 }
 function reset(){
  portrait=false;touring=false;focus=-1;goal.copy(plaza);az=0;el=.426;scale=1
  yaw= Math.atan2(Math.sin(yaw),Math.cos(yaw))
  info.hidden=true;home.classList.remove('inside')
  dirty=true
 }
 function visit(i,tour=false,step=0){
  if(!world){if(!tour)project(hallItems(i)[0].id);return}
  portrait=false;focus=i;touring=tour
  goal.copy(spots[i]);goal.y+=tour?.32:1.19
  az=angles[i]+(tour?step===0?-.25:.22:.086)
  yaw=az+Math.atan2(Math.sin(yaw-az),Math.cos(yaw-az))
  el=tour?.165:.149
  scale=(i===0?2.32:2.69)*(width/height>2?.8:1)
  home.classList.add('inside')
  if(tour){info.hidden=true;return}
  if(i===3)stage.prepareMing()
  const [name,en,symbol]=halls[i]
  info.innerHTML=`<div><button id="back" aria-label="返回全景">${icon('ChevronLeft')} 全景</button><b>${icon(symbol)} ${name}</b><button id="next">下一馆 ${icon('ChevronRight')}</button></div><div class="stops">${hallItems(i).map((p,j)=>`<button data-id="${p.id}"><small>${j?'0'+(j+1):'推荐'}</small>${p.name}</button>`).join('')}</div>`
  info.hidden=false
  info.insertAdjacentHTML('beforeend','<small class="art-tip">点展屏放大画面　·　点展品查看项目</small>')
  $('#back').onclick=reset;$('#next').onclick=()=>visit((i+1)%5)
 }
 function projectLabels(){
  if(home.classList.contains('inside')||home.classList.contains('clean'))return
  const sizes=labels.map(b=>[b.offsetWidth,b.offsetHeight])
  const rects=[]
  labels.forEach((b,i)=>{
   v.copy(spots[i]);v.y+=[5.9,4.88,4.99,4.83,4.32][i]
   v.project(camera)
   const [w,h]=sizes[i]
   const x=clamp((1+v.x)*width/2,w/2+4,width-w/2-4)
   let y=(1-v.y)*height/2
   for(const r of rects)if(Math.abs(x-r.x)<w&&Math.abs(y-r.y)<h+5)y=r.y+h+6
   rects.push({x,y})
   b.style.translate=x+'px '+y+'px'
   b.style.visibility=v.z>1||Math.abs(v.x)>1.04||y<6||y>height*.86?'hidden':''
  })
  v.set(0,2.29,1.76).project(camera)
  star.style.translate=(1+v.x)*width/2+'px '+(1-v.y)*height/2+'px'
 }
 function pick(e){
  const r=canvas.getBoundingClientRect()
  ray.setFromCamera(new T.Vector2((e.clientX-r.left)/width*2-1,1-(e.clientY-r.top)/height*2),camera)
  const hits=ray.intersectObjects(world.children.filter(o=>o.visible&&!o.name.startsWith('Winter')),true)
  const hit=hits.find(h=>!['Glass','Flow'].includes(h.object.material.name))
  let o=hit?.object
  const file=life.artwork(o?.material.name)
  if(focus>=0&&file){showArt(file);return}
  while(o&&o.parent!==world)o=o.parent
  const match=o?.name.match(/^(?:Hall|Garden|Cliffs)([0-4])/)
  if(match){
   const i=+match[1]
   if(focus===i){
    const hit=o.name.split('_')[1]
    const id=({makeup:'flower',desktop:'pro',orbit:'gallery',holo:'skill'})[hit]||hit
    project(projects[id]?id:hallItems(i)[0].id)
   }
   else visit(i)
  }else if(['Orrery','Plaza','Visitor'].includes(o?.name))page('about')
  else if(focus>=0)reset()
 }
 function controls(){
  $('#zoomIn').onclick=()=>zoomBy(1.24)
  $('#zoomOut').onclick=()=>zoomBy(1/1.24)
  $('#reset').onclick=reset
  $('#names').onclick=()=>{home.classList.toggle('clean');dirty=true}
  canvas.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(-clamp(e.deltaY,-130,130)*.0017),e.clientX,e.clientY)}
  let moved=0
  const gap=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
  canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId)
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
   moved=pointers.size>1?8:0
  }
  canvas.onpointermove=e=>{
   const p=pointers.get(e.pointerId)
   if(!p)return
   const g=pointers.size===2?gap():0,dx=e.clientX-p.x,dy=e.clientY-p.y
   p.x=e.clientX;p.y=e.clientY;moved+=Math.abs(dx)+Math.abs(dy)
   if(g){
    const [a,b]=pointers.values()
    zoomBy(gap()/g,(a.x+b.x)/2,(a.y+b.y)/2)
   }
   else if(e.shiftKey||e.buttons===2){
    portrait=false
    const f=30/width/scale
    goal.x-=f*(dx*Math.cos(az)+dy*Math.sin(az))
    goal.z-=f*(-dx*Math.sin(az)+dy*Math.cos(az))
    goal.x=clamp(goal.x,-12,12);goal.z=clamp(goal.z,-10,11)
   }else{
    az-=dx*.006;el=clamp(el+dy*.005,-.23,1.51)
   }
  }
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerup=e=>{pointers.delete(e.pointerId);if(moved<6&&!touring)pick(e)}
  canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
  window.addEventListener('keydown',e=>{
   if(panel.open||photo.open||touring)return
   if(e.key==='Escape')reset()
  })
 }
 function draw(t){
  requestAnimationFrame(draw)
  if(!world||panel.open||photo.open||document.hidden)return
  const dt=Math.min(.08,(t-then)*.001)
  const active=Math.abs(az-yaw)+Math.abs(el-pitch)+Math.abs(zoom-scale)+center.distanceTo(goal)>.0003
  // Reduce fill cost only while the camera moves. Restore detail even if the hall stops animating.
  const ratio=active?moveRatio:fullRatio
  const resizeBuffer=canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio)
  if(!active&&!dirty&&!resizeBuffer&&(dt<.029||focus>=0&&life.idle(t*.001)))return
  if(resizeBuffer)renderer.setDrawingBufferSize(width,height,ratio)
  const moved=active||dirty
  then=t;dirty=false
  const f=1-Math.exp(-dt*10)
  yaw+=(az-yaw)*f;pitch+=(el-pitch)*f;zoom+=(scale-zoom)*f
  center.lerp(goal,f)
  const distance=Math.max(20.4,31.8/camera.aspect)/(.4069*zoom)
  camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(distance).add(center)
  camera.lookAt(center);camera.updateMatrixWorld()
  planet.rotation.y=t*.00024
  const isolated=focus>=0&&zoom>1.58
  const hall=isolated?focus:-1
  if(hall!==visibleHall){
   for(const obj of world.children){
    if(obj.name.startsWith('Winter'))continue
    const match=obj.name.match(/^(Hall|Cliffs|Garden)([0-4])/)
    obj.visible=!isolated||!!(match&&+match[2]===focus)
   }
   visibleHall=hall
   haze.visible=!isolated
  }
  life.update(t*.001,hall)
  if(!isolated){
   shadow.position.y=snowPath.visible?Math.max(.009,snowPath.position.y+.054):.009
   pose(t*.001,portrait)
  }
  if(moved)projectLabels()
  renderer.render(scene,camera)
 }
 function atmosphere(){
  haze=new T.Group()
  scene.add(haze)
  const paper=document.createElement('canvas')
  paper.width=paper.height=128
  const ctx=paper.getContext('2d'),r=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [i,a] of [[0,1],[.18,.89],[.42,.54],[.74,.15],[1,0]])r.addColorStop(i,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=r;ctx.fillRect(0,0,128,128)
  const tex=new T.CanvasTexture(paper)
  snowPath=world.getObjectByName('WinterPark')
  shadow=new T.Mesh(new T.PlaneGeometry(1.32,.98),new T.MeshBasicMaterial({map:tex,color:0x462438,transparent:true,depthWrite:false,opacity:.49}))
  shadow.rotation.x=-Math.PI/2
  shadow.position.set(visitor.position.x,.009,visitor.position.z)
  shadow.renderOrder=1
  haze.add(shadow)
  function mist(x,y,z,w,h,c,opacity,glow=false){
   const s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,color:c,opacity,toneMapped:false,blending:glow?T.AdditiveBlending:T.NormalBlending}))
   s.position.set(x,y,z);s.scale.set(w,h,1)
   haze.add(s)
  }
  for(let i=0;i<96;i++){
   const a=i*2.4,r=10.4+4.6*Math.sin(i*51.2)
   mist(r*Math.sin(a),-4.39+.63*Math.cos(a*4),r*Math.cos(a),8+2*Math.sin(i),3.7,i%3?0xffe7f0:0xb6b6ef,.55)
  }
  mist(0,2.39,2.7,5.4,4.6,0xffb14f,.42,true)
  for(const s of [-1,1]){
   for(const [x,y,z] of [[2.4,1.86,-2.4],[6.4,.1,11.4],[9.55,1.13,2.76]])mist(x*s,y-1.82,z,2.8,5.5,0xabe7ff,.33,true)
   for(const j of [2,7,12,17])mist(s*(1.17+.013*(j-8)**2),1.03,4.16+j*.425,1.29,1.29,0xffb14a,.64,true)
  }
  spots.forEach((o,i)=>{
   for(const s of [-1,1]){
    const r=i===0?4.45:i<3?3.91:3.73
    mist(o.x+s*r*Math.sin(.91),o.y+.92,o.z+r*Math.cos(.91),1.64,1.64,0xffbd61,.58,true)
   }
  })
 }
 async function start(){
  const bundle=new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='assets/world.js?v=render1'
   script.onload=resolve
   script.onerror=reject
   document.head.append(script)
  })
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  renderer.outputEncoding=T.sRGBEncoding
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.89
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const sun=new T.DirectionalLight(0xffdfba,.89)
  sun.position.set(12,18,9);sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.024;sun.shadow.bias=-.00016
  Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:.1,far:55})
  const rim=new T.DirectionalLight(0xffbbcb,.5)
  rim.position.set(-6,6,-10)
  scene.add(new T.HemisphereLight(0xffeffc,0xcabbef,.61),sun,rim)
  await bundle
  const bundleData=window.islandGLB
  delete window.islandGLB
  world=await decodeScene(bundleData)
  scene.add(world)
  planet=world.getObjectByName('Orrery')
  visitor=world.getObjectByName('Visitor')
  pose=animateVisitor(T,visitor)
  atmosphere()
  world.traverse(m=>{
   if(!m.isMesh)return
   const mat=m.material
   if(mat.map){
    mat.map.anisotropy=renderer.capabilities.getMaxAnisotropy()
    mat.map.minFilter=T.LinearMipmapNearestFilter
   }
   if(mat.name.startsWith('Exhibit')){
    m.material=new T.MeshBasicMaterial({name:mat.name,map:mat.map,toneMapped:false})
    return
   }
   m.castShadow=!mat.transparent&&!/Light|Flow|Neon|Amber/.test(mat.name)
   m.receiveShadow=!mat.transparent
   if(mat.transparent){mat.depthWrite=false;mat.side=T.DoubleSide}
  })
  visitor.traverse(o=>o.castShadow=false)
  life=islandLife(T,scene,world,sun,rim,renderer,spots)
  renderer.shadowMap.needsUpdate=true
  controls();new ResizeObserver(resize).observe(canvas);resize()
  draw(performance.now())
  $('#loading').remove();home.classList.add('loaded');dirty=true
 }
 window.addEventListener('DOMContentLoaded',()=>start().catch(err=>{
  console.error(err)
  $('#loading').textContent='无法启动 3D 场景，请启用浏览器硬件加速。可从岗位导览查看作品。'
 }))
 function exhibitModel(p){
  if(!world||p.id==='ming')return null
  const name=p.id==='flower'?'Hall0_makeup':'Hall'+p.hall+'_'+p.id
  return world.getObjectByName(name)?.clone()
 }
 return {reset,visit,exhibitModel,artwork:name=>life?.artwork(name)}
})()

// The visitor stays on the promenade. Alternate planted feet while turning to greet the viewer.
function animateVisitor(T,root){
 const node=name=>root.getObjectByName(name)
 const head=node('Head'),eyes=node('Eyes'),blink=node('Blink'),skirt=node('Skirts'),hair=node('Tresses')
 const sides=['L','R'].map((id,i)=>({
  sign:i*2-1,arm:node('Sleeve'+id),elbow:node('Forearm'+id),
  hand:node('Hand'+id),boot:node('Boot'+id),tail:node('Tail'+id)
 }))
 const {sin,cos,PI}=Math,{smoothstep,clamp}=T.MathUtils
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let elapsed=0,last,phase=0,closeUp=false
 return (now,portrait)=>{
  const dt=last===undefined||reduced.matches?0:Math.min(now-last,.35)
  elapsed+=dt
  last=now
  if(portrait&&!closeUp&&phase>6.85)phase=0
  closeUp=portrait
  phase=reduced.matches?0:(phase+dt)%19
  const t=reduced.matches?0:elapsed
  const greet=(start,end,delay=0)=>smoothstep(phase,start+delay,end+delay)-smoothstep(phase,5.3+delay,6.85+delay)
  const turn=greet(.72,2.26),wave=smoothstep(phase,2,2.67)-smoothstep(phase,4.4,5.16)
  const lead=greet(.72,2.26,-.17)-turn,swing=sin(phase*8)*wave
  const step=7*clamp((phase-.72)/1.54,0,1)-7*clamp((phase-5.3)/1.55,0,1)
  const angle=2.97*turn
  root.rotation.y=angle
  root.position.y=.008*(1-cos(t*2.4))+.012*sin(PI*step)**2
  head.rotation.set(.055+.22*turn+.035*sin(2*t)+.055*swing,.18*turn+1.9*lead+.19*sin(t*1.35)*(1-wave),.046*sin(t*1.9)-.117*wave,'YXZ')
  const closed=Math.min(Math.abs(phase-3.67),Math.abs(phase-4.01),Math.abs(t%4.74-1.35))<.078
  eyes.visible=!closed;blink.visible=closed
  blink.scale.setScalar(1)
  skirt.rotation.y=-1.47*lead+.052*sin(t*1.9)
  skirt.rotation.z=.032*sin(t*2.38)+.14*lead
  hair.rotation.y=-1.3*lead+.055*sin(t*1.65)
  hair.rotation.z=.046*sin(2.38*t-.45)
  for(const {sign:s,arm,elbow,hand,boot,tail} of sides){
   const lift=s>0?wave:0
   arm.rotation.z=s*(.13+.05*sin(2.3*t+s)+.33*Math.abs(lead)+.95*lift+.052*swing*lift)
   arm.rotation.x=.074*cos(t*2.38+s)+.23*lift
   arm.rotation.y=.36*lift
   elbow.rotation.z=1.59*lift+.21*swing*lift
   hand.rotation.z=.31*swing*lift
   tail.rotation.z=.08*sin(t*2.38+s*.63)+.53*lead
   tail.rotation.x=-.044-.037*sin(t*2.38-.4)
   const i=Math.min(6,Math.floor(step)),u=step-i
   const moving=(i%2===0)===(s>0)
   const planted=moving?Math.max(0,i-1)+(i===0||i===6?1:2)*smoothstep(u,0,1):i
   const twist=2.97*smoothstep(planted,0,6)-angle
   boot.rotation.y=twist-s*.095
   boot.position.set(.125*s*cos(twist),.81-root.position.y+(moving?.089*sin(PI*u)**2:0),-.125*s*sin(twist))
  }
 }
}
