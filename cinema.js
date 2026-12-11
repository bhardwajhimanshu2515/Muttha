import * as T from './three.module.js';
const sections=[...document.querySelectorAll('section')];
const rail=document.querySelector('#rail'), fallback=document.querySelector('#fallback'), canvas=document.querySelector('#world');
const marks=[0,1.7,4,8,12,18];
const count=304, fps=15; const frames=new Map(), busy=new Set(), failures=new Map();
const controls=sections.map((s,i)=>{const b=document.createElement('button');b.setAttribute('aria-label','Explore '+s.id);b.onclick=()=>s.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});rail.append(b);return b;});
let renderer,texture,scene,camera,mesh;
try{
 renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 renderer.outputColorSpace=T.SRGBColorSpace; renderer.setClearColor(0xf3f1ed,1);
 scene=new T.Scene();camera=new T.OrthographicCamera(-1,1,1,-1,0,2);camera.position.z=1;
 texture=new T.Texture();texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;
 mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:texture,toneMapped:false}));scene.add(mesh);
}catch(e){renderer=null}
function resize(){if(!renderer)return;const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;renderer.setSize(w,h,false);const viewport=w/h;let source=16/9;mesh.scale.set(Math.max(1,source/viewport),Math.max(1,viewport/source),1);if(texture.image)renderer.render(scene,camera)}
addEventListener('resize',resize);resize();
const path=i=>'./frames/f'+String(i+1).padStart(4,'0')+'.webp';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;const lowData=!!navigator.connection?.saveData;let desired=0, displayed=-1, pending=0, lastTime=0;
function show(i){if(i===displayed||!frames.has(i))return;displayed=i;const img=frames.get(i);if(renderer){texture.image=img;texture.needsUpdate=true;renderer.render(scene,camera);if(!canvas.classList.contains('ready')){canvas.classList.add('ready');resize()}}else fallback.src=img.src}
function fetchFrame(i){if(i<0||i>=count||frames.has(i)||busy.has(i)||pending>=8||(failures.get(i)||0)>2)return;busy.add(i);pending++;const img=new Image();img.decoding='async';img.onload=()=>{busy.delete(i);pending--;frames.set(i,img);if(i===desired||displayed<0)show(i);if(!document.body.classList.contains('tour-ended'))pump()};img.onerror=()=>{busy.delete(i);pending--;failures.set(i,(failures.get(i)||0)+1);pump()};img.src=path(i)}
function pump(){const priority=[desired];for(let d=1;d<=(lowData?5:10);d++)priority.push(desired+d,desired-d);for(let d=11;!lowData&&d<=22;d+=2)priority.push(desired+d,desired-d);for(const i of priority){if(pending>=8)break;fetchFrame(i)}if(frames.size>48){const keys=[...frames.keys()].sort((a,b)=>Math.abs(b-desired)-Math.abs(a-desired));for(const k of keys.slice(0,frames.size-40))if(k!==displayed)frames.delete(k)}}
function position(){let y=scrollY;let index=0;while(index<sections.length-1&&y>=sections[index+1].offsetTop)index++;let start=sections[index].offsetTop,end=index<sections.length-1?sections[index+1].offsetTop:sections[index].offsetTop+sections[index].offsetHeight-innerHeight;let t=Math.max(0,Math.min(1,(y-start)/Math.max(1,end-start)));let time=marks[index]+t*((marks[index+1]??20.2)-marks[index]);return {index,time}}
let current=0;function tick(now){document.body.classList.toggle('tour-ended',document.getElementById('corporate-intro').getBoundingClientRect().top<=85);const {index,time}=position();const dt=Math.min(50,now-(lastTime||now));lastTime=now;current=reduced?marks[index]:current+(time-current)*(1-Math.exp(-dt/85));if(Math.abs(time-current)<.012)current=time;const i=Math.max(0,Math.min(count-1,Math.round(current*fps)));if(i!==desired){desired=i;if(!document.body.classList.contains('tour-ended'))pump()}if(frames.has(i))show(i);else{for(let d=1;d<=5;d++){if(frames.has(i-d)){show(i-d);break}if(frames.has(i+d)){show(i+d);break}}}
controls.forEach((b,k)=>{b.classList.toggle('active',index===k);if(index===k)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});sections.forEach((s,k)=>s.querySelector('.copy').classList.toggle('active',index===k));document.querySelector('#chapter').textContent=String(index+1).padStart(2,'0')+' / 06 · '+sections[index].id.toUpperCase();document.querySelector('#progress').style.width=(time/20.2*100)+'%';requestAnimationFrame(tick)}
pump();requestAnimationFrame(tick);
