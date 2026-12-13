function islandLife(T,scene,world,sun,rim,renderer,spots){
 const cards=['shift.png','orders.png','retail.png','beauty.png','copilot.png','claims.png','growth.png','ming.jpg','pro-overview.jpg','categories.png']
 const artwork=name=>name?.startsWith('Exhibit')?cards[Number(name.slice(7))]:null
 const time={value:0},winter=world.children.filter(o=>o.name.startsWith('Winter'))
 let mode='dusk',changed=-5,depth=0,initial=0
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const daylight={dusk:[0xffdfba,.89,0xffbbcb],sun:[0xfff4da,1.14,0xa8d6ff],snow:[0xcde4ff,.74,0xa9bffe]}
 const buttons=document.querySelectorAll('[data-sky]')
 for(const b of buttons)b.onclick=()=>{
  if(mode===b.dataset.sky)return
  mode=home.dataset.weather=b.dataset.sky
  for(const key of buttons)key.setAttribute('aria-pressed',key===b)
  const [light,power,bounce]=daylight[mode]
  sun.color.setHex(light);sun.intensity=power;rim.color.setHex(bounce)
  changed=performance.now()*.001;initial=depth
 }
 // Studio soft boxes reflected by the bodywork, wheels and windows.
 const env=new T.CubeTexture(Array.from({length:6},(_,i)=>{
  const c=document.createElement('canvas')
  c.width=c.height=256
  const g=c.getContext('2d'),gradient=g.createLinearGradient(0,0,0,256)
  for(const [y,color] of [[0,'#9bb5ed'],[.42,'#fcfcff'],[.52,'#435277'],[.64,'#23304b'],[1,'#b5b9c6']])gradient.addColorStop(y,color)
  g.fillStyle=i===2?'#cfe3ff':i===3?'#343956':gradient;g.fillRect(0,0,256,256)
  g.fillStyle='white';g.fillRect(38,32,176,22);g.fillRect(207,67,13,48)
  return c
 }))
 env.needsUpdate=true
 world.getObjectByName('Hall0_auto').traverse(o=>{
  if(o.isMesh&&['Pearl','Machined','Panorama','Satin'].includes(o.material.name)){
   o.material.envMap=env;o.material.envMapIntensity=o.material.name==='Panorama'?.52:1.04
  }
 })
 // The curtain follows the curved Blender mesh. Striations accelerate below the lip.
 const current=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time},
  vertexShader:`uniform float time;
  varying vec3 p;
  void main(){
   p=position;
   float d=max(0.,(p.z<0.?1.91:p.z<6.?1.15:.106)-p.y);
   vec3 v=p;
   v.z+=.035*sin(9.*p.x+4.*sqrt(d)-time*6.)*smoothstep(0.,1.,d);
   v.x+=.025*cos(15.*p.x+3.*d-time*5.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
  }`,
  fragmentShader:`uniform float time;
  varying vec3 p;
  void main(){
   float d=max(.001,(p.z<0.?1.91:p.z<6.?1.15:.106)-p.y);
   float v=sqrt(d)*6.-time*5.;
   float u=p.x*41.+sin(1.6*v+p.x*12.)*.51;
   float ripple=sin(u+sin(2.1*u)+v*.49)+sin(u*2.21-v*.45)+cos(p.x*14.+v*.2);
   float foam=smoothstep(1.05,2.73,ripple+.6*sin(3.*v+u*.27));
   float streak=pow(max(0.,sin(u*.51+sin(u*3.))),7.)*smoothstep(-.45,.9,sin(v+u*.1));
   vec3 c=mix(vec3(.17,.68,.93),vec3(.8,.96,1.),.49+.17*ripple);
   c=mix(c,vec3(1.),min(1.,foam+streak+.45*exp(-d*6.)));
   gl_FragColor=vec4(c,(.64+.26*foam+.12*ripple)*(1.-smoothstep(2.65,5.12,d)));
  }`
 })
 for(const o of world.children.filter(m=>m.name.startsWith('Cascade')))o.traverse(m=>{
  if(m.material?.name==='Flow'){m.material=current;m.castShadow=false}
 })
 winter.forEach(o=>o.traverse(m=>{
  if(!m.isMesh)return
  m.castShadow=false
  m.material.side=T.DoubleSide
  m.material.transparent=true
  m.material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 snowPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n snowPos=position;')
   shader.fragmentShader=`varying vec3 snowPos;
    float grain(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float drift(vec2 p){
     vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),mix(grain(i+vec2(0,1)),grain(i+vec2(1,1)),f.x),f.y);
    }
`+shader.fragmentShader.replace('#include <color_fragment>',`
     vec2 uvSnow=snowPos.xz+snowPos.y*.37;
     float ridges=drift(uvSnow*3.)*.68+drift(uvSnow*11.)*.24+grain(floor(uvSnow*115.))*.08;
     diffuseColor.rgb*=mix(vec3(.54,.68,.88),vec3(1.14,1.13,1.16),ridges);
    `)
  }
 }))
 function flakes(count,positions,body,fragment){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('seed',new T.Float32BufferAttribute(Array.from({length:count},()=>Math.random()),1))
  const material=new T.ShaderMaterial({uniforms:{time,pixel:{value:1},level:{value:1}},
   vertexShader:`uniform float time,pixel,level;
    attribute float seed;
    varying float alpha;
    void main(){
     vec3 v=position;
     float size=1.;
     alpha=1.;
     ${body}
     vec4 mv=modelViewMatrix*vec4(v,1.);
     gl_Position=projectionMatrix*mv;
     gl_PointSize=clamp(pixel*size/(-mv.z),1.,13.);
    }`,
   fragmentShader:`varying float alpha;
    void main(){
     float r=length(gl_PointCoord-.5);
     gl_FragColor=vec4(${fragment},alpha*(1.-smoothstep(.16,.5,r)));
    }`,transparent:true,depthWrite:false})
  const points=new T.Points(g,material)
  points.frustumCulled=false
  scene.add(points)
  return points
 }
 const random=Math.random,spray=[]
 for(const side of [-1,1])for(const [x,y,z,w] of [[2.39,1.88,-2.56,1.26],[9.56,1.12,2.43,1.54],[6.47,.08,10.9,1.32]]){
  for(let j=0;j<145;j++)spray.push(side*x+w*(random()-.5),y,z+.41+random()*.15)
 }
 const drops=flakes(spray.length/3,spray,`
   float f=fract(time*(.61+.17*seed)+seed*57.);
   v.y-=f*f*5.2;
   v.z+=f*(.36+seed*.39);
   v.x+=f*.258*sin(seed*70.);
   alpha=smoothstep(.0,.19,f)*(1.-smoothstep(.72,1.,f));
   size=.035+.044*seed;`,'vec3(.92,.99,1.)')
 const coords=[]
 for(let i=0;i<5600;i++)coords.push(38*random()-19,random()*17,34*random()-16)
 const flakes3D=flakes(coords.length/3,coords,`
   v.y=mod(v.y-time*(1.12+seed*1.32)+4.,17.)-4.;
   v.x+=1.15*sin(time*.72+seed*41.)+.21*sin(v.y*1.25+time);
   v.z+=.43*cos(time*.68+position.x);
   float floorY=-4.;
   ${spots.map(({x,y,z},i)=>`if(length(v.xz-vec2(${x.toFixed(3)},${z.toFixed(3)}))<${[4.12,3.41,3.51,3.23,3.42][i]}) floorY=${(y+[4.1,3.3,3.2,3.42,3.25][i]).toFixed(2)};
    else if(length(v.xz-vec2(${x.toFixed(3)},${z.toFixed(3)}))<${[5.1,4.6,4.6,4.4,4.4][i]}) floorY=${y.toFixed(2)};`).join('')}
   if(length(v.xz-vec2(0.,1.76))<3.9 || (abs(v.x)<1.7 && v.z>4. && v.z<12.))floorY=0.;
   alpha=level*smoothstep(floorY,floorY+.31,v.y)*(.55+.45*seed);
   size=.031+.079*seed;`,'vec3(.97,.99,1.)')
 const flock=seabirds(T,scene)
 function update(t,focus){
  time.value=reduced?0:t
  const progress=reduced?1:T.MathUtils.smoothstep(t-changed,0,mode==='snow'?3:1.4)
  depth=T.MathUtils.lerp(initial,mode==='snow'?1:0,progress)
  for(const o of winter){
   o.visible=depth>.001&&(focus<0||o.name==='Winter'+focus)
   if(o.visible){
    o.position.y=(depth-1)*.17
    o.material.opacity=Math.min(1,depth*1.48)
   }
  }
  const pixel=renderer.domElement.height*2.45
  drops.visible=focus<0
  drops.material.uniforms.pixel.value=pixel
  flakes3D.visible=mode==='snow'||depth>.01
  flakes3D.material.uniforms.pixel.value=pixel
  flakes3D.material.uniforms.level.value=mode==='snow'?1:depth
  flock(time.value,focus)
 }
 return {update,artwork,idle:t=>mode!=='snow'&&t-changed>1.6}
}

function seabirds(T,scene){
 const flock=new T.Group()
 scene.add(flock)
 const sphere=new T.SphereGeometry(1,14,10)
 function form(parent,c,x,y,z,w,h,d,geo=sphere){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:.65}))
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
 }
 const birds=[]
 for(let i=0;i<6;i++){
  const bird=new T.Group()
  flock.add(bird)
  form(bird,0xfff6e6,0,0,0,.052,.065,.186)
  const wings=[-1,1].map(s=>{
   const joint=new T.Group()
   bird.add(joint)
   form(joint,0xfffafa,s*.218,.01,0,.25,.026,.081).rotation.y=.26*s
   return joint
  })
  birds.push({bird,wings})
 }
 return (t,focus)=>{
  flock.visible=focus<0
  if(!flock.visible)return
  birds.forEach(({bird,wings},i)=>{
   const a=t*.116+i*.049
   bird.position.set((16+i*.48)*Math.cos(a),6.2+.71*Math.sin(a*4+i)+i*.18,(11+i*.54)*Math.sin(a)-3)
   bird.rotation.y=-a
   wings[0].rotation.z=.64*Math.sin(t*5+i)
   wings[1].rotation.z=-wings[0].rotation.z
  })
 }
}
