// The island and the Ming exhibits share the same compressed, offline-capable format.
async function decodeScene(data){
  let raw
  if(Uint8Array.fromBase64)raw=Uint8Array.fromBase64(data)
  else{
    const decoded=atob(data)
    raw=new Uint8Array(decoded.length)
    for(let i=0;i<decoded.length;i++)raw[i]=decoded.charCodeAt(i)
  }
  const ab=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  return new Promise((ok,fail)=>new THREE.GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(ab,'',g=>ok(g.scene),fail))
}

// A single renderer is reused as the visitor moves between galleries.
const stage=(()=>{
  const T=THREE,cream=0xfff4e1,gold=0xf4bb68,ink=0x353252,pink=0xf49093,lilac=0xb29cde,blue=0x76cfea
  let dirty,renderer,scene,camera,stand,item,host,frame,observer,loadModels,turn,tilt,distance
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  function add(parent,geometry,color,x,y,z){
    const obj=new T.Mesh(geometry,new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),roughness:.39,metalness:color===gold?.46:.09}))
    obj.position.set(x,y,z)
    obj.castShadow=obj.receiveShadow=true
    parent.add(obj)
    return obj
  }
  const cube=(w,h,d,c,x=0,y=0,z=0)=>add(item,new T.BoxGeometry(w,h,d),c,x,y,z)
  const ball=(w,h,d,c,x,y,z)=>{
    const b=add(item,new T.SphereGeometry(1,32,20),c,x,y,z)
    b.scale.set(w,h,d)
    return b
  }
  const cyl=(r,h,c,x,y,z,parent=item)=>add(parent,new T.CylinderGeometry(r,r,h,72),c,x,y,z)
  const ring=(r,t,c,y,parent=item)=>add(parent,new T.TorusGeometry(r,t,12,96),c,0,y,0)
  function graph(){
    cube(2.84,.115,1.14,ink,0,.075,0)
    cube(2.77,.032,1.075,gold,0,.14,0)
    const line=[.44,.82,.64,1.14,1.45].map((h,i)=>{
      const x=(i-2)*.49,c=[blue,lilac,pink,gold,cream][i]
      cube(.342,h,.412,c,x,h/2+.16,0)
      cube(.342,.034,.412,gold,x,h+.164,0)
      for(let k=0;k<h-.09;k+=.127)cube(.304,.012,.01,cream,x,k+.223,.208)
      ball(.081,.081,.081,cream,x,h+.394,.14)
      return new T.Vector3(x,h+.394,.14)
    })
    add(item,new T.TubeGeometry(new T.CatmullRomCurve3(line),60,.027,10),gold,0,0,0)
  }
  function screen(type){
    cyl(.68,.08,gold,0,.05,0)
    cube(.25,.65,.23,cream,0,.35,0)
    cube(2.65,1.62,.2,cream,0,1.32,0)
    cube(2.5,1.48,.04,ink,0,1.32,.11)
    if(type==='medical'){
      cube(.25,.88,.1,pink,0,1.35,.18)
      cube(.88,.25,.1,pink,0,1.35,.18)
    }else{
      for(let i=0;i<6;i++){
        const h=[.18,.49,.36,.72,.61,1][i]
        cube(.19,h,.06,i===5?gold:blue,-.57+i*.3,.77+h/2,.16)
      }
      for(let j=0;j<5;j++)cube(.31,.04,.05,j===0?pink:lilac,-.93,1.85-j*.22,.16)
    }
    if(type==='terminal'){
      ball(.5,.44,.43,cream,-1,.51,.56)
      ball(.56,.43,.45,cream,-1,1.13,.56)
      ball(.46,.31,.25,ink,-1,1.11,.83)
      for(const x of [-1.17,-.83])ball(.05,.09,.05,blue,x,1.13,1.06)
      cyl(.025,.3,ink,-1,1.62,.56)
      ball(.09,.09,.09,pink,-1,1.8,.56)
    }
  }
  function model(type,id){
    if(type==='store'){
      cube(2.58,1.82,1.43,cream,0,.92,0)
      cube(2.32,1.53,.08,ink,0,.8,.734)
      cube(.62,1.38,.09,0x6395ad,.72,.75,.78)
      for(let i=0;i<3;i++){
        cube(1.27,.07,.35,gold,-.39,.23+i*.41,.86)
        for(let j=0;j<5;j++)cyl(.092,.24,[pink,blue,gold,cream][(i+j)%4],-.91+j*.255,.38+i*.41,.87)
      }
      cube(2.8,.12,1.72,0xb2445c,0,1.93,0)
      for(let i=-4;i<=4;i++){
        const c=i%2?cream:0xe25456
        cube(.305,.12,.85,c,i*.307,1.75,.9).rotation.x=.32
        cyl(.15,.305,c,i*.307,1.59,1.29).rotation.z=Math.PI/2
      }
      cube(1.77,.53,.15,0xa63e50,0,2.14,.26)
      for(let i=-2;i<3;i++)ball(.09,.09,.07,gold,i*.31,2.14,.35)
    }else if(type==='car'){
      ball(1.7,.47,.73,cream,0,.63,0)
      ball(1.02,.68,.625,ink,-.17,.82,0)
      ball(.78,.12,.5,cream,-.15,1.43,0)
      for(const side of [-1,1]){
        cube(.07,.48,.07,cream,-.21,1.12,.6*side)
        ball(.19,.1,.12,gold,1.47,.7,.39*side)
        for(const x of [-1,1]){
          cyl(.36,.19,ink,x,.37,side*.57).rotation.x=Math.PI/2
          cyl(.205,.2,gold,x,.37,side*.58).rotation.x=Math.PI/2
        }
      }
      item.rotation.y=-.48
      item.position.y=.16
    }else if(type==='bottle'){
      for(const [x,h,c] of [[-.73,1.36,pink],[.67,1,0xc398db]]){
        cyl(.51,h,c,x,h/2,0)
        cyl(.59,.12,gold,x,h,0)
        cyl(.23,.28,cream,x,h+.2,0)
        add(item,new T.OctahedronGeometry(.41),gold,x,h+.54,0)
        ball(.29,.33,.06,cream,x,h*.55,.5)
      }
    }else if(type==='atom'){
      add(item,new T.IcosahedronGeometry(.7),0x658ed6,0,1.29,0)
      for(let i=0;i<3;i++){
        const orbit=ring(1.23,.028,[gold,cream,blue][i],1.29)
        orbit.rotation.set(.38,i*1.06,.5)
        add(orbit,new T.SphereGeometry(.13,24,16),pink,1.23,0,0)
      }
    }else if(type==='bars')graph()
    else if(type==='books'){
      for(let i=0;i<5;i++){
        const b=cube(1.83,.28,1.24,cream,0,.2+i*.34,0)
        b.rotation.y=(i%2?-.2:.15)
        for(let side of [-1,1])add(b,new T.BoxGeometry(1.95,.056,1.32),[ink,lilac,pink,blue,ink][i],0,.15*side,0)
        const leather=[ink,0x745a84,0xb95454,0x376881,ink][i]
        add(b,new T.CylinderGeometry(.161,.161,1.32,24),leather,-.921,0,0).rotation.x=Math.PI/2
        for(const z of [-.54,-.48,.48,.54])add(b,new T.TorusGeometry(.16,.012,6,24),gold,-.921,0,z)
        for(let j=-4;j<=4;j++)add(b,new T.BoxGeometry(1.816,.004,.006),0xcdad8a,0,j*.027,.621)
        add(b,new T.BoxGeometry(.112,.014,.65),i%2?gold:0xbf4344,.48,.01,.465)
        if(i===4){
          for(const x of [-.79,.79])add(b,new T.BoxGeometry(.021,.013,1.082),gold,x,.18,0)
          for(const z of [-.534,.534])add(b,new T.BoxGeometry(1.6,.013,.021),gold,0,.18,z)
          for(const r of [.24,.3])add(b,new T.TorusGeometry(r,.014,6,36),gold,0,.18,0).rotation.x=Math.PI/2
          add(b,new T.OctahedronGeometry(.143),gold,0,.18,0)
        }
      }
    }else if(type==='box'){
      cube(2.25,1.28,1.3,lilac,0,.69,0)
      cube(2.35,.23,1.4,ink,0,1.29,0)
      cube(.48,.4,.09,gold,0,1.11,.72)
      ring(.47,.08,gold,1.47)
    }else if(type==='badge'||type==='frame'){
      cube(1.8,1.93,.22,gold,0,1,0)
      cube(1.64,1.75,.06,ink,0,1,.13)
      if(type==='badge'){
        const color=id==='campus'?blue:pink
        ring(.29,.052,gold,2.055)
        cube(.68,.203,.19,gold,0,1.963,.089)
        cube(.529,.089,.018,ink,0,1.963,.194)
        ring(.411,.017,gold,1.333).position.z=.18
        ball(.188,.187,.082,color,0,1.45,.19)
        ball(.309,.123,.067,cream,0,1.181,.18)
        for(const x of [-.723,.723])for(const y of [.227,1.779])ball(.047,.047,.024,gold,x,y,.173)
        for(let j=0;j<17;j++)cube(j%3?.018:.043,.145,.015,cream,(j-8)*.058,.324,.174)
        cube(1.14,.045,.019,color,0,.547,.174)
        cube(.862,.081,.024,cream,0,.716,.174)
      }else{
        ball(.29,.29,.07,pink,.38,1.43,.19)
        for(let i=0;i<2;i++)add(item,new T.ConeGeometry(.55,i?.78:1.12,4),i?blue:lilac,i?.29:-.22,i?.6:.77,.28)
      }
    }else if(type==='heart'){
      ball(1,.85,.81,0xe1a469,0,.87,0)
      ball(.58,.34,.37,0xa76845,0,.67,.63)
      for(const x of [-1,1]){
        ball(.2,.23,.14,0xb5794e,x*.64,1.5,0)
        ball(.124,.143,.08,0x804433,x*.64,1.495,.09)
        ball(.07,.085,.065,ink,x*.5,1,.69)
        ball(.021,.022,.021,cream,x*.5-.021,1.029,.748)
        ball(.117,.051,.058,0xef8975,x*.616,.806,.64)
        ball(.253,.173,.326,0xb36b42,x*.51,.178,.438)
        for(let k=-1;k<=1;k++)ball(.042,.036,.067,cream,x*.51+k*.083,.122,.733)
        ball(.045,.06,.06,ink,x*.14,.8,.98)
      }
      ball(.3,.27,.3,0xff9636,0,1.92,0)
      ball(.18,.06,.06,0x729854,.15,2.22,0)
    }else if(type==='bank')mingModels(item)
    else screen(type)
  }
  function script(src){
    return new Promise((ok,fail)=>{
      const tag=document.createElement('script')
      tag.src='assets/'+src+'.js';tag.onload=ok;tag.onerror=fail
      document.head.append(tag)
    })
  }
  function loadMing(){
    if(!loadModels)loadModels=script('miniatures').then(()=>{
      const data=window.mingGLB
      delete window.mingGLB
      return Promise.all(data.map(decodeScene))
    }).catch(error=>{
      loadModels=null
      throw error
    })
    return loadModels
  }
  function prepareMing(){
    const connection=navigator.connection
    if(connection?.saveData||connection?.effectiveType?.includes('2g'))return
    // Retry a failed preload when the exhibit opens.
    loadMing().catch(()=>{})
  }
  async function mingModels(group){
    host.dataset.models='loading'
    try{
      const models=await loadMing()
      if(group!==item)return
      models.forEach((model,i)=>{
        const obj=model.clone()
        const bounds=new T.Box3().setFromObject(obj),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
        const scale=i?1.24/size.y:3.1/Math.max(size.x,size.y,size.z)
        obj.scale.setScalar(scale)
        obj.position.set((i?.86:0)-center.x*scale,-bounds.min.y*scale,(i?1.07:-.38)-center.z*scale)
        obj.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true})
        group.add(obj)
      })
      dirty=true
      host.dataset.models='loaded'
    }catch(e){
      console.error(e)
      if(group!==item)return
      host.dataset.models='fallback'
      host.innerHTML='<img style="width:100%;height:100%;object-fit:contain" src="assets/previews/inside.jpg.webp" alt="广源钱庄内景">'
    }
  }
  function stop(){
    cancelAnimationFrame(frame)
    observer?.disconnect()
    if(scene){
      item=null
      scene.traverse(o=>{
        if(o.isLight)o.shadow?.map?.dispose()
        if(o.isMesh && !o.isSkinnedMesh && o.userData.local){
          o.geometry.dispose()
          o.material.dispose()
        }
      })
      scene=null
    }
  }
  function open(p){
    stop()
    host=document.querySelector('#viewport')
    try{renderer??=new T.WebGLRenderer({alpha:true,antialias:true})}
    catch{
      host.innerHTML=p.images.length?'<img style="width:100%;height:100%;object-fit:contain" src="assets/'+p.images[0]+'">':''
      document.querySelector('.hint').textContent='当前浏览器未启用 WebGL · 选择下方项目'
      return
    }
    host.replaceChildren(renderer.domElement)
    renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,1.65),2))
    renderer.outputEncoding=T.sRGBEncoding
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFSoftShadowMap
    scene=new T.Scene()
    camera=new T.PerspectiveCamera(34,1,.1,60)
    const key=new T.DirectionalLight(0xffe4c9,1.12)
    key.position.set(4,7,4)
    key.castShadow=true
    key.shadow.mapSize.set(1024,1024)
    key.shadow.bias=-.0005
    const fill=new T.DirectionalLight(0xddccff,.58)
    fill.position.set(-4,3,-3)
    scene.add(new T.HemisphereLight(0xfff7f2,0xd6b9f7,.89),key,fill)
    stand=new T.Group()
    item=new T.Group()
    scene.add(stand)
    stand.add(item)
    for(const [r,h,c,y] of [[2.11,.16,ink,-.32],[2.05,.11,gold,-.2],[1.98,.16,cream,-.09]]){
      cyl(r,h,c,0,y,0,stand)
    }
    ring(1.81,.018,gold,0,stand).rotation.x=Math.PI/2
    const imported=island.exhibitModel(p)
    if(!imported)model(p.model,p.id)
    scene.traverse(o=>{if(o.isMesh)o.userData.local=true})
    if(imported){
      const bounds=new T.Box3().setFromObject(imported)
      const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
      const scale=Math.min(3.04/Math.max(size.x,size.z),2.51/size.y)
      imported.scale.setScalar(scale)
      imported.position.set(-scale*center.x,-scale*bounds.min.y,-scale*center.z)
      item.add(imported)
    }
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=.75
    turn=p.id==='auto'?-.15:-.18;tilt=p.id==='auto'?.21:.29
    let magnify=1
    host.onwheel=e=>{
      e.preventDefault()
      dirty=true
      magnify=T.MathUtils.clamp(magnify*Math.exp(-e.deltaY*.0015),.8,2.85)
    }
    function size(){
      const w=host.clientWidth,h=host.clientHeight
      if(!w||!h)return
      dirty=true
      renderer.setSize(w,h,false)
      camera.aspect=w/h;camera.updateProjectionMatrix()
      distance=Math.max(7.28,7.44/camera.aspect)
    }
    size()
    observer=new ResizeObserver(size);observer.observe(host)
    const detail=document.querySelector('.art-link')
    if(detail){
      const art=imported?.children.find(o=>o.material?.name.startsWith('Exhibit'))
      const file=island.artwork(art?.material.name)||p.images[0]||p.evidence[0]
      if(file){detail.dataset.img=file;detail.hidden=false}
    }
    const pointers=new Map()
    let still=false
    host.onpointerdown=e=>{
      if(!still)turn=stand.rotation.y
      still=true
      pointers.set(e.pointerId,new T.Vector2(e.clientX,e.clientY))
      host.setPointerCapture(e.pointerId)
    }
    host.onpointermove=e=>{
      const point=pointers.get(e.pointerId)
      if(!point)return
      dirty=true
      const next=new T.Vector2(e.clientX,e.clientY)
      if(pointers.size===2){
        const other=[...pointers.values()].find(p=>p!==point)
        magnify=T.MathUtils.clamp(magnify*next.distanceTo(other)/Math.max(1,point.distanceTo(other)),.8,2.85)
      }else{
        turn+=(next.x-point.x)*.014;tilt=Math.min(1.18,Math.max(.04,tilt+(next.y-point.y)*.009))
      }
      point.copy(next)
    }
    host.onlostpointercapture=e=>pointers.delete(e.pointerId)
    let last=0
    function draw(t){
      frame=requestAnimationFrame(draw)
      if(host.dataset.models==='loading'||photo.open||document.hidden||(!dirty&&(still||reduced||t-last<30)))return
      last=t;dirty=false
      stand.rotation.y=turn+(reduced||still?0:Math.sin(t*.0005)*.22)
      camera.zoom=magnify;camera.updateProjectionMatrix()
      camera.position.set(0,.85+distance*Math.sin(tilt),distance*Math.cos(tilt))
      camera.lookAt(0,.85,0)
      renderer.render(scene,camera)
    }
    frame=requestAnimationFrame(draw)
  }
  return {open,stop,prepareMing}
})()
