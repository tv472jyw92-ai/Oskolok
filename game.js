import * as T from './three.js'
const $=id=>document.getElementById(id), show=id=>['home','hud','modal'].forEach(k=>$(k).hidden=k!==id)
const classes=['Танк','Маг','Ассасин'],arts=['a29f','bb05','65ea'],sets=[['Солнечный страж','Базальт','Лесной дух','Страж затмения'],['Луна','Солнце','Лёд'],['Ворон','Лисица','Богомол']],colors=[[0xeeb958,0xe86620,0x688f47,0xffb82b],[0x9478f0,0xf76b37,0x6adfff],[0x7637ab,0xe64a37,0x31bf84]]
const skills=[['Щит','Гром'],['Нова','Лёд'],['Рывок','Тень']],stats=[[260,4,3.6,24,.64],[155,4.7,17,16,.52],[180,6.4,3,13,.27]]
let save=JSON.parse(localStorage.getItem('shard1')||'null')||{wins:0,chests:0,owned:[],wear:[0,0,0],dust:0}
save.parts??={}
save.coins??=0
// IDs 1–9 are permanent, including legacy saves.
const catalog=[1,2,3,4,5,6,7,8,9,10]
const setId=(i,k)=>k===4?10:i*3+k
const coordinates=id=>id===10?[0,4]:[Math.floor((id-1)/3),(id-1)%3+1]
function title(id){let [i,k]=coordinates(id);return sets[i][k-1]}
function rarity(id){return id===10?'Легендарный':'Обычный'}
function portrait(el,i,k){
 if(k===4){el.style.background='url(eclipse.webp) center 26% / cover';return}
 el.style.backgroundImage='url('+(k?arts[i]:'871a')+'.webp)'
 el.style.backgroundPosition=[0,50,100][k?k-1:i]+'% '+(k?'36%':'8%')
}
function targetSet(){
 const pool=catalog.filter(id=>!save.owned.includes(id))
 return pool.find(id=>save.parts[id])||pool[Math.floor(Math.random()*pool.length)]
}
function unlock(id){delete save.parts[id];save.owned.push(id)}
function addPart(id){
 save.parts[id]=(save.parts[id]||0)+1
 if(save.parts[id]===3){unlock(id);return true}
 return false
}
function migrate(){
 if(!('shards' in save))return
 let n=save.shards
 while(n>0){
  const id=targetSet()
  if(!id){save.coins+=25*n;break}
  addPart(id);n--
 }
 delete save.shards;persist()
}
migrate()
function persist(){localStorage.setItem('shard1',JSON.stringify(save))}
const egypt=localStorage.getItem('arena')!=='forest'
const sound=window.sound
let hero=0,skin=0,running=false,lastStep=0
function tone(...args){sound.note(...args)}
$('map').textContent=egypt?'Храм заката ⇄':'Лесные руины ⇄'
$('map').onclick=()=>{localStorage.setItem('arena',egypt?'forest':'temple');window.location.reload()}
if(egypt)$('home').className='temple'
function settings(back){
 modal('Настройки звука',[])
 for(let [key,name] of [['music','Музыка'],['fx','Эффекты']]){
  let label=document.createElement('label'),bar=document.createElement('input')
  bar.type='range';bar.min=0;bar.max=100;bar.value=sound.levels[key]
  label.textContent=name+' ';label.append(bar);$('modal').append(label)
  bar.oninput=()=>sound.set(key,bar.value)
  bar.onchange=()=>{if(key==='fx')sound.play('shield')}
 }
 const check=document.createElement('button'),state=document.createElement('div')
 state.id='soundStatus';state.textContent=sound.status()
 check.textContent='▶ Проверить звук'
 check.onclick=()=>{sound.test();$('modal').querySelectorAll('input')[1].value=sound.levels.fx;state.textContent=sound.status()}
 $('modal').append(check,state)
 let btn=document.createElement('button');btn.textContent='Назад';btn.onclick=back;$('modal').append(btn)
}
$('mix').onclick=()=>settings(()=>menu(hero,skin))
function menu(i=hero,k=save.wear[i]){
 $('status').textContent=''
 sound.track('grove');show('home');hero=i;skin=k
 $('cards').replaceChildren(...classes.map((s,j)=>{
 let b=document.createElement('button'),n=j===i?k:save.wear[j];portrait(b,j,n);b.innerHTML='<b>'+s+'</b>';b.onclick=()=>menu(j);if(i===j)b.className='sel';return b}))
 let id=setId(i,k),locked=k&&!save.owned.includes(id)
 $('skin').textContent=(locked?'🔒 ':'')+(k?title(id)+(locked?' · '+(save.parts[id]||0)+'/3':''):'Первые шаги')
 $('skin').style.color=k===4?'#ffca58':''
 $('desc').textContent=(k?rarity(id)+' · ':'')+stats[i][0]+' HP　·　'+skills[i].join('　·　')
 $('market').textContent='Лавка · '+save.coins+' 🪙'
 $('loot').textContent='Сундуки · '+save.chests
 $('play').textContent=locked?'К базовому':'В бой'
 if(!locked){save.wear[i]=k;persist()}
}
$('prev').onclick=()=>menu(hero,(skin+sets[hero].length)%(sets[hero].length+1));$('next').onclick=()=>menu(hero,(skin+1)%(sets[hero].length+1))
function modal(title,options){$('modal').className='';show('modal');$('modal').innerHTML='<strong>'+title+'</strong>';for(let [name,action] of options){let b=document.createElement('button');b.textContent=name;b.onclick=action;$('modal').append(b)}}
function price(id){return 250-80*(save.parts[id]||0)}
function buy(id){
 if(!catalog.includes(id)||id===10||save.owned.includes(id)||save.coins<price(id))return
 save.coins-=price(id);unlock(id);persist();sound.play('chest')
 menu(...coordinates(id))
}
function market(){
 const ids=catalog.filter(id=>id!==10&&coordinates(id)[0]===hero&&!save.owned.includes(id))
 const options=ids.map(id=>[title(id)+' · '+price(id)+' 🪙',()=>buy(id)])
 modal(classes[hero]+' · '+save.coins+' 🪙<br>'+(ids.length?'Обычные сеты · скидка 80 за осколок':'Все обычные сеты собраны'),options)
 $('modal').querySelectorAll('button').forEach((b,j)=>b.disabled=save.coins<price(ids[j]))
 let back=document.createElement('button');back.textContent='В меню';back.onclick=()=>menu();$('modal').append(back)
}
$('market').onclick=market
function drawReward(){
 const id=targetSet()
 let label=''
 if(id){
  if(Math.random()<.1){unlock(id);label='Целый сет'}
  else label=addPart(id)?'Сет собран · 3/3':'Осколок · '+save.parts[id]+'/3'
 }
 if(!id||Math.random()<.3){
  const n=[20,35,50,80][Math.floor(Math.random()*4)]
  save.coins+=n;label+=(id?' · ':'')+'+'+n+' золота'
 }
 return [id,label]
}
function reveal(id,label){
 modal((id?rarity(id)+' · '+classes[coordinates(id)[0]]+' · '+title(id)+'<br>':'')+label,[])
 $('modal').className='treasure'+(id===10?' legendary':'')
 const card=document.createElement('div')
 if(id){card.className='reward';portrait(card,...coordinates(id))}
 else{card.className='prize';card.textContent='◉';card.style.color='#ffcc51'}
 $('modal').append(card);sparkles()
 const row=document.createElement('div');row.className='row';$('modal').append(row)
 const options=[['В меню',()=>menu()]]
 if(save.chests)options.push(['Сундуки · '+save.chests,$('loot').onclick])
 if(id&&save.owned.includes(id)&&save.wear[coordinates(id)[0]]!==coordinates(id)[1])options.push(['Надеть',()=>menu(...coordinates(id))])
 for(let [name,fn] of options){
  let btn=document.createElement('button');btn.textContent=name;btn.onclick=fn;row.append(btn)
 }
}
$('loot').onclick=()=>{
 const partial=catalog.find(id=>save.parts[id])
 let balance='Сундуки '+save.chests+' · Сеты '+save.owned.length+'/10 · '+save.coins+' 🪙'
 modal(balance+'<br>'+(partial?title(partial)+' · '+save.parts[partial]+'/3':save.owned.length===10?'Коллекция собрана · В сундуках золото':'3 осколка одного сета открывают его'),[['В меню',()=>menu()]])
 if(!save.chests)return
 $('modal').className='treasure'
 let b=document.createElement('button');b.id='box';b.ariaLabel='Открыть сундук';$('modal').firstChild.after(b)
 b.onclick=()=>{
  if(b.disabled||save.chests<1)return
  b.disabled=true;save.chests--
  const result=drawReward();persist()
  for(let btn of $('modal').querySelectorAll('button'))btn.disabled=true
  b.className='open';sound.play('chest');$('modal').firstChild.textContent='✦'
  ;[392,494,587,784,988].forEach((f,j)=>setTimeout(()=>tone(f,.48),180+j*135))
  sparkles();setTimeout(()=>reveal(...result),850)
 }
}
async function claimGift(token){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))
 if(Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')!=='e08954f49b3ebc6fabcc0283e19664d10c48a57e79708e0108fa01646614a189')return
 if(!save.owned.includes(10)){
  save.coins+=80*(save.parts[10]||0)
  unlock(10)
 }
 menu(0,4)
 window.history.replaceState(null,'',window.location.pathname+window.location.search)
 reveal(10,'Подарок · Сет уже надет')
}
function sparkles(){
 for(let j=0;j<32;j++){
 let b=document.createElement('i');b.className='spark';b.textContent='✦';$('modal').append(b)
 b.animate([{transform:'scale(0)'},{opacity:1,offset:.22},{transform:'translate('+Math.cos(j*2.4)*45+'vmin,'+Math.sin(j*2.4)*45+'vmin) scale(.5)',opacity:0}],{duration:900+Math.random()*530,fill:'forwards'});setTimeout(()=>b.remove(),1500)}
}
menu()
const renderer=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.04,90)
$('app').prepend(renderer.domElement);scene.add(cam);scene.background=new T.Color(0xaddadc);scene.fog=new T.FogExp2(0xbadbd1,.027)
const sun=new T.DirectionalLight(0xffefd3,2.4);sun.position.set(8,15,6);scene.add(sun,new T.HemisphereLight(0xffffee,0x829994,1.7))
const cube=new T.BoxGeometry(),gem=new T.OctahedronGeometry(),cone=new T.ConeGeometry(1,1,7),mats={}
function mesh(parent,geo,color,x,y,z,w,h=w,d=w){
 let m=new T.Mesh(geo,mats[color]??=new T.MeshStandardMaterial({color,flatShading:true}));parent.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m}
const box=(p,...v)=>mesh(p,cube,...v)
const scenery=[],obstacles=[]
let seed=1984
function rng(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const maps=new Map()
function photo(name,count=1,normal=false){
 let id=name+count+normal
 if(maps.has(id))return maps.get(id)
 const tex=new T.TextureLoader().load('./'+name+(normal?'-normal':'')+'.webp')
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(count,count)
 if(!normal)tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=4;maps.set(id,tex);return tex
}
function stone(id,n=1,tint=0xffffff){
 const mat=new T.MeshStandardMaterial({map:photo(id,n),normalMap:photo(id,n,true),color:tint,roughness:.89})
 mat.normalScale.set(.72,.72);return mat
}
const bark=stone(egypt?'palm_bark':'pine_bark'),rock=stone(egypt?'large_sandstone_blocks':'mossy_stone_wall'),slabs=stone(egypt?'red_sandstone_pavement':'grassy_cobblestone'),grass=stone(egypt?'coast_sand_01':'grass_ground',18)
const carved=new T.MeshStandardMaterial({map:photo('old_sandstone_02'),color:0xffdfac})
const gilded=new T.MeshStandardMaterial({map:photo('metal_plate'),color:0xffc158,metalness:.32,roughness:.4,emissive:0x764211})
const lapis=new T.MeshStandardMaterial({map:photo('marble_01'),color:0x176982})
const ground=new T.Mesh(new T.PlaneGeometry(90,90),grass);ground.rotation.x=-Math.PI/2;scene.add(ground)
for(let i=-14;i<=14;i++)for(let x of [-1,1])box(scene,0x968e78,x*1.12,0,i*1.96,2.2,.08,1.92).material=slabs
const trunk=new T.CylinderGeometry(.42,1,1,9),leaf=new T.IcosahedronGeometry(1,1)
const foliage=[[35,100,61],[67,136,63],[122,165,64]].map(c=>new T.MeshStandardMaterial({map:photo('forest_leaves_02'),color:new T.Color().setRGB(c[0]/110,c[1]/86,c[2]/130),flatShading:true}))
function part(parent,geo,mat,x,y,z,w,h,d){
 const obj=new T.Mesh(geo,mat);obj.position.set(x,y,z);obj.scale.set(w,h,d);parent.add(obj);return obj
}
if(!egypt)for(let i=0;i<70;i++){
 let a=i*2.4,r=23+rng()*5,h=4+rng()*6
 let tree=new T.Group();scene.add(tree);tree.position.set(Math.sin(a)*r,0,Math.cos(a)*r*1.4)
 scenery.push(Object.assign(tree,{radius:2.6,height:h+2}))
 part(tree,trunk,bark,0,h*.38,0,.53,h*.77,.53)
 for(let n=0;n<4;n++){
   let b=n*2.1+i,dx=Math.sin(b),dz=Math.cos(b),w=1.35+rng()*.9,y=h*(.58+n*.12)
   let branch=part(tree,trunk,bark,dx*.69,y-1.08,dz*.69,.19,2.7,.19)
   branch.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx,1.45,dz).normalize())
   let crown=part(tree,leaf,foliage[Math.min(n,2)],dx*1.12,y,dz*1.12,w,w*.86,w)
   crown.rotation.y=b
 }
}
if(egypt){
 scene.background=new T.Color(0xffbd81);scene.fog=new T.FogExp2(0xf9a96f,.019)
 sun.color.setHex(0xffcc88);sun.position.set(-12,8,-9);sun.intensity=2.9
 let sky=new T.Mesh(new T.SphereGeometry(66,32,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 dir;
   void main(){vec3 d=normalize(dir);float r=distance(d,normalize(vec3(-.31,.145,-1.)));
   vec3 col=mix(vec3(1.,.48,.17),vec3(.13,.09,.29),smoothstep(.01,.54,d.y));
   col+=vec3(1.,.47,.12)*exp(-7.*r)+vec3(2.,1.8,1.)*(1.-smoothstep(.069,.073,r));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
   }`}))
 scene.add(sky);sky.onBeforeRender=()=>sky.position.copy(cam.position)
 const col=new T.CylinderGeometry(.75,.94,1,14),roundStone=new T.SphereGeometry(1,12,10)
 const palmLeaf=new T.SphereGeometry(1,8,6)
 for(let s of [-1,1])for(let side of [-1,1]){
  const pyramid=part(scene,new T.ConeGeometry(1,1,4),rock,side*26,4,s*28,13,15,13)
  pyramid.rotation.y=.785
  for(let j=0;j<4;j++){
   let x=side*(8+rng()*1.6),z=s*(3+j*6),h=4+rng()*3
   obstacles.push([x,z,.29,.29]);let palm=joint(scene,x,0,z)
   scenery.push(Object.assign(palm,{height:h+1,radius:2.5}))
   part(palm,trunk,bark,0,h/2,0,.31,h,.31)
   for(let n=0;n<9;n++){
    let axis=joint(palm,0,h,0);axis.rotation.y=n*2.4
    let leaf=part(axis,palmLeaf,foliage[n%3],1.16,.18,0,1.53,.106,.43)
    leaf.rotation.z=.18*Math.sin(n*17)
    part(axis,palmLeaf,foliage[n%3],2.4,-.23,0,.86,.08,.25).rotation.z=-.62
   }
  }
  for(let z of [9,17,23]){
   obstacles.push([side*4.8,z*s,1.05,1.05]);let column=joint(scene,side*4.8,0,z*s)
   scenery.push(Object.assign(column,{height:7,radius:1.3}))
   part(column,col,rock,0,3,0,.86,6,.86)
   for(let [y,w,h,mat] of [[.32,1.32,.64,carved],[.8,1,.26,lapis],[1,1,.12,gilded],[5.4,.92,.38,lapis],[5.74,1,.15,gilded],[6.18,1.37,.69,carved]]){
     part(column,col,mat,0,y,0,w,h,w)
   }
  }
  obstacles.push([side*4.9,s*13,2.84,1.29]);const sphinx=joint(scene,side*4.9,0,s*13)
  scenery.push(Object.assign(sphinx,{height:4,radius:2.3}));sphinx.rotation.y=-side*Math.PI/2
  const shape=(geo,mat,...v)=>part(sphinx,geo,mat,...v)
  shape(cube,rock,0,.35,0,2.6,.7,5.7)
  shape(roundStone,carved,0,1.21,-.62,1.06,.89,1.96)
  for(let sign of [-1,1]){
   shape(roundStone,carved,sign*.62,.92,1.39,.45,.38,1.27)
   shape(roundStone,carved,sign*.62,.9,2.4,.46,.33,.44)
   shape(roundStone,lapis,sign*.62,2.59,.82,.33,.97,.43).rotation.z=sign*.22
   for(let j=0;j<5;j++)shape(cube,gilded,sign*(.75-j*.055),2.04+j*.26,1.21,.41,.07,.1)
  }
  shape(roundStone,carved,0,2,.85,.81,.83,.65)
  shape(roundStone,lapis,0,3.09,.74,.89,.87,.69)
  shape(roundStone,carved,0,2.93,1.16,.56,.74,.52)
  shape(cube,gilded,0,3.38,1.45,1.25,.14,.32)
  shape(gem,gilded,0,3.57,1.57,.14,.34,.14)
  for(let sign of [-1,1])shape(cube,lapis,sign*.23,3.04,1.66,.24,.069,.05)
  shape(gem,carved,0,2.88,1.68,.1,.23,.16)
  shape(cube,gilded,0,2.28,1.54,.18,.55,.15)
 }

}

let blades=[]
if(!egypt)for(let i=0;i<3500;i++){
 let x=rng()*36-18,z=rng()*60-30
 if(Math.abs(x)<2.3||Math.hypot(x,z)<4)continue
 for(let j=-1;j<=1;j++)blades.push(x-.035,.01,z,x+.035,.01,z,x+j*.14,.08+rng()*.25,z+.04)
}
let meadow=new T.BufferGeometry();meadow.setAttribute('position',new T.Float32BufferAttribute(blades,3))
scene.add(new T.Mesh(meadow,new T.MeshBasicMaterial({color:0x6f9938,side:T.DoubleSide})))
const firstWall=scene.children.length
let walls=obstacles
for(let a of [-1,1])for(let b of [-1,1]){
 let x=5*a,z=5*b;walls.push([x,z,1.66,.8])
 for(let j of [-1,1]){box(scene,0x647677,x+j*1.12,1.55,z,.86,3.1,1.5);box(scene,0x91a092,x+j*1.12,3,z,1.05,.38,1.7)}
 box(scene,0x798a82,x,1,z,2,2,1.35);box(scene,0x587942,x,2,z,1.8,.17,1.45)
}
for(let s of [-1,1]){for(let x of [-3,3]){box(scene,0x53656a,x,3,s*29,1.3,6,1.4);box(scene,s===1?0x21b8bd:0xd94b45,x,3.8,s*28.2,.82,3,.12)}box(scene,0x8e998e,0,6,s*29,8,.8,1.6)}
for(let o of scene.children.slice(firstWall)){
 scenery.push(Object.assign(o,{height:o.position.y+o.scale.y/2,radius:Math.hypot(o.scale.x,o.scale.z)/2+.4}))
 if(o.scale.z>1)o.material=rock;else if(egypt&&o.scale.x>1)o.material=gilded
}
// Bake only the static environment shadow once on mobile.
if(renderer.shadowMap){
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 sun.position.multiplyScalar(3)
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:.5,far:115})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0006;sun.shadow.normalBias=.035
 scene.traverse(o=>{if(o.isMesh&&!o.material.isShaderMaterial){
  o.castShadow=o!==ground&&o.position.y>.27
  o.receiveShadow=true
 }})
}
let bot=new T.Group();scene.add(bot)
// Brushed enamel, oxidised copper and ice armour. Shared generated maps.
function panel(rgb,pattern){
 let a=new Uint8Array(128*128*4)
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
 let edge=Math.min(x,y,127-x,127-y),u=Math.min(x,127-x),v=Math.min(y,127-y)
 let k=.84+.14*y/128+.04*Math.sin(y*45)+.045*Math.sin(x*36+y*77)
 if(pattern&&Math.abs(u-v*.6)<6)k*=.58
 if(pattern&&y<22&&(x+y)%28<14)k*=.5
 if(edge<6)k*=edge===4?1.4:.52
 if(Math.hypot(u-11,v-11)<4)k=x%3?.45:1.2
 a.set([...rgb.map(c=>Math.min(255,Math.round(c*k))),255],(y*128+x)*4)}
 let map=new T.DataTexture(a,128,128);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
 return new T.MeshStandardMaterial({map,roughness:.52,metalness:.16,bumpMap:photo('metal_plate'),bumpScale:.075})
}
let enamel=panel([222,247,241],false),armor=[panel([236,102,37],true),panel([49,187,202],true)]
function plate(parent,mat,...args){let o=box(parent,0xffffff,...args);o.material=mat;return o}
const skinMat=new T.MeshStandardMaterial({color:0xd8a68a,roughness:.75})
const hairMat=new T.MeshStandardMaterial({color:0x241d19,roughness:.9})
const shirtMat=new T.MeshStandardMaterial({color:0x222630,roughness:.82})
const faceTex=new T.TextureLoader().load(window.__ASSETS__?.['boss_face.webp']||'./boss_face.webp')
faceTex.colorSpace=T.SRGBColorSpace
const faceMat=new T.MeshStandardMaterial({map:faceTex,roughness:.62})
function makeHeadMesh(){
 const grp=new T.Group()
 const mats=[skinMat,skinMat,hairMat,skinMat,faceMat,hairMat]
 const head=new T.Mesh(new T.BoxGeometry(.78,.84,.74),mats)
 head.castShadow=true;grp.add(head)
 // Subtle brow/ears silhouette
 box(grp,0xd29c7e,-.41,0,-.02,.09,.22,.14)
 box(grp,0xd29c7e,.41,0,-.02,.09,.22,.14)
 return grp
}
let legs=[-1,1].map(x=>{
 const leg=new T.Group();leg.position.set(x*.34,.52,0);bot.add(leg)
 box(leg,0x24324a,0,-.1,0,.4,.84,.48)
 box(leg,0x141820,0,-.45,.08,.42,.18,.62)
 return leg
})
// Torso (dark t-shirt) & neck
box(bot,0x222630,0,1.44,0,1.26,1.16,.68).material=shirtMat
box(bot,0xd8a68a,0,2.08,0,.34,.22,.34).material=skinMat
// Left arm
const leftArm=new T.Group();bot.add(leftArm);leftArm.position.set(-.78,1.82,0)
box(leftArm,0x222630,0,-.16,0,.38,.44,.42).material=shirtMat
box(leftArm,0xd8a68a,0,-.54,.08,.32,.48,.34).material=skinMat
// Right arm (pivoted as `door` for punch/hook animation)
const door=new T.Group();bot.add(door);door.position.set(.78,1.82,0)
const armSleeve=box(door,0x222630,0,-.16,0,.38,.44,.42);armSleeve.material=shirtMat
box(door,0xd8a68a,0,-.54,.12,.33,.5,.36).material=skinMat
box(door,0xd8a68a,0,-.8,.2,.34,.26,.34).material=skinMat
// Detachable Boss Head
const bossHead=makeHeadMesh();bossHead.position.set(0,2.46,0);bot.add(bossHead)
// Iconic bright ceiling light ray above his head
const beamMat=new T.MeshBasicMaterial({color:0xfff4c8,transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false})
const beamHalo=new T.Mesh(new T.CylinderGeometry(.12,.58,3.6,16,1,true),beamMat)
beamHalo.position.set(0,4.5,0);bot.add(beamHalo)
const mobs=[]
let wave,revive,down,swipe,slam,slamCD,pushTime
const thrust=new T.Vector3(),facing=new T.Vector3(),center=new T.Vector3()
function doorStrike(){
 let delta=p.clone().sub(q)
 if(down||delta.length()>3.35||blocked()||delta.normalize().dot(facing)<.72){
   effect('arc',q,0xdfe5e2,2,.26,1,q.clone().add(facing));sound.play('cast',0);return
 }
 contact(q,p,slam?0xff7925:0xffdb96,slam?2.7:2);sound.play('bash')
 const launch=slam&&guard<=0&&slow<=0
 hurt(slam?24:16,slam?'Луч с потолка':'Правый хук')
 if(launch&&!down){
   thrust.copy(delta)
   if(!thrust.lengthSq())thrust.set(0,0,1)
   thrust.multiplyScalar(5.2)
   pushTime=.42
   effect('wave',q,0xfff0a8,3.6,.35,.22)
   msg('Луч с потолка!',1.35)
 }else if(slam&&!down)msg('Луч заблокирован',1)
}
function spawn(lane,side=-1){
 let unit=mobs.find(m=>m.hp<=0&&m.lane===lane&&m.side===side)
 if(!unit){
 let body=new T.Group();scene.add(body)
 let mat=armor[side===1?1:0]
 plate(body,mat,0,.85,0,.82,.73,.65)
 box(body,0x102234,0,.9,.34,.74,.27,.06)
 for(let x of [-1,1]){
 box(body,side===1?0x55ffff:0xff4422,x*.16,.9,.39,.17,.09,.05)
 mesh(body,cone,0xffc855,x*.32,1.31,0,.13,.35,.13)
 plate(body,mat,x*.49,.55,0,.24,.4,.4)
 box(body,0x253345,x*.21,.26,0,.29,.39,.47)}
 const gauge=joint(body,0,1.66)
 box(gauge,0x281727,0,0,0,1,.1,.06)
 let bar=box(gauge,side===1?0x44efff:0xff503c,0,0,.04,.98,.078,.03)
 unit={body,lane,side,limit:60,bar,gauge,pos:body.position};mobs.push(unit)}
 unit.pos.set(lane*1.3,0,side*24);unit.hp=60;unit.cd=0;unit.body.visible=true;unit.bar.scale.x=.98;return unit
}
// Detachable Growing Head Boomerang + Ceiling Light Shockwave.
const iceOrb=makeHeadMesh()
const headAura=new T.Mesh(new T.RingGeometry(.52,.64,28),new T.MeshBasicMaterial({color:0xffe484,transparent:true,opacity:.65,side:T.DoubleSide}))
headAura.rotation.x=-Math.PI/2;headAura.position.y=-.42;iceOrb.add(headAura)
scene.add(iceOrb)
const frost=new T.Mesh(new T.RingGeometry(.9,1,56),new T.MeshBasicMaterial({color:0xffe896,transparent:true,opacity:.85,side:T.DoubleSide}))
frost.rotation.x=-Math.PI/2;scene.add(frost)
const iceVelocity=new T.Vector3()
let orbTimer,orbLife,blastTimer,charge
let headState='idle',headHold=0,headScale=1,headMaxHold=1.4
function resetIce(){
 orbTimer=3.0;blastTimer=4.8;orbLife=charge=0
 headState='idle';headHold=0;headScale=1
 bossHead.visible=true;iceOrb.visible=false;frost.visible=false
}
function startHoldHead(){
 if(headState!=='idle'||orbTimer>0||!bot.visible)return
 headState='hold';headHold=0;headScale=1;headMaxHold=.75+Math.random()*1.65
 bossHead.visible=false;iceOrb.visible=true;iceOrb.scale.setScalar(1)
 sound.play('cast',3);msg('Босс снял голову!',1.1)
}
function throwHead(dirVec){
 if(headState!=='hold')return
 const dir=dirVec.clone();dir.y=0
 if(!dir.lengthSq())dir.set(0,0,1)
 dir.normalize()
 iceVelocity.copy(dir).multiplyScalar(9.6)
 headState='fly';orbLife=2.1
 sound.play('cast',2);msg('Бросок головы ×'+headScale.toFixed(1)+'!',1.0)
}
function iceFight(dt,d){
 orbTimer=Math.max(0,orbTimer-dt);blastTimer=Math.max(0,blastTimer-dt)
 if(!bot.visible){
  charge=0;frost.visible=false
  if(headState!=='idle'){headState='idle';headHold=0;headScale=1;bossHead.visible=true;iceOrb.visible=false}
 }
 // Second attack: Ceiling Light Shockwave (Луч с потолка)
 if(!net&&bot.visible&&!down&&!wind&&d<4.2&&blastTimer<=0&&!charge&&headState==='idle'){
   charge=1.15;frost.position.copy(q);frost.position.y=.105;frost.visible=true;frost.scale.setScalar(4.35);sound.play('cast',4)
 }
 beamMat.opacity=charge>0?.75+.2*Math.sin(t*30):wind&&slam?.65:.24
 if(charge>0){
   charge=Math.max(0,charge-dt);frost.material.opacity=.64+.33*Math.cos(t*22)
   msg('Луч с потолка! Выйди из золотого круга',.2)
   if(!charge){
     if(!down&&Math.hypot(p.x-frost.position.x,p.z-frost.position.z)<4.35&&!blocked())hurt(28,'Луч с потолка')
     if(net?.host)for(let m of mobs)if(m.hp&&(m.side===1||m.camp)&&planar(m.pos,q)<4.35)damageUnit(m,30)
     effect('wave',frost.position,0xffe88c,4.35,.42,.24);pulse(q,0xfff2b2,1.25,2.8);frost.visible=false;blastTimer=6.5;botCD=.6;tone(160,.28)
   }
 }
 // First signature attack: Take off head, grow it in hands, throw, boomerang back!
 if(!net&&bot.visible&&!down&&headState==='idle'&&orbTimer<=0&&d>3.1&&d<16.5&&!blocked()&&!charge&&!wind){
   startHoldHead()
 }
 if(headState==='hold'){
   headHold+=dt
   headScale=1+Math.min(1.85,headHold*.75)
   const fwdX=Math.sin(bot.rotation.y),fwdZ=Math.cos(bot.rotation.y)
   iceOrb.position.set(q.x+fwdX*(.75+.22*headScale),1.52+.16*headScale+Math.sin(t*12)*.05,q.z+fwdZ*(.75+.22*headScale))
   iceOrb.rotation.set(0,bot.rotation.y,Math.sin(t*14)*.08)
   iceOrb.scale.setScalar(headScale)
   iceOrb.visible=true;bossHead.visible=false
   leftArm.rotation.x=-1.15;door.rotation.x=-1.15
   msg('Голова растёт! ×'+headScale.toFixed(1),.16)
   if(!net&&(headHold>=headMaxHold||(d<2.3&&headHold>.45))){
     throwHead(p.clone().sub(q))
   }
 }else{
   leftArm.rotation.x=0;door.rotation.x=0
 }
 if(headState==='fly'){
   orbLife=Math.max(0,orbLife-dt)
   iceOrb.position.addScaledVector(iceVelocity,dt)
   iceOrb.rotation.y+=dt*11;iceOrb.rotation.x+=dt*3.5
   iceOrb.scale.setScalar(headScale)
   let {x,z}=iceOrb.position
   const hitR=.68+.34*headScale
   const dmg=Math.round(16+(headScale-1)*18)
   if(walls.some(([a,b,w,h])=>Math.abs(x-a)<w+.22&&Math.abs(z-b)<h+.22)){
     effect('wave',iceOrb.position,0xffe082,1.4,.28,.2);sound.play('bash');headState='return'
   }else if(!down&&Math.hypot(x-p.x,z-p.z)<hitR){
     pulse(p,0xffd670,1.25+.25*headScale);hurt(dmg,'Бросок головы ×'+headScale.toFixed(1));sound.play('bash');headState='return'
   }else if(net?.host){
     const hitMob=mobs.find(m=>m.hp&&(m.side===1||m.camp)&&Math.hypot(x-m.pos.x,z-m.pos.z)<hitR+.35)
     if(hitMob){damageUnit(hitMob,dmg+8);pulse(hitMob.pos,0xffd670,1.2);sound.play('bash');headState='return'}
     else if(Math.hypot(x-homeBase.pos.x,z-homeBase.pos.z)<2.3+headScale*.25){hitBase(homeBase,dmg+12);pulse(homeBase.pos,0xffd670,1.4);sound.play('bash');headState='return'}
   }
   if(orbLife<=0&&headState==='fly')headState='return'
 }
 if(headState==='return'){
   const target=new T.Vector3(q.x,2.46,q.z)
   const back=target.sub(iceOrb.position)
   const dist=back.length()
   headScale=Math.max(1,headScale-dt*1.8)
   iceOrb.scale.setScalar(headScale)
   iceOrb.rotation.y+=dt*14;iceOrb.rotation.x=0
   if(dist<.75||!bot.visible){
     headState='idle';headHold=0;headScale=1;orbTimer=3.4
     bossHead.visible=bot.visible;iceOrb.visible=false
     if(bot.visible){pulse(q,0xffe896,.9,2.4);sound.play('click')}
   }else{
     iceOrb.position.addScaledVector(back.normalize(),Math.min(dist,15.5*dt))
   }
 }
}
function hurt(n,source){
 if(down>0)return
 if(guard>0&&hero===0){recoil=1;pulse(p,0x75eeff,1.44)}else if(guard<=0){recoil=.78;pulse(p,0xff6336,1.25,.43)}
 if(buffs[0]>t||bag.has('coat'))n=Math.max(1,Math.round(n*(buffs[0]>t?.7:1)*(bag.has('coat')?.85:1)))
 if(guard>0)n=hero===2?0:Math.ceil(n*.25)
 hp=Math.max(0,hp-n);damageSource=source+' −'+n;msg(damageSource);sound.play(guard>0?'shield':'hurt')
 $('hud').animate([{boxShadow:'inset 0 0 60px #fc3929'},{boxShadow:'none'}],360)
 if(!hp){pushTime=0;down=4;reset();p.set(0,0,24);angle=pitch=0}
}
const jelly=new T.MeshPhongMaterial({color:0x23e983,transparent:true,opacity:.7,shininess:95,depthWrite:false})
function releaseSlime(origin,dir,small=false){
 let m=mobs.find(o=>o.slime&&o.small===small&&o.hp<=0)
 if(!m){
   const body=joint(scene),blob=joint(body)
   part(blob,round,jelly,0,.62,0,.85,.67,.8)
   mesh(blob,gem,0xcaff31,0,.56,0,.36,.42,.35)
   for(let sign of [-1,1]){
     mesh(blob,round,0x103940,.28*sign,.78,.71,.095,.14,.06)
     mesh(blob,round,0xffffff,.28*sign,.82,.764,.036)
     mesh(blob,round,0x8af399,.53*sign,.19,.16,.39,.19,.46)
   }
   mesh(blob,round,0xe3fff6,-.28,1.15,.28,.18,.064,.1)
   box(body,0x172827,0,1.54,0,1,.095,.05)
   const bar=box(body,0x7aff6b,0,1.54,.04,.98,.075,.04)
   m={body,blob,pos:body.position,slime:true,small,bar,velocity:new T.Vector3(),limit:small?10:42}
   mobs.push(m)
 }
 m.body.visible=true;m.body.scale.setScalar(small?.48:1)
 m.hp=m.limit;m.bar.scale.x=.98;m.pos.copy(origin);m.pos.y=0
 m.velocity.copy(dir).multiplyScalar(small?3:4.1)
 m.lift=small?.37:1.18;m.hop=.52;m.cd=0;m.blob.position.y=m.lift
 return m
}
function splitSlime(m){
 sound.play('slime',580)
 for(let j=0;j<5;j++){
   let b=j*2*Math.PI/5
   releaseSlime(m.pos,new T.Vector3(Math.sin(b),0,Math.cos(b)),true)
 }
}
function hop(m,dt){
 const {pos:v,blob,small}=m
 m.body.rotation.y=Math.atan2(p.x-v.x,p.z-v.z)
 if(m.hop>0){
   let part=Math.min(m.hop,dt)
   move(v,m.velocity.x*part,m.velocity.z*part)
   m.hop-=part
   let f=m.hop/.52
   blob.position.y=m.lift*f+4*f*(1-f)*(small?.44:.82)
   blob.scale.set(.9,1.15,.9)
   if(m.hop===0){
     m.cd=small?1.45:1.18
     if(planar(v,p)<10){effect('wave',v,0x58fd80,small?1.24:1.72,.26,.15);if(!small)sound.play('slime',265)}
     if(v.distanceTo(p)<(small?1.24:1.72)&&!blocked(v))hurt(small?2:8,small?'Малый слизень':'Слизень')
   }
 }else{
   m.cd-=dt
   let squash=Math.max(0,1-( (small?1.45:1.18)-m.cd)*5)*.4
   blob.scale.set(1+squash,1-squash,1+squash)
   if(m.cd<.23){let w=(.23-m.cd)*1.25;blob.scale.set(1+w,1-w,1+w)}
   if(m.cd<=0){
     m.velocity.subVectors(p,v).clampLength(0,small?2.3:3).multiplyScalar(1/.52)
     m.hop=.52;m.lift=0
   }
 }
 m.bar.position.y=1.54+blob.position.y
 m.body.children[1].position.y=m.bar.position.y
}
function fortress(side){
 const pos=new T.Vector3(0,0,26*side),body=joint(scene,0,0,pos.z)
 const tint=side===1?0x34dfff:0xff3d58
 const core=mesh(body,gem,tint,0,2.25,0,1.03,1.79,1.03)
 core.material.emissive.setHex(side===1?0x006577:0x85001b)
 part(body,new T.CylinderGeometry(1.46,1.8,.5,10),rock,0,.25,0,1,1,1)
 for(let i=0;i<6;i++){
  let a=i*Math.PI/3
  mesh(body,gem,tint,1.23*Math.cos(a),.67,1.23*Math.sin(a),.21,.6,.21)
 }
 const halo=mesh(body,new T.TorusGeometry(1.28,.048,6,36),tint,0,1.57,0,1)
 halo.rotation.x=Math.PI/2
 return {side,pos,body,core,halo,hp:1000,hit:0}
}
const homeBase=fortress(1),enemyBase=fortress(-1)
function hitBase(base,n){
 if(!running)return
 if(planar(base.pos,p)<16){sound.play('crack');pulse(base.pos,base.side===1?0x55eeff:0xff4856,2,1.28)}
 base.hp=Math.max(0,base.hp-n);base.hit=.25
 if(base===homeBase&&t>logUntil)msg('Наш кристалл под атакой!',1.4)
 if(!base.hp){
   base.core.visible=false
   finish(base===enemyBase,base===enemyBase?'Вражеский кристалл разрушен':'Наш кристалл разрушен')
 }
}
function damageBot(n){
 if(!bot.visible)return
 foe=Math.max(0,foe-n)
 if(foe<=110&&level===1){level++;damage+=.2;msg('Уровень 2 · +20% урона')}
 if(!foe){gold+=15;bot.visible=false;revive=5;wind=0;msg('Босс вернётся через 5 с',2)}
}
const bag=new Set(),buffs=[0,0,0]
const boonNames=['Броня','Магия','Скорость'],boonColors=[0xffad36,0x6cfaff,0x88ff75]
const items=[
 ['boots','➤','Сапоги ветра',30,'+12% к скорости бега'],
 ['heart','♥','Сердце оазиса',45,'+40 к запасу HP'],
 ['clock','⌛','Часы жреца',50,'Умения восстанавливаются на 20% быстрее'],
 ['fang','◆','Клык скорпиона',55,'Каждое 4-е попадание по герою наносит ещё 12 урона'],
 ['coat','◈','Латы стража',60,'−15% входящего урона']
]
let comboHits=0
function purchase(id){
 const item=items.find(a=>a[0]===id)
 if(!item||bag.size>=3||bag.has(id)||gold<item[3])return false
 bag.add(id);gold-=item[3]
 if(id==='heart'){max+=40;hp=Math.min(max,hp+40)}
 sound.play('chest');return true
}
function storeItems(){
 pause();modal('Предметы на матч · '+gold+' золота · '+bag.size+'/3',[])
 let list=document.createElement('div');list.className='inventory'
 for(let [id,icon,title,cost,desc] of items){
   const b=document.createElement('button')
   b.innerHTML='<b>'+icon+' '+title+' · '+(bag.has(id)?'✓':cost)+'</b><br>'+desc
   b.disabled=bag.has(id)||bag.size===3||gold<cost
   b.onclick=()=>{if(purchase(id))storeItems()};list.append(b)
 }
 const back=document.createElement('button');back.className='gold';back.textContent='Продолжить';back.onclick=resume
 $('modal').append(list,back)
}
function drop(m){
 if(!m.loot){
  const root=joint(scene),color=boonColors[m.kind]
  let orb=mesh(root,gem,color,0,0,0,.39,.59,.39)
  orb.material=orb.material.clone();orb.material.emissive.setHex(color);orb.material.emissiveIntensity=.7
  mesh(root,hoop,color,0,0,0,.55)
  m.loot=root
 }
 m.loot.position.copy(m.pos);m.loot.visible=true;m.born=t
 pulse(m.pos,boonColors[m.kind]);sound.play('crack')
}
function collect(dt){
 for(let m of camps){
   if(!m.loot?.visible)continue
   const o=m.loot,age=t-m.born,d=planar(o.position,p)
   o.position.y=.88+.14*Math.sin(age*5)+Math.max(0,1-(age-.3)**2*11)
   o.rotation.y=age*3
   if(age>20){o.visible=false;continue}
   if(d<3.5&&!down&&age>.65&&!blocked(o.position)){
     o.visible=false;buffs[m.kind]=t+25
     sound.play('win');effect('wave',p,boonColors[m.kind],1.7,.48,.22)
     msg(['Броня · −30% урона','Магия · восстановление умений +40%','Скорость бега +30%'][m.kind]+' · 25 с',2)
   }
 }
 const text=buffs.map((b,i)=>b>t?boonNames[i]+' '+Math.ceil(b-t)+'с':'').filter(Boolean).join(' · ')
 if($('buff').textContent!==text)$('buff').textContent=text
}
function damageUnit(m,n){
 if(!m.hp)return
 m.hp=Math.max(0,m.hp-n);m.bar.scale.x=.98*m.hp/m.limit
 if(m.hp)return
 m.body.visible=false
 if(m.slime&&!m.small)splitSlime(m)
 if(m.camp){
   m.respawn=28;gold+=25;if(!down)hp=Math.min(max,hp+35);drop(m);msg('+25 золота · Подбери усиление: '+boonNames[m.kind],2)
 }
}
function reinforcements(){
 for(const side of [1,-1]){
  let count=mobs.filter(m=>m.side===side&&m.hp>0).length
  for(const lane of [-1,1,0])if(count++<9)spawn(lane,side)
 }
 wave=14
}
const planar=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function laneAI(m,dt){
 const v=m.pos,ally=m.side===1
 const base=ally?enemyBase:homeBase
 let target=null,range=3.6
 for(const rival of mobs)if(rival.side===-m.side&&rival.hp>0){
  let d=planar(v,rival.pos)
  if(d<range){target=rival;range=d}
 }
 let heroPos=ally?q:p,heroDistance=planar(v,heroPos)
 let fightHero=(ally?bot.visible:!down)&&heroDistance<Math.min(range,2.65)&&Math.abs(heroPos.x)<3.4
 let dest=fightHero?heroPos:target?target.pos:base.pos
 let d=planar(v,dest)
 let close=d<=(dest===base.pos?2.48:1.62)
 let dx=dest.x-v.x,dz=dest.z-v.z
 if(!close){
  if(dest===base.pos&&Math.abs(dz)>4)dx=(m.lane*1.27-v.x)*2,dz=-m.side*2
  let stride=dt*2.55/(Math.hypot(dx,dz)||1)
  move(v,dx*stride,dz*stride)
 }else if(m.cd<=0){
  m.cd=1.15
  contact(v,dest,ally?0x45cfff:0xff8f43,1.28)
  if(planar(p,v)<12&&t>nextClash){sound.play('creep',ally?345:235);nextClash=t+.11}
  if(fightHero){if(ally)damageBot(5);else hurt(4,'Вражеский крип')}
  else if(target)damageUnit(target,4)
  else hitBase(base,10)
 }
 // Keep the three lanes apart when the front line stalls.
 for(const friend of mobs)if(friend!==m&&friend.side===m.side&&friend.hp>0&&planar(v,friend.pos)<.81){
  move(v,(v.x<=friend.pos.x?-1:1)*dt,0)
 }
 m.body.rotation.y=Math.atan2(dx,dz)
 const strike=Math.max(0,(m.cd-.85)/.3)
 m.body.rotation.x=strike*.58-(close&&m.cd<.21?.25:0)
 m.body.rotation.z=strike*(ally?.22:-.22)
 m.body.scale.y=1-.16*strike
 v.y=.07+.055*Math.sin(10*t+m.lane)
 
 m.gauge.rotation.y=angle-m.body.rotation.y
}
const camps=[],campSphere=new T.SphereGeometry(1,10,8)
function camp(x,z,kind){
 const body=joint(scene,x,0,z),pos=body.position
 const tint=[0xff8830,0x6fe7ff,0x90ee50][kind]
 const limit=[132,84,104][kind]
 const name=['Гранитный страж','Ледяной дух','Скарабей'][kind]
 if(kind===0){
  part(body,leaf,rock,0,1.12,0,.92,1.1,.75)
  for(let s of [-1,1])part(body,leaf,carved,s*.97,.91,0,.38,.74,.4)
  mesh(body,gem,tint,0,1.47,.63,.36,.43,.25)
 }else if(kind===1){
  mesh(body,gem,tint,0,1.18,0,.56,.98,.56)
  for(let j=0;j<5;j++)mesh(body,gem,0xdfffff,.73*Math.sin(j*1.257),1,.73*Math.cos(j*1.257),.11,.34,.11)
 }else{
  mesh(body,campSphere,0x167748,0,.62,0,.94,.61,1.05)
  for(let s of [-1,1])for(let j=-1;j<=1;j++)box(body,0x20313d,s*.86,.35,j*.59,.68,.18,.21).rotation.z=-s*.43
  mesh(body,cone,tint,0,1.05,.76,.25,.92,.27).rotation.x=.6
 }
 for(let s of [-1,1])mesh(body,campSphere,0xffdf5c,s*.18,kind===2?.76:1.43,kind===2?.98:.8,.086)
 const gauge=joint(body,0,2.51)
 box(gauge,0x321a23,0,0,0,1.39,.13,.04)
 let bar=box(gauge,tint,0,0,.035,1,.09,.04)
 let warning=new T.Mesh(new T.RingGeometry(.95,1,36),new T.MeshBasicMaterial({color:tint,transparent:true,opacity:.9,side:T.DoubleSide}))
 scene.add(warning);warning.rotation.x=-Math.PI/2;warning.visible=false
 let m={camp:true,name,kind,body,pos,limit,bar,gauge,warning,home:pos.clone()}
 camps.push(m);mobs.push(m)
}
function restoreCamp(m){
 if(m.loot)m.loot.visible=false
 m.hp=m.limit;m.bar.scale.x=.98;m.body.visible=true;m.pos.copy(m.home)
 m.cd=.65;m.prep=0;m.warning.visible=false;m.respawn=0
}
let chill
function wildAI(m,dt){
 const {kind,pos:v,body,home,warning}=m
 if(!m.hp){warning.visible=false;m.respawn-=dt;if(m.respawn<=0)restoreCamp(m);return}
 let active=!down&&planar(home,p)<7&&!blocked(v),d=planar(v,p)
 const radius=[3.3,2.1,1.8][kind]
 m.cd-=dt;body.rotation.y=Math.atan2(p.x-v.x,p.z-v.z);m.gauge.rotation.y=angle-body.rotation.y
 v.y=kind===1?.27+.22*Math.sin(3*t):.045
 if(m.prep>0){
  m.prep=Math.max(0,m.prep-dt)
  const progress=1-m.prep/(kind===0?.95:.68)
  if(kind===0)for(let j=1;j<=2;j++){
    let arm=body.children[j];arm.position.y=.91+1.55*Math.sin(progress*Math.PI)
    arm.rotation.x=-progress*Math.PI
  }
  body.rotation.x=kind===0?-.65*Math.sin(progress*Math.PI):kind===1?0:.52*Math.sin(progress*Math.PI)
  if(kind===1){body.rotation.y+=progress*6.28;v.y+=progress*.75}
  if(kind===2&&m.prep<.23){
    let part=Math.min(1,dt/(m.prep+dt))
    move(v,(warning.position.x-v.x)*part,(warning.position.z-v.z)*part)
  }
  if(!m.prep){
   effect('wave',warning.position,[0xff912b,0x75eaff,0x99f967][kind],radius,.38,.21)
   pulse(warning.position,[0xffae59,0xcdffff,0xd6ff66][kind],.32,1.16)
   sound.play(['sand','ice','bash'][kind])
   if(active&&planar(p,warning.position)<radius){
    hurt([23,11,16][kind],m.name)
    if(kind===1)chill=2
   }
   warning.visible=false;m.cd=[2.4,2,1.7][kind]
  }
 }else if(active&&d<[3,7,4.7][kind]&&m.cd<=0){
  warning.position.copy(kind===0?v:p);warning.position.y=.13;warning.scale.setScalar(radius)
  if(kind===1)effect('bolt',v,0x75ecff,.4,.68,1.56,warning.position)
  warning.visible=true;m.prep=kind===0?.95:.68;msg(m.name+' · '+['Удар по земле','Заморозка','Рывок'][kind],.8)
 }else{
  const dest=active?p:home
  if(planar(v,dest)>(active?[2.1,5,2.9][kind]:.1)){
   let f=dt*2.5/planar(v,dest);move(v,(dest.x-v.x)*f,(dest.z-v.z)*f)
  }
 }
}
for(let side of [-1,1])for(let j=0;j<3;j++)camp(side*14,(j-1)*12,side===1?j:2-j)
function march(dt){
 wave-=dt;if(wave<=0)reinforcements()
 for(let m of mobs){
  if(!running)return
  if(m.camp){wildAI(m,dt);continue}
  if(m.hp<=0)continue
  m.cd-=dt
  if(m.slime)hop(m,dt);else laneAI(m,dt)
 }
}
// Shared geometry, one articulated rig per outfit. Local forward is -Z.
const round=new T.SphereGeometry(1,10,8), barrel=new T.CylinderGeometry(.72,1,1,10)
const hoop=new T.TorusGeometry(1,.07,5,36),crescent=new T.TorusGeometry(1,.09,5,26,Math.PI*1.45)
const heroModels=new Map()
function joint(parent,x=0,y=0,z=0){
 const node=new T.Group();parent.add(node);node.position.set(x,y,z);return node
}
function makeHero(role,k){
 const tank=role===0,mage=role===1
 const cloth=[[0x654734,0x116467,0x352a39,0x345a31,0x141027],[0x987451,0x372975,0xb42333,0x63c9db],[0x594333,0x382150,0xb52632,0x137460]][role][k]
 const trim=k?colors[role][k-1]:0xaa916a
 const shell=k?[[0,0xfff6db,0x403b49,0x835536,0x182036],[0,0x54528c,0xffb04d,0xfafaff],[0,0x19192e,0xffefd7,0x55b987]][role][k]:0x584b40
 const root=joint(scene),body=joint(root,0,.87),head=joint(body,0,.87),arms=[],elbows=[],feet=[],knees=[]
 const wings=[]
 if(tank&&k===4){
  const sun=joint(body,0,1.08,.31)
  const light=new T.MeshBasicMaterial({color:0xffcd56})
  part(sun,hoop,light,0,0,0,.344,.344,.344)
  mesh(sun,new T.CircleGeometry(1,36),0x080719,0,0,-.005,.34)
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6
   mesh(sun,gem,trim,.38*Math.sin(a),.38*Math.cos(a),0,.025,j%3?.066:.112,.028).rotation.z=-a
  }
  for(const side of [-1,1]){
   const wing=joint(body,.29*side,.49,.3)
   wings.push(wing)
   for(let j=0;j<5;j++){
    let x=side*(.38-.04*j),y=.17-.126*j
    mesh(wing,gem,trim,x,y,0,.102,.53-.05*j,.06).rotation.z=side*(-1.01-.19*j)
    mesh(wing,gem,shell,x,y,.029,.063,.4-.05*j,.046).rotation.z=side*(-1.01-.19*j)
   }
   mesh(wing,gem,0x22ede4,0,0,.075,.094,.163,.07)
   box(head,0x2efeff,.108*side,0,-.28,.15,.04,.04).rotation.z=side*.24
  }
  mesh(head,gem,trim,0,-.055,-.29,.092,.19,.1)
 }
 const width=tank?.44:.3
 mesh(body,barrel,cloth,0,.31,0,width,.69,.245).rotation.z=Math.PI
 mesh(body,barrel,0x372936,0,.05,0,width*.93,.13,.25)
 mesh(head,round,0xc58760,0,0,-.045,.245,.29,.235)
 mesh(head,round,shell,0,.06,.035,.278,.3,.267)
 if(tank){
   mesh(head,barrel,shell,0,.18,0,.31,.29,.29)
   mesh(head,barrel,trim,0,.055,0,.32,.05,.3)
 }else if(mage){
   mesh(body,barrel,cloth,0,-.24,0,.46,.89,.35)
   mesh(body,barrel,trim,0,-.65,0,.47,.08,.36)
   mesh(head,round,k===3?0xfff7e5:0x38212a,0,-.2,.2,.215,.42,.15)
 }else{
   mesh(head,cone,cloth,0,.19,.11,.32,.5,.35).rotation.x=.48
   mesh(body,barrel,trim,0,.68,0,.33,.18,.3)
 }
 const cape=joint(body,0,.62,.23)
 mesh(cape,barrel,cloth,0,-.52,0,width*1.17,1.04,.09)
 mesh(cape,barrel,trim,0,-1,0,width*1.18,.07,.1)
 if(k){
   mesh(cape,role===1&&k===1?crescent:hoop,trim,0,-.39,.096,.18)
   mesh(cape,gem,trim,0,-.39,.115,.087,.16,.04)
 }else{
   box(cape,0x94764f,-.1,-.61,.09,.21,.17,.02).rotation.z=.19
   for(let j=0;j<4;j++)box(cape,0xdac59e,-.18+j*.05,-.54,.11,.017,.045,.012)
 }
 for(const side of [-1,1]){
   let leg=joint(root,side*.17,.86),shin=joint(leg,0,-.39)
   feet.push(leg);knees.push(shin)
   mesh(leg,barrel,0x332b31,0,-.2,0,.15,.42,.14)
   mesh(shin,barrel,shell,0,-.19,0,.135,.38,.14)
   box(shin,0x352630,0,-.34,-.05,.24,.18,.36)
   let arm=joint(body,side*width,.52),elbow=joint(arm,0,-.35)
   arms.push(arm);elbows.push(elbow)
   mesh(arm,round,shell,0,0,0,tank?.25:.16,.19,.225)
   mesh(arm,barrel,cloth,0,-.21,0,.13,.34,.13)
   mesh(elbow,barrel,trim,0,-.14,0,.114,.27,.11)
   mesh(elbow,round,0x442e33,0,-.34,0,.105,.13,.1)
   if(role===2||side===1&&!mage){
     mesh(elbow,gem,k?trim:0xa39e92,0,-.36,-.35,tank?.18:.073,tank?.17:.08,.42)
   }
   if(k===3&&tank){
     for(let n=0;n<3;n++)mesh(head,cone,trim,side*(.28+.1*n),.32+n*.06,0,.067,.46,.06).rotation.z=-side*(.95-n*.35)
     for(let n=0;n<3;n++)mesh(arm,gem,0x698631,side*n*.07,.07,.16,.11,.22,.06).rotation.z=-side*.7
   }
   if(tank&&k===2)for(let n=0;n<3;n++)mesh(arm,gem,n===1?trim:shell,side*.07*n,.15,.1*n,.139,.32,.12).rotation.z=-side*.51
   if(tank&&k===1)mesh(arm,barrel,trim,0,-.07,0,.272,.095,.24)
   if(role===2&&k===1)for(let n=0;n<4;n++)mesh(cape,gem,shell,side*(.33+n*.06),-.28-n*.16,0,.115,.38,.08).rotation.z=side*.45
   if(role===2&&k===2){
     mesh(head,cone,0xffece3,side*.18,.29,0,.115,.34,.1).rotation.z=-side*.24
     box(cape,0xfff3dc,side*.19,-.57,.1,.08,1.17,.035).rotation.z=side*.13
   }
   if(role===2&&k===3)mesh(cape,round,0x56c4a7,side*.39,-.45,.16,.19,.56,.06).rotation.z=side*.49
   if(mage&&k===3)mesh(arm,gem,0xbbfcff,.04*side,.13,0,.12,.3,.14).rotation.z=-side*.43
 }
 if(mage&&k===2)mesh(head,hoop,0xffbe34,0,.08,.27,.4)
 const prop=joint(elbows[tank?0:1],0,-.34,0)
 if(tank){
   const face=joint(prop,-.16,0,-.11)
   mesh(face,barrel,trim,0,0,0,.54,.14,.54).rotation.x=Math.PI/2
   mesh(face,barrel,shell,0,0,.04,.49,.13,.49).rotation.x=Math.PI/2
   mesh(face,gem,trim,0,0,.13,.15,.26,.08)
   if(k===4){
    mesh(face,hoop,trim,0,0,.126,.353)
    mesh(face,gem,0x2efeff,0,0,.2,.089,.16,.05)
    for(const side of [-1,1])for(let j=0;j<3;j++)
     mesh(face,gem,trim,side*.23,.095-j*.086,.145,.041,.2-j*.02,.04).rotation.z=-side*1.1
   }
   if(k===1)box(face,trim,0,0,0,.45,1.25,.05)
   if(!k)for(let j=-1;j<=1;j++)box(face,0x905934,j*.24,0,.13,.2,.77,.04)
 }else if(mage){
   box(prop,trim,0,.21,0,.055,1.83,.055)
   mesh(prop,k===1?crescent:k===2?hoop:gem,k?trim:0x957e62,0,1.19,0,.2,.24,.2)
 }
 const textiles=new Map()
 root.traverse(o=>{
  if(!o.isMesh)return
  const c=o.material.color.getHex()
  let id=c===cloth?'quatrefoil_jacquard_fabric':c===0x905934?'oak_wood_planks':c===0x442e33||c===0x352630?'brown_leather':c===shell||c===trim?(tank?'metal_plate':'leather_white'):null
  if(!id)return
  let key=id+c
  if(!textiles.has(key)){
   let mat=o.material.clone();mat.map=photo(id)
   mat.color.multiplyScalar(id==='quatrefoil_jacquard_fabric'?2.6:id==='metal_plate'?2.1:1.6)
   textiles.set(key,mat)
  }
  o.material=textiles.get(key)
 })
 return {wings,root,body,cape,arms,elbows,feet,knees,prop}
}
let rig,action,block,recoil,combo,stride
function dress(){
 if(rig)rig.root.visible=false
 let key=hero*5+skin
 if(!heroModels.has(key))heroModels.set(key,makeHero(hero,skin))
 rig=heroModels.get(key);rig.root.visible=true
 action=null;block=recoil=combo=stride=0
}
const aura=new T.Mesh(hoop,new T.MeshBasicMaterial({color:0x7fffee,transparent:true,depthWrite:false}))
const trail=new T.Mesh(crescent,aura.material.clone())
const shadow=new T.Mesh(new T.CircleGeometry(.55,20),new T.MeshBasicMaterial({color:0x10171b,transparent:true,opacity:.34,depthWrite:false}))
shadow.rotation.x=-Math.PI/2
scene.add(aura,trail,shadow)
// Reuse short-lived meshes and advance only on the game clock.
const fxPool=[],arcGeo=new T.RingGeometry(.78,1,24,1,0,2.25)
const waveGeo=new T.RingGeometry(.88,1,40)
const sparksGeo=new T.OctahedronGeometry()
const UP=new T.Vector3(0,1,0)
function effect(kind,at,color,radius,duration,y=.95,end=null){
 let fx=fxPool.find(x=>!x.node.visible)
 if(!fx){
   if(fxPool.length>=64)return
   let node=new T.Mesh(waveGeo,new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}))
   scene.add(node);fx={node};fxPool.push(fx)
 }
 Object.assign(fx,{kind,origin:at.clone(),radius,duration,start:t,end})
 const o=fx.node
 o.visible=true;o.material.color.setHex(color);o.material.opacity=.95
 o.geometry=kind==='wave'?waveGeo:kind==='arc'?arcGeo:sparksGeo
 fx.origin.y=y;o.position.copy(fx.origin);o.scale.setScalar(.02)
 o.rotation.set(0,0,0)
 if(kind==='arc')fx.yaw=Math.atan2(end.x-at.x,end.z-at.z)
}
function pulse(at,color,y=1,size=.62){
 for(let n=0;n<6;n++){
   const b=n*2.4+t
   effect('spark',at,color,size,.21+.045*n,y,new T.Vector3(Math.cos(b),.8+(n%3)*.48,Math.sin(b)))
 }
}
function advanceFX(){
 for(const fx of fxPool){
   const {node:o,kind,start,duration,origin,end,radius:r}=fx
   if(!o.visible)continue
   const f=(t-start)/duration
   if(f>=1){o.visible=false;continue}
   o.material.opacity=1-f*f
   if(kind==='wave'){
     o.rotation.x=-Math.PI/2;o.scale.setScalar(r*(1-(1-f)**3))
   }else if(kind==='arc'){
     o.rotation.set(-Math.PI/2+.32,fx.yaw,.48+2.3*f,'YXZ')
     o.scale.setScalar(r*(.65+.4*Math.sin(Math.PI*f)))
   }else if(kind==='bolt'){
     const to=end.clone();to.y=effectHeight(end)
     o.position.lerpVectors(origin,to,f);o.position.y+=Math.sin(f*Math.PI)*.48
     o.lookAt(to);o.scale.set(.13,.13,.44)
   }else{
     o.position.copy(origin).addScaledVector(end,r*f)
     o.position.y-=r*f*f*1.7
     o.quaternion.setFromUnitVectors(UP,end.clone().normalize())
     o.scale.set(.055,.22,.055).multiplyScalar(1-f)
   }
 }
}
function contact(from,to,color,size=1.5){
 if(planar(from,p)>16)return
 effect('arc',from,color,size,.23,.92,to)
 pulse(to,color,to===p?1.18:.89,.42)
}
const pending=[]
let nextClash=0
function queueHit(i,v,m,base,dealt){
 const duration=[[.2,0,.36],[.22,.29,.31],[.1,.14,0]][hero][i]
 if(hero===1){
   const source=p.clone().add(new T.Vector3(.52,0,-.36).applyAxisAngle(up,angle))
   effect('bolt',source,[0xd08aff,0xff8844,0x66eeff][i],1,duration,1.74,v)
 }
 pending.push({i,v,m,base,dealt,when:t+duration})
}
function resolveHits(){
 for(let j=pending.length-1;j>=0;j--){
  const {i,v,m,base,dealt,when}=pending[j]
  if(t<when)continue
  pending.splice(j,1)
  if(!running||m&&m.hp<=0||v===q&&!bot.visible)continue
  pop(dealt,i,v);impact(i,v)
  if(base){hitBase(base,dealt);continue}
  if(m){damageUnit(m,dealt);if(!m.hp)gold+=4;continue}
  if(hero===1&&i===2)slow=3
  damageBot(dealt+(bag.has("fang")&&++comboHits%4===0?12:0))
 }
}
function motion(i){
 action={i,start:t,length:[[.56,.45,.74],[.45,.8,.67],[.255,.38,.65]][hero][i]}
 if(!i)combo=1-combo
}
function pose(dt,speed){
 const {root,body,cape,arms,elbows,feet,knees,prop}=rig
 root.position.copy(p);root.rotation.y=angle;root.visible=!down
 shadow.position.copy(p);shadow.position.y=.095;shadow.visible=!down
 stride+=dt*speed*11
 let phase=action?Math.min(1,(t-action.start)/action.length):1
 const i=action?.i??0,a=Math.sin(Math.PI*phase),s=Math.sin(phase*Math.PI*2)*a
 const ward=hero===0&&guard>0
 rig.wings.forEach((wing,j)=>{
  wing.rotation.z=(j?1:-1)*(.052*Math.sin(t*3)+a*.34+(ward?.23:0))
  wing.rotation.y=(j?1:-1)*(-.29+.23*a)
 })
 const windup=Math.sin(Math.PI*Math.min(1,phase/.27))
 const drive=Math.sin(Math.PI*T.MathUtils.clamp((phase-.18)/.52,0,1))
 const across=Math.sin(Math.PI*T.MathUtils.clamp((phase-.32)/.68,0,1))

 block=T.MathUtils.damp(block,ward?1:0,14,dt);recoil=Math.max(0,recoil-dt*5)
 body.position.y=.87+.035*speed*Math.abs(Math.sin(stride))+.012*Math.sin(t*3)
 body.rotation.set(-speed*.12+recoil*.24,0,0)
 cape.rotation.x=-.18-speed*.31+.06*Math.sin(t*5)
 for(let j=0;j<2;j++){
   let w=(j?1:-1)*Math.sin(stride)*speed
   feet[j].rotation.x=.59*w;knees[j].rotation.x=-Math.max(0,-w)*.75
   arms[j].rotation.set(.13-.38*w,0,(j?1:-1)*.14)
   elbows[j].rotation.x=.49
 }
 const [l,r]=arms
 trail.visible=a>.02&&!down;aura.visible=false
 trail.position.copy(p);trail.position.y=1.1;trail.rotation.set(Math.PI/2,angle,0,'YXZ')
 trail.material.opacity=a;trail.scale.setScalar(1+a*.55)
 if(hero===0){
   l.rotation.x=.21+block*1.12+recoil*.46+.26*block*Math.sin(Math.PI*block)
   l.rotation.y=1.14-block*1.35;elbows[0].rotation.x=.25+block*.18
   prop.rotation.x=-l.rotation.x-elbows[0].rotation.x
   prop.rotation.y=.45-block*.45
   trail.material.color.setHex(0xffbd49)
   if(i===0){body.rotation.y=-.48*windup+.86*drive;body.rotation.x-=drive*.31
     r.rotation.x+=1.36*drive-.35*windup;r.rotation.y=-.87*windup+.93*across
     elbows[1].rotation.x+=windup*.84-drive*.4;l.rotation.x+=drive*.42
     trail.rotation.z=1.9*drive-.62;trail.material.opacity=drive}
   if(i===1){trail.visible=false;body.rotation.z=.15*a}
   if(i===2){r.rotation.x+=windup*1.9+drive*1.36;l.rotation.x+=drive;body.rotation.x-=.79*across;body.position.y+=.13*windup-.21*across;trail.visible=false}
   if(block>.03||i===2&&a>.02){
     aura.visible=!down;aura.material.color.setHex(recoil?0xffffff:0x75ddff)
     aura.material.opacity=block*.7+.25*recoil
     aura.rotation.set(0,angle,0);aura.position.set(0,1.25,-.92).applyAxisAngle(up,angle).add(p);aura.scale.setScalar(.81+.08*Math.cos(t*7))
     if(i===2&&a>.02){aura.rotation.x=Math.PI/2;aura.position.copy(p);aura.position.y=.12;aura.scale.setScalar(.3+phase*4.7);aura.material.opacity=a;aura.material.color.setHex(0xffaf42)}
   }
 }else if(hero===1){
   prop.rotation.x=-r.rotation.x-elbows[1].rotation.x
   trail.material.color.setHex([0xe787ff,0xff6840,0x75edff][i])
   if(i===0){r.rotation.x+=drive*1.22;body.rotation.y=.45*drive-.39*windup;elbows[1].rotation.x+=windup*.73;trail.position.set(.51,1.55,-phase*3).applyAxisAngle(up,angle).add(p);trail.rotation.set(0,angle,t*8,'YXZ');trail.scale.setScalar(.25)}
   if(i===1){l.rotation.z-=2.4*drive;r.rotation.z+=2.4*drive;body.rotation.y=.55*s;body.position.y+=.24*a;trail.scale.setScalar(.4+phase*4);trail.rotation.z=t*7}
   if(i===2){l.rotation.x+=1.65*drive;r.rotation.x+=1.25*windup+.74*drive;body.rotation.y=-.5*drive;trail.rotation.set(0,angle,-t*6,'YXZ');trail.position.set(0,1.34,-1.3).applyAxisAngle(up,angle).add(p)}
 }else{
   trail.material.color.setHex([0x83ffdd,0xffb551,0xb780ff][i])
   if(i===0){let side=combo?1:-1;arms[combo].rotation.x+=1.55*drive;arms[combo].rotation.y=side*(across-.67*windup);body.rotation.y=side*(windup*.41-across*.89);body.rotation.x-=drive*.35;trail.rotation.z=side*(phase*4-1.7);trail.rotation.x+=.47*side}
   if(i===1){body.rotation.x-=a*.93;body.rotation.y=Math.PI*2*phase;l.rotation.z-=a;r.rotation.z+=a;trail.rotation.z=phase*6}
   if(i===2){body.position.y-=.22*a;l.rotation.y=-a;r.rotation.y=a;l.rotation.x+=a;r.rotation.x+=a;trail.rotation.z=-phase*7;trail.position.y=phase*2.3}
 }
}
const up=new T.Vector3(0,1,0)
function playerPosition(){return p}
function follow(p=playerPosition()){
 let tilt=.63-pitch*.42,dist=cam.aspect<.8?6.1:5.25
 cam.position.set(0,dist*Math.sin(tilt),dist*Math.cos(tilt)).applyAxisAngle(up,angle).add(p)
 cam.rotation.set(.46-tilt,angle,0,'YXZ');cam.updateMatrixWorld()
 // Fade only scenery between the camera and the avatar.
 const dx=cam.position.x-p.x,dz=cam.position.z-p.z
 for(let base of [homeBase,enemyBase]){
  let x=base.pos.x-p.x,z=base.pos.z-p.z
  let u=(dx*x+dz*z)/(dx*dx+dz*dz)
  base.body.visible=!(u>-.16&&u<1.25&&Math.hypot(x-u*dx,z-u*dz)<1.42)
 }
 for(let o of scenery){
   let x=o.position.x-p.x,z=o.position.z-p.z
   let u=(dx*x+dz*z)/(dx*dx+dz*dz)
   let hide=u>0&&u<1.35&&Math.hypot(x-u*dx,z-u*dz)<o.radius&&o.height>u*cam.position.y
   o.visible=!hide
 }
}
let p=new T.Vector3(),q=bot.position,angle,pitch,hp,max,foe,gold,level,cd,guard,slow,t,botCD,damage,clock,logUntil,wind,damageSource
let walk=[0,0],joy,look,fire,lx,ly,keys={}
function reset(){walk=[0,0];keys={};joy=look=fire=null;$('knob').style.transform=''}
function resize(){let v=visualViewport,w=v?.width||innerWidth,h=v?.height||innerHeight;Object.assign($('app').style,{width:w+'px',height:h+'px',top:(v?.offsetTop||0)+'px',left:(v?.offsetLeft||0)+'px'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(1800000/(w*h))));renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();reset()}
resize();window.onresize=resize;visualViewport?.addEventListener('resize',resize);window.onorientationchange=()=>setTimeout(resize,300);window.onblur=reset
function start(){
 if(skin&&!save.owned.includes(setId(hero,skin)))return menu(hero,0)
 p.set(0,0,26);q.set(0,0,-26);angle=pitch=0;hp=max=stats[hero][0];foe=220;gold=0;level=1;cd=[0,0,0];guard=slow=t=chill=wind=0;botCD=1;damage=1;clock=0;damageSource=''
 bag.clear();buffs.fill(0);comboHits=0;nextRadar=0;lastStep=0;dress();resetIce()
 for(let m of mobs){m.hp=0;m.body.visible=false}
 slam=false;pushTime=slamCD=revive=down=swipe=wave=0;bot.visible=true;bot.scale.y=1;door.rotation.y=0
 for(let m of camps)restoreCamp(m)
 for(let b of [homeBase,enemyBase]){b.hp=1000;b.hit=0;b.core.visible=true}
 reinforcements()
 resume();msg('Сломай красный кристалл · Защищай синий',3);frame(performance.now())
}
function resume(){sound.track('battle');reset();show('hud');running=true;last=performance.now()}
function pause(){sound.track("battle",true);running=false;reset()}
$('play').onclick=start
$('exit').onclick=()=>{if(net&&!net.host){if(confirm('Покинуть матч?'))leaveRoom();return}pause();modal('Пауза',[['Продолжить',resume],['Звук',()=>settings($('exit').onclick)],['Об арене',()=>modal('Синий кристалл — наш, красный — цель.<br>Жёлтые точки — лагеря, белые — усиления.<br>Победа в лагере даёт 25 золота и до 35 HP.<br>Подойди к руне за 20 с. Эффект на 25 с.<br>Крипы выходят каждые 14 с.',[['Назад',$('exit').onclick]])],['Выйти из боя',()=>net?leaveRoom():menu()]])}
$('shop').onclick=storeItems
function msg(s,d=1.3){$('notice').textContent=s;logUntil=t+d}
function finish(win,why){if(!running)return;pause()
 if(net?.host){
  let n=net;n.linkRTC?.send({result:win?"host":"guest"});n.ended=true
  const report=()=>rpc(n,'host',{result:win?'host':'guest'}).catch(()=>{})
  report();setTimeout(report,700)
  if(win){save.wins++;save.chests++;persist()}
  modal(win?'Победа! +1 сундук':'Поражение',[['В меню',()=>{net=null;menu()}]])
  return
 }
 if(win){save.wins++;save.chests++;persist()}sound.play(win?'win':'loss');modal((win?'Победа! +1 сундук':'Поражение')+'<br>'+why,[['Ещё бой',start],['В меню',()=>menu()]])}
function move(v,x,z){for(let axis of ['x','z']){let old=v[axis];v[axis]+=axis==='x'?x:z;if(Math.hypot(v.x,v.z*.72)>21.5||walls.some(([a,b,w,h])=>Math.abs(v.x-a)<w+.4&&Math.abs(v.z-b)<h+.4))v[axis]=old}}
function blocked(target=q){return blockedBetween(p,target)}
function blockedBetween(p,target){return walls.some(([x,z,w,h])=>{for(let i=1;i<32;i++)if(Math.abs(p.x+(target.x-p.x)*i/32-x)<w&&Math.abs(p.z+(target.z-p.z)*i/32-z)<h)return true;return false})}
const names=[['Таран','Щит','Гром'],['Искра','Нова','Лёд'],['Выпад','Рывок','Тень']]
function effectHeight(target){
 const m=mobs.find(o=>o.pos===target)
 return m?.slime?(m.blob.position.y+.62)*m.body.scale.y:target===q?1.5:.9
}
function impact(i,target){
 let c=[['#ffda89','','#ff9417'],['#e697ff','#fe579e','#87faff'],['#75ffcf','#dc9bff','']][hero][i]
 let base=[[120,0,72],[680,370,980],[320,490,0]][hero][i]
 sound.play('strike',base);pulse(target,c,effectHeight(target));if(hero===1&&i===2)effect('wave',target,0x90ffff,1.6,.44,.17)
 let v=target.clone();v.y=effectHeight(target);v.project(cam)
 if(v.z>1)return
 for(let j=0;j<9;j++){
 let b=document.createElement('i'),r=40+Math.random()*47
 Object.assign(b.style,{position:'absolute',left:50+50*v.x+'%',top:50-50*v.y+'%',width:i?'7px':'4px',height:'4px',background:c,boxShadow:'0 0 10px '+c,borderRadius:'50%'})
 $('hud').append(b);b.animate([{transform:'scale(2)'},{opacity:0,transform:'translate('+r*Math.cos(j*.698)+'px,'+r*Math.sin(j*.698)+'px)'}],360);setTimeout(()=>b.remove(),360)}
 let mark=document.createElement('div')
 Object.assign(mark.style,{position:'absolute',left:50+50*v.x+'%',top:50-50*v.y+'%',width:hero===2?'33vmin':'13vmin',height:hero===2?'3px':'13vmin',border:'3px solid '+c,borderRadius:'50%',boxShadow:'0 0 18px '+c})
 $('hud').append(mark);mark.animate([{transform:'translate(-50%,-50%) rotate(-38deg) scale(.15)'},{transform:'translate(-50%,-50%) rotate(-38deg) scale('+(i?2.7:1.3)+')',opacity:0}],300);setTimeout(()=>mark.remove(),300)
}
function pop(n,i,target){let v=target.clone();v.y=effectHeight(target)+.6;v.project(cam);if(v.z>1)return;let b=document.createElement('div');b.className='float';b.textContent=names[hero][i]+' −'+n;b.style.color=i?'#ffda68':'#ffffff';b.style.left=(50+50*v.x)+'%';b.style.top=Math.max(35,50-50*v.y)+'%';$('hud').append(b);b.animate([{opacity:1},{opacity:0,transform:'translate(-50%,-70px)'}],600);setTimeout(()=>b.remove(),610)}
function attack(i){
 if(net&&!net.host){guestAction(i);return}
 if(!running||down>0||cd[i]>0||(!i&&action?.i&&t-action.start<action.length*.6))return
 let [,,reach,n,delay]=stats[hero]
 cd[i]=i?(i===1?5:8):delay;motion(i);sound.play('cast',hero*3+i)
 if(hero===0&&i===1){guard=3;return msg('Щит · −75% урона',3)}
 if(hero===2&&i===2){guard=2;effect("wave",p,0xbc74ff,1.9,.45,.23);return msg('Тень · уклонение',2)}
 if(hero===2&&i===1){
  for(let k=0;k<23;k++){move(p,-.21*Math.sin(angle),-.21*Math.cos(angle));if(k%4===0)effect('wave',p,0x84fafa,.69,.26,.15)}
 }


 if(i){reach=hero===1?21:5;n=hero===0?53:36}
 const targets=mobs.filter(m=>m.hp>0&&m.side!==1).map(m=>({m,v:m.pos}))
 targets.push({v:enemyBase.pos,base:enemyBase})
 if(bot.visible)targets.push({v:q})
 let candidates=targets.filter(o=>{
 let v=o.v,d=o.d=p.distanceTo(v)
 let aim=(-(v.x-p.x)*Math.sin(angle)-(v.z-p.z)*Math.cos(angle))/Math.max(.01,d)
 o.rank=d+(1-aim)*3
 return d<=reach&&!blocked(v)&&(aim>=(hero===1?.93:.42)||d<=1.75||i&&hero!==1)
 }).sort((a,b)=>a.rank-b.rank)
 if(!candidates.length){if(t>logUntil)msg('Вне цели',.5);return}
 n=Math.round(n*damage)
 for(let {v,m,base} of (i&&!(hero===1&&i===2)?candidates:candidates.slice(0,1))){
 const dealt=m?.side&&!i?Math.round(20*damage):n
 queueHit(i,v,m,base,dealt)
 }
}
function stick(e){let r=$('stick').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,a=Math.max(r.width*.32,Math.hypot(x,y));walk=[x/a,y/a];$('knob').style.transform='translate('+walk[0]*63+'%,'+walk[1]*63+'%)'}
$('app').onpointerdown=e=>{
 if(!playing()||['shop','exit'].includes(e.target.id))return
 let id=e.pointerId;e.target.setPointerCapture(id)
 if(e.target.closest('#stick')){joy=id;stick(e)}
 else if(e.target.id==='attack'){fire=id;attack(0)}
 else if(e.target.id==='skill1')attack(1)
 else if(e.target.id==='skill2')attack(2)
 else if(look==null){look=id;lx=e.clientX;ly=e.clientY}
}
window.onpointermove=e=>{if(!playing())return;if(e.pointerId===joy)stick(e);if(e.pointerId===look){angle-=(e.clientX-lx)*.008;pitch=T.MathUtils.clamp(pitch-(e.clientY-ly)*.005,-.63,.63);lx=e.clientX;ly=e.clientY}}
window.onpointerup=window.onpointercancel=window.onlostpointercapture=e=>{let id=e.pointerId;if(id===joy){walk=[0,0];joy=null;$('knob').style.transform=''}if(look===id)look=null;if(fire===id)fire=null}
function playing(){return running||!!(net&&!net.host&&net.active&&!net.ended&&!net.failed)}
function rotateCamera(dt){
 angle+=dt*2.35*((keys.ArrowLeft||0)-(keys.ArrowRight||0))
 pitch=T.MathUtils.clamp(pitch+dt*1.25*((keys.ArrowUp||0)-(keys.ArrowDown||0)),-.63,.63)
}
window.onkeydown=e=>{
 if(!playing()||e.metaKey||e.altKey||e.ctrlKey)return
 if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault()
 keys[e.code]=1;if(e.repeat)return
 if(['KeyW','KeyA','KeyS','KeyD'].includes(e.code))flushInput()
 if(e.code==='Space'&&net&&!net.host)guestAction(0)
 if(e.code==='KeyQ')attack(1);if(e.code==='KeyE')attack(2)}
window.onkeyup=e=>{keys[e.code]=0;flushInput()}
document.onvisibilitychange=()=>{reset();if(document.hidden&&running)$('exit').click()}
const radar=$('radar').getContext('2d')
let nextRadar=0
function drawRadar(){
 if(!radar||t<nextRadar)return
 nextRadar=t+.12
 const c=radar
 c.clearRect(0,0,160,208)
 c.fillStyle='#0e1d27bb';c.fillRect(0,0,160,208)
 c.fillStyle='#dfc39344';c.fillRect(72,12,16,184)
 for(let [x,z,w,h] of walls){
   c.fillStyle='#d0bca377';c.fillRect(80+3.3*(x-w),104+3.3*(z-h),6.6*w,6.6*h)
 }
 function dot(v,r,color){
  c.beginPath();c.fillStyle=color;c.arc(80+v.x*3.3,104+v.z*3.3,r,0,Math.PI*2);c.fill()
 }
 for(let b of [homeBase,enemyBase])dot(b.pos,b.hit>0?11:8,b===homeBase?'#38daff':'#ff5346')
 for(let m of mobs)if(m.hp>0)dot(m.pos,m.camp?5.6:3.2,m.camp?'#ffca5e':m.side===1?'#5be5ff':'#ff827b')
 for(let m of camps)if(m.loot?.visible)dot(m.loot.position,7,'#fff')
 if(bot.visible)dot(q,6,'#ff3026')
 if(net&&!net.host||!down){
  const viewer=net&&!net.host?q:p
  c.save();c.translate(80+viewer.x*3.3,104+viewer.z*3.3);c.rotate(-angle)
  c.beginPath();c.moveTo(0,-11);c.lineTo(7,7);c.lineTo(0,4);c.lineTo(-7,7);c.closePath()
  c.fillStyle='#fff';c.lineWidth=2;c.strokeStyle='#000';c.stroke();c.fill();c.restore()
 }
}
let last=0,raf
function frame(now){
 cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)
 if(!running)return
 if(net?.host&&performance.now()-net.stamp>4500){$('notice').textContent='Ждём друга…';logUntil=t;last=now;return}
 let dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;t+=dt;clock+=dt
 if(clock>=1){clock--;gold+=1}
 collect(dt)
 cd=cd.map((a,i)=>Math.max(0,a-dt*(i?1+(buffs[1]>t?.4:0)+(bag.has('clock')?.2:0):1)));guard-=dt;slow-=dt;botCD-=dt
 if(t>logUntil)$('notice').textContent=''
 let x=walk[0]+(keys.KeyD||0)-(keys.KeyA||0),z=walk[1]+(keys.KeyS||0)-(keys.KeyW||0),speed=stats[hero][1]*(1+(buffs[2]>t?.3:0)+(bag.has("boots")?.12:0))*(chill>0?.5:1)*dt/Math.max(1,Math.hypot(x,z))
 if(!down&&(x||z)&&t-lastStep>.34){lastStep=t;sound.play('step')}
 rotateCamera(dt)
 if(pushTime>0&&!down){
 let part=Math.min(pushTime,dt)/.38;move(p,thrust.x*part,thrust.z*part);pushTime=Math.max(0,pushTime-dt)
 }else if(!down)move(p,(x*Math.cos(angle)+z*Math.sin(angle))*speed,(z*Math.cos(angle)-x*Math.sin(angle))*speed)
 if(down>0){
 down=Math.max(0,down-dt)
 if(!down){hp=max;guard=2;msg('Возрождение · Защита 2 с')}
 else msg(damageSource+' · Возрождение '+Math.ceil(down)+' с',.15)
 }
 if(revive>0){
 revive=Math.max(0,revive-dt)
 if(!revive){bot.visible=true;foe=220;q.set(0,0,-24);botCD=1;slam=false;slamCD=wind=slow=swipe=0}
 }
 chill-=dt
 march(dt)
 if(!running)return
 let d=p.distanceTo(q)
 iceFight(dt,d)
 if(bot.visible){
 slamCD-=dt
 if(net?.host)pilot(dt);else{
 const defend=!down&&planar(p,enemyBase.pos)<10&&q.z>p.z+5
 const engage=!down&&d<5.5&&Math.abs(p.x)<3.2&&!blocked()
 const defender=mobs.filter(m=>m.side===1&&m.hp>0&&planar(q,m.pos)<4.6).sort((a,b)=>planar(q,a.pos)-planar(q,b.pos))[0]
 const dest=engage?p:defend?enemyBase.pos:defender?defender.pos:homeBase.pos
 const dir=dest.clone().sub(q);dir.y=0
 let step=(slow>0?1:4.2)*dt
 let walking=dir.length()>(engage?2.05:defender?1.85:2.65)&&wind<=0&&!charge
 if(walking){dir.normalize();move(q,dir.x*step,dir.z*step)}
 legs.forEach((l,i)=>l.rotation.x=walking?Math.sin(t*10+i*Math.PI)*.54:0)
 if(!wind)bot.lookAt(dest.x,0,dest.z)
 if(!defend&&!engage&&!walking&&botCD<=0&&!wind&&!charge){
   if(defender)damageUnit(defender,20)
   else hitBase(homeBase,36)
   contact(q,dest,0xfca430,2.4);if(planar(p,q)<14)sound.play('bash');swipe=.32;botCD=1.3
   if(!running)return
 }
 if(engage&&d<2.95&&botCD<=0&&!wind&&!charge){
   slam=slamCD<=0
   facing.copy(p).sub(q).normalize()
   if(!facing.lengthSq())facing.set(0,0,1)
   wind=slam?.88:.58
   if(slam)tone(170,.42)
 }
 }
 if(wind>0){
   msg(slam?'⚠ Луч с потолка! Шаг в сторону':'Правый хук!',.15)
   if(slam&&wind>.53&&wind-dt<=.53){
     releaseSlime(q,facing);sound.play('slime')
   }
   wind=Math.max(0,wind-dt)
   if(!wind){botCD=1.35;swipe=.32;if(net?.host)fridgeHit();else doorStrike();if(slam)slamCD=5}
 }
 bot.rotation.x=wind>0?-.24*Math.sin(Math.PI*wind/(slam?.88:.58)):swipe*.9
 bot.rotation.z=charge>0?.035*Math.sin(t*33):-.12*swipe
 bot.scale.y=charge>0?1-.18*Math.sin(Math.PI*charge/1.25):1

 armSleeve.material=wind&&slam?armor[0]:shirtMat
 swipe=Math.max(0,swipe-dt)
 door.rotation.y=-1.65*(wind?Math.min(1,((slam?.88:.58)-wind)*3):swipe/.32)
 }
 follow()
 resolveHits();advanceFX();if(!running)return
 if(fire!=null||keys.Space)attack(0)
 if(!running)return
 pose(dt,Math.min(1,Math.hypot(x,z)));for(let b of [homeBase,enemyBase]){
  b.hit=Math.max(0,b.hit-dt);b.core.rotation.y=t;b.core.position.y=2.25+.17*Math.sin(2*t);b.core.material.emissiveIntensity=1+b.hit*8
  b.halo.position.y=1.8+.73*Math.sin(t*2)
 }
 $('hp').textContent='♥ '+Math.max(0,hp)+'/'+max+' · Ур.'+level
 $('enemy').textContent=revive?'Возврат '+Math.ceil(revive)+' с':'Босс '+foe
 if($('score').dataset.hp!==homeBase.hp+'-'+enemyBase.hp){$('score').dataset.hp=homeBase.hp+'-'+enemyBase.hp;$('score').innerHTML='<span style="color:#60efff">◆ '+homeBase.hp+'</span>　<span style="color:#ff877f">'+enemyBase.hp+' ◆</span>'}
 $('shop').textContent='⚒ '+gold
 for(let i=1;i<=2;i++)$('skill'+i).textContent=cd[i]?cd[i].toFixed(1):skills[hero][i-1]
 $('attack').style.opacity=cd[0]?.65:1
 if(net?.host&&net.conn?.open&&net.remote?.seq!==net.lastSentInput){
  try{net.conn.send(statePacket())}catch{}net.sentAt=performance.now();net.lastSentInput=net.remote?.seq
 }
 drawRadar();renderer.render(scene,cam)
}

// Invitation and authoritative two-player simulation. Secrets stay in the fragment.
let net=null
const ticket=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>n.toString(16).padStart(2,'0')).join('')
function leaveRoom(){
 const n=net
 try{n?.conn?.close()}catch{}
 try{n?.peer?.destroy()}catch{}
 net=null;pause();reset()
 if(n&&!n.host)try{window.history.replaceState(null,'',window.location.pathname+window.location.search)}catch{}
 $('shop').hidden=false;$('attack').textContent='Атака';menu()
}
function showInvite(){
 const link=net.link
 modal('Комната 1 / 2 · Ты играешь за героя<br>Отправь ссылку другу — он зайдёт за Босса.',[['Поделиться',async()=>{
  try{if(navigator.share)await navigator.share({title:'Осколок · 1 на 1 против Босса',url:link})
  else await navigator.clipboard.writeText(link)}catch{}
 }],['Копировать ссылку',async()=>{
  try{await navigator.clipboard.writeText(link);$('modal').firstChild.textContent='Скопировано · Ждём друга…'}
  catch{const ta=document.createElement('textarea');ta.value=link;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');$('modal').firstChild.textContent='Скопировано · Ждём друга…'}catch{}ta.remove()}
 }],['Закрыть комнату',leaveRoom]])
}
$('room').onclick=()=>{
 if(skin&&!save.owned.includes(setId(hero,skin))){menu(hero,0);return}
 if(typeof window.Peer==='undefined'){
  modal('Онлайн 1 на 1 работает после публикации на GitHub Pages (нужен доступ к PeerJS).',[['Понятно',()=>menu()]])
  return
 }
 const n=net={host:true,id:ticket(),seq:0}
 modal('Создание комнаты…',[['Отмена',leaveRoom]])
 try{
  const peer=n.peer=new window.Peer('oskolok-'+n.id,{debug:0})
  peer.on('open',()=>{
   if(net!==n)return
   const base=window.location.href.split('#')[0]
   n.link=base+'#duel='+n.id+'.'+(egypt?'temple':'forest')
   showInvite()
  })
  peer.on('connection',conn=>{
   if(net!==n||n.conn){conn.close();return}
   n.conn=conn
   conn.on('open',()=>{
    if(net!==n)return
    n.connected=true
    const sendLoop=()=>{
     if(net!==n||n.ended||n.failed||!n.conn?.open)return
     if(n.active){
      const now=performance.now()
      if(now-(n.sentAt||0)>=45){try{n.conn.send(statePacket())}catch{}n.sentAt=now}
     }
     setTimeout(sendLoop,20)
    }
    sendLoop()
   })
   conn.on('data',msg=>{if(net===n&&!n.ended)receivePacket(n,msg)})
   conn.on('close',()=>{if(net===n&&!n.ended){n.failed=true;pause();modal('Друг отключился',[['В меню',leaveRoom]])}})
  })
  peer.on('error',err=>{
   if(net===n&&!n.ended){n.failed=true;pause();modal('Ошибка сети: '+(err?.type||'нет связи'),[['В меню',leaveRoom]])}
  })
 }catch(e){if(net===n)modal('Не удалось создать комнату',[['Назад',leaveRoom]])}
}
function inviteScreen(){
 const match=/^#duel=([a-f0-9]{8,32})\.(temple|forest)$/.exec(window.location?.hash||'')
 if(!match)return
 if((match[2]==='temple')!==egypt){try{localStorage.setItem('arena',match[2])}catch{}window.location.reload();return}
 const id=match[1]
 const n=net={host:false,id,seq:Date.now()*100,press:[0,0,0]}
 modal('Игра с другом · Ты за Босса<br>Сломай синий кристалл. Защищай красный.<br>Атака — Хук · Q — Луч · E — Снять и кинуть голову',[['Войти',()=>{
  if(typeof window.Peer==='undefined'){modal('PeerJS не загрузился. Проверь интернет.',[['В меню',leaveRoom]]);return}
  modal('Подключение к другу…',[['В меню',leaveRoom]])
  try{
   const peer=n.peer=new window.Peer({debug:0})
   peer.on('open',()=>{
    if(net!==n)return
    const conn=n.conn=peer.connect('oskolok-'+n.id,{reliable:false})
    conn.on('open',()=>{
     if(net!==n)return
     n.connected=true;angle=Math.PI;pitch=0;reset();n.wait=true;pullGuest(n)
     const sendLoop=()=>{
      if(net!==n||n.ended||n.failed||!n.conn?.open)return
      try{n.conn.send(controls(n))}catch{}
      setTimeout(sendLoop,32)
     }
     sendLoop()
    })
    conn.on('data',msg=>{if(net===n&&!n.ended)receivePacket(n,msg)})
    conn.on('close',()=>{if(net===n&&!n.ended){n.failed=true;pause();modal('Соединение потеряно',[['В меню',leaveRoom]])}})
   })
   peer.on('error',err=>{
    if(net===n&&!n.ended){n.failed=true;modal('Комната не найдена или закрыта',[['В меню',leaveRoom]])}
   })
  }catch(e){if(net===n)modal('Ошибка подключения',[['В меню',leaveRoom]])}
 }],['В меню',leaveRoom]])
}
const roundNet=x=>Math.round(x*100)/100
let nextUnitId=0
function statePacket(){
 const units=mobs.filter(m=>m.hp>0).map(m=>[m.side||0,m.lane??0,m.small?1:0,m.camp?camps.indexOf(m):-1,roundNet(m.pos.x),roundNet(m.pos.y),roundNet(m.pos.z),roundNet(m.body.rotation.y),m.hp,m.slime?roundNet(m.blob.position.y):0,roundNet(m.body.rotation.x),m.netId??=++nextUnitId])
 return {seq:++net.seq,echo:net.processedAt,locked:!!(wind||charge),speed:slow>0?2:4.8,t,running,hero,skin,hp,max,foe,down,revive,a:angle,p:p.toArray(),q:q.toArray(),yaw:bot.rotation.y,door:door.rotation.y,h:homeBase.hp,e:enemyBase.hp,units,cd:[botCD,slamCD,headState==='hold'?0:orbTimer],action,combo,guard,orb:headState!=='idle'?[roundNet(iceOrb.position.x),roundNet(iceOrb.position.y),roundNet(iceOrb.position.z),roundNet(headScale),headState==='hold'?1:0]:null,frost:charge?frost.position.toArray():null}
}
function controls(n){
 const input=[walk[0]+(keys.KeyD||0)-(keys.KeyA||0),walk[1]+(keys.KeyS||0)-(keys.KeyW||0)]
 return {seq:++n.seq,sent:performance.now(),input,angle,press:n.press,fire:fire!=null||!!keys.Space}
}
function receivePacket(n,msg){
 if(!msg||msg.lobby)return
 if(msg.result&&!n.host){guestFinish(n,msg);return}
 if(!Number.isSafeInteger(msg.seq)||msg.seq<=(n.lastSeq||0))return
 const now=performance.now()
 if(n.host){
  if(!Array.isArray(msg.input)||!Array.isArray(msg.press))return
  n.remote=msg
  if(!n.active){n.active=true;n.used=[0,0,0];start()}
 }else{
  if(!Array.isArray(msg.units)||!Array.isArray(msg.q))return
  if(!n.active){
   n.active=true;n.wait=false;show('hud');$('shop').hidden=true;$('attack').textContent='Хук';sound.track('battle')
   hero=msg.hero;skin=msg.skin;t=msg.t;dress();resetIce();nextRadar=0
  }
  n.snapshot=msg
  if(msg.echo)n.rtt=Math.max(0,now-msg.echo)
 }
 n.lastSeq=msg.seq;n.stamp=now
}
function flushInput(){
 const n=net
 if(!n||n.host||!n.active||n.failed||n.ended||!n.conn?.open)return
 try{n.conn.send(controls(n))}catch{}
}
function guestFinish(n,msg){
 n.ended=true;reset();sound.track('grove')
 let win=msg.result==='guest'
 if(win&&!localStorage.getItem('won-'+n.id)){
 save.wins++;save.chests++;persist();localStorage.setItem('won-'+n.id,'1')}
 modal(win?'Победа! +1 сундук':'Поражение · Кристалл разрушен',[['В меню',leaveRoom]])
}
function guestAction(i){
 if(net?.press){
  net.press[i]++;flushInput()
  const s=net.snapshot
  if(s?.running&&!s.revive&&!s.locked&&s.cd[i]<=0){
   net.localStrike={i,at:performance.now()}
   sound.play(i===2?'cast':'bash',i===2?3:0)
  }
 }
}
function pilot(dt){
 const n=net,r=n.remote
 if(!r||performance.now()-n.stamp>1200)return
 n.processedAt=r.sent
 const clamp=x=>Number.isFinite(x)?Math.max(-1,Math.min(1,x)):0
 let x=clamp(r.input?.[0]),z=clamp(r.input?.[1]),yaw=Number.isFinite(r.angle)?r.angle:Math.PI
 let step=(slow>0?2:4.8)*dt/Math.max(1,Math.hypot(x,z))
 const pressed=j=>{
  const v=r.press?.[j]
  if(!Number.isSafeInteger(v)||v===n.used[j])return false
  n.used[j]=v;return true
 }
 if(!wind&&!charge){
  move(q,(x*Math.cos(yaw)+z*Math.sin(yaw))*step,(z*Math.cos(yaw)-x*Math.sin(yaw))*step)
  bot.rotation.y=yaw+Math.PI
  legs.forEach((l,j)=>l.rotation.x=(x||z)?Math.sin(t*10+j*Math.PI)*.52:0)
  if(pressed(2)){
   if(headState==='idle'&&orbTimer<=0)startHoldHead()
   else if(headState==='hold')throwHead(new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)))
  }else if(pressed(1)&&slamCD<=0&&headState==='idle'){
   slam=true;wind=.82;facing.set(-Math.sin(yaw),0,-Math.cos(yaw));tone(170,.42)
  }else if((pressed(0)||r.fire)&&botCD<=0&&headState==='idle'){
   slam=false;wind=.32;facing.set(-Math.sin(yaw),0,-Math.cos(yaw))
  }
 }
}
function fridgeHit(){
 const victim=mobs.filter(m=>m.hp&&(m.side===1||m.camp)&&planar(m.pos,q)<3.3&&!blockedBetween(q,m.pos)&&m.pos.clone().sub(q).normalize().dot(facing)>.32).sort((a,b)=>planar(q,a.pos)-planar(q,b.pos))[0]
 if(!down&&planar(p,q)<3.35&&p.clone().sub(q).normalize().dot(facing)>.72){doorStrike();return}
 if(victim){damageUnit(victim,slam?38:20);contact(q,victim.pos,0xffb640,2)}
 else if(planar(q,homeBase.pos)<3.55&&homeBase.pos.clone().sub(q).normalize().dot(facing)>0){hitBase(homeBase,slam?52:32);contact(q,homeBase.pos,0xffb640,2)}
}
function pullGuest(n){
 if(net!==n||n.ended||n.failed)return
 requestAnimationFrame(()=>pullGuest(n))
 const s=n.snapshot;if(!s)return
 const now=performance.now(),dt=Math.min(.06,(now-(n.frame||now))/1000);n.frame=now
 rotateCamera(dt)
 const fresh=n.rendered!==s
 if(fresh){
  if(!n.rendered){q.fromArray(s.q);p.fromArray(s.p);n.adjust=new T.Vector3();n.remoteHero=new T.Vector3();n.history=[]}
  n.remoteHero.fromArray(s.p)
  if(n.remoteHero.distanceTo(p)>5)p.copy(n.remoteHero)
  const ack=s.echo||now
  while(n.history.length&&n.history[0].at<=ack)n.history.shift()
  const corrected=n.adjust.fromArray(s.q)
  if(s.running&&!s.revive&&!s.locked)for(const h of n.history)move(corrected,h.dx,h.dz)
  corrected.sub(q)
  if(n.adjust.length()>3.5||s.revive||!s.running){q.fromArray(s.q);n.adjust.set(0,0,0);n.history.length=0}
  n.rendered=s;t=Math.max(t||0,s.t);hp=s.hp;foe=s.foe;down=s.down;revive=s.revive;guard=s.guard;combo=s.combo;action=s.action
  homeBase.hp=s.h;enemyBase.hp=s.e;bot.visible=foe>0
  n.units??=new Map()
  for(let [id,m] of n.units)if(!s.units.some(u=>u[11]===id)){m.hp=0;m.body.visible=false;n.units.delete(id)}
  for(let [side,lane,small,index,x,y,z,yaw,health,lift,rx,id] of s.units){
   let m=n.units.get(id)
   if(!m){m=index>=0?camps[index]:side?spawn(lane,side):releaseSlime(center,center,!!small);n.units.set(id,m);m.pos.set(x,y,z);m.goal=new T.Vector3()}
   m.goal.set(x,y,z);m.hp=health;m.body.visible=true;m.body.rotation.set(rx,yaw,0);m.bar.scale.x=.98*health/m.limit
   if(m.slime)m.blob.position.y=lift
  }
  iceOrb.visible=!!s.orb;bossHead.visible=bot.visible&&!s.orb
  if(s.orb){iceOrb.position.set(s.orb[0],s.orb[1],s.orb[2]);iceOrb.scale.setScalar(s.orb[3]||1)}
  frost.visible=!!s.frost;if(s.frost){frost.position.fromArray(s.frost);frost.scale.setScalar(4.35)}
  if(n.oldHP>foe)sound.play('hurt');n.oldHP=foe
  door.rotation.y=s.door;bot.rotation.y=s.yaw
  $('hp').textContent=revive?'Возврат '+Math.ceil(revive):'♥ '+foe+'/220'
  $('enemy').textContent=classes[hero]+' '+hp
  $('score').textContent='🔵 '+s.h+' ◆ '+s.e+' 🔴'
  const holding=!!(s.orb&&s.orb[4])
  ;['attack','skill1','skill2'].forEach((k,i)=>$(k).textContent=i===2&&holding?'Бросок!':s.cd[i]>0?s.cd[i].toFixed(1):['Хук','Луч','Голова'][i])
 }
 const smooth=1-Math.exp(-dt*24)
 p.lerp(n.remoteHero,smooth)
 for(const m of n.units.values()){
  if(m.pos.distanceToSquared(m.goal)>16)m.pos.copy(m.goal)
  else m.pos.lerp(m.goal,smooth)
  if(m.gauge)m.gauge.rotation.y=angle-m.body.rotation.y
 }
 if(s.running&&!s.revive&&now-n.stamp<1200){
  if(!s.locked){
   const x=walk[0]+(keys.KeyD||0)-(keys.KeyA||0),z=walk[1]+(keys.KeyS||0)-(keys.KeyW||0)
   const step=(s.speed||4.8)*dt/Math.max(1,Math.hypot(x,z))
   const dx=(x*Math.cos(angle)+z*Math.sin(angle))*step,dz=(z*Math.cos(angle)-x*Math.sin(angle))*step
   move(q,dx,dz)
   if(dx||dz)n.history.push({at:now,dx,dz})
   while(n.history.length&&now-n.history[0].at>1200)n.history.shift()
   bot.rotation.y=angle+Math.PI
   legs.forEach((l,j)=>l.rotation.x=(x||z)?Math.sin(now*.01+j*Math.PI)*.5:0)
  }
  const blend=1-Math.exp(-dt*6)
  move(q,n.adjust.x*blend,n.adjust.z*blend)
  n.adjust.multiplyScalar(1-blend)
 }
 if(s.running)t=Math.min(s.t+.18,t+dt)
 if(!n.meter||now-n.meter>750){
  $('status').textContent='PeerJS'+(n.rtt?' · '+Math.round(n.rtt)+' мс':'')
  n.meter=now
 }
 let saved=angle;angle=s.a;pose(dt,.4);angle=saved
 follow(q);drawRadar()
 $('notice').textContent=!s.running?'Ведущий на паузе':now-n.stamp>2500?'Ждём ведущего…':''
 renderer.render(scene,cam)
}
inviteScreen()

const gift=/^#gift=([a-f0-9]{32})$/.exec(window.location?.hash||'')
if(gift)claimGift(gift[1])
