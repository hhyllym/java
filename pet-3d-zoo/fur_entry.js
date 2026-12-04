import * as THREE from 'three';
import { GLTFLoader } from './GLTFLoader.js';

const BASE_B64 = window.__BASE_B64__;
const PROXY_B64 = window.__PROXY_B64__;

// 直接把 base64 解成 ArrayBuffer，绕开 CSP 对 data: URI fetch 的拦截
function b64ToBuffer(b64){
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

const stage = document.getElementById('stage');
const loading = document.getElementById('loading');
const stat = document.getElementById('stat');

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a1b33);

const hemi = new THREE.HemisphereLight(0xffffff, 0x6a4a5a, 2.0);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(3, 5, 4);
scene.add(key);
const fill = new THREE.DirectionalLight(0xffd9e8, 1.0);
fill.position.set(-4, 1, -3);
scene.add(fill);

const camera = new THREE.PerspectiveCamera(38, innerWidth/innerHeight, 0.01, 100);

// 平滑 value noise：随机格点 + 双线性插值，毛束连续成丝，不再是逐像素颗粒
function makeNoiseTexture(size=256, cells=14){
  const c=document.createElement('canvas'); c.width=c.height=size;
  const ctx=c.getContext('2d');
  const grid=new Float32Array((cells+1)*(cells+1));
  for(let i=0;i<grid.length;i++) grid[i]=Math.random();
  const img=ctx.createImageData(size,size);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const gx=x/size*cells, gy=y/size*cells;
    const x0=Math.floor(gx), y0=Math.floor(gy);
    const fx=gx-x0, fy=gy-y0;
    const sx=fx*fx*(3-2*fx), sy=fy*fy*(3-2*fy);
    const a=grid[y0*(cells+1)+x0]*(1-sx)+grid[y0*(cells+1)+x0+1]*sx;
    const b=grid[(y0+1)*(cells+1)+x0]*(1-sx)+grid[(y0+1)*(cells+1)+x0+1]*sx;
    const v=a*(1-sy)+b*sy;
    const idx=(y*size+x)*4;
    const val=Math.floor(v*255);
    img.data[idx]=img.data[idx+1]=img.data[idx+2]=val; img.data[idx+3]=255;
  }
  ctx.putImageData(img,0,0);
  const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.magFilter=THREE.LinearFilter;
  t.minFilter=THREE.LinearMipmapLinearFilter;
  return t;
}
const noiseTex = makeNoiseTexture();

let proxyMesh=null;
// 更细更密：单层更短、层数更多、频率更高
const params={len:0.015, layers:22, den:0.40, on:true};
const MODEL_SCALE = 1.25;
let furGroup=null;
const furMats=[];

function disposeGroup(g){ g.traverse(o=>{ if(o.material) (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose()); }); }

function buildFur(){
  if(furGroup){ furGroup.parent && furGroup.parent.remove(furGroup); disposeGroup(furGroup); furGroup=null; }
  furMats.length=0;
  if(!params.on || params.layers<=0 || !proxyMesh){ stat.textContent='毛发已关闭'; return; }
  furGroup = new THREE.Group();
  const layers = params.layers;
  for(let i=1;i<=layers;i++){
    const t = i/layers;
    // 根部贴合模型色，毛尖更亮；后续 shader 再做根部到尖部的渐变
    const mat = new THREE.MeshStandardMaterial({ color:0xfff8f2, roughness:1.0, metalness:0.0, side:THREE.DoubleSide });
    mat.onBeforeCompile = (sh)=>{
      sh.uniforms.uT={value:t};
      sh.uniforms.uLen={value:params.len/MODEL_SCALE};
      sh.uniforms.uDen={value:params.den};
      sh.uniforms.uNoise={value:noiseTex};
      sh.uniforms.uTime={value:0};
      mat.userData.shader=sh;
      furMats.push(mat);

      // 顶点：沿法线外扩 + 重力弯曲下垂 + 轻微风摆（都随层高平方增长，毛梢最软）
      sh.vertexShader='uniform float uT;\nuniform float uLen;\nuniform float uTime;\nvarying vec3 vFurPos;\nvarying vec3 vNrm;\n'+sh.vertexShader;
      sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n'+
        ' vFurPos=position;\n'+
        ' vNrm=normalize(normalMatrix*normal);\n'+
        ' vec3 N=normalize(normal);\n'+
        ' float k=uT*uT;\n'+
        ' vec3 G=vec3(0.0,-1.0,0.0);\n'+
        ' vec3 tg=G-N*dot(G,N);\n'+
        ' transformed+=N*uLen*uT;\n'+
        ' transformed+=tg*uLen*k*0.55;\n'+
        ' float sway=sin(uTime*1.4+position.x*7.0+position.z*5.0)*0.03+sin(uTime*0.6+position.y*5.0)*0.015;\n'+
        ' transformed+=vec3(sway,0.0,sway*0.7)*k*uLen*4.0;');

      // 片元：平滑噪声 fbm 分层阈值，形成连续的绒丝柱
      sh.fragmentShader='uniform float uT;\nuniform float uDen;\nuniform sampler2D uNoise;\nvarying vec3 vFurPos;\nvarying vec3 vNrm;\n'+
        'float fbm(vec2 uv){ float v=0.0,a=0.55; for(int j=0;j<3;j++){ v+=a*texture2D(uNoise,uv).r; uv*=2.03; a*=0.5; } return v/0.9625; }\n'+sh.fragmentShader;
      sh.fragmentShader=sh.fragmentShader.replace('#include <alphatest_fragment>',
        '#include <alphatest_fragment>\n'+
        ' vec2 _uv=vec2(vFurPos.x+vFurPos.z*0.85, vFurPos.y)*78.0;\n'+
        ' float _n=fbm(_uv);\n'+
        ' if(_n < uT*uDen) discard;');
      // 根部暖白 -> 毛尖亮白，边缘 fresnel 柔光，整体柔和过渡
      sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>',
        ' float _fres=pow(1.0-abs(dot(normalize(vNrm),normalize(vViewPosition))),2.0);\n'+
        ' vec3 _root=vec3(0.965,0.945,0.93);\n'+
        ' vec3 _tip=vec3(1.0,0.99,0.985);\n'+
        ' vec3 _fur=mix(_root,_tip,uT)+vec3(_fres*0.10*uT);\n'+
        ' gl_FragColor.rgb=mix(gl_FragColor.rgb,_fur,0.7);\n'+
        '#include <dithering_fragment>');
    };
    mat.customProgramCacheKey=()=> 'fursoft_'+i;
    furGroup.add(new THREE.Mesh(proxyMesh.geometry, mat));
  }
  furGroup.scale.copy(proxyMesh.scale);
  furGroup.position.copy(proxyMesh.position);
  scene.add(furGroup);
  stat.textContent=`绒毛层 ${layers} · 长度 ${params.len.toFixed(3)} · 重力垂坠 + 风摆 · 代理 ${(proxyMesh.geometry.index.count/3/1000).toFixed(0)}k × ${layers}`;
}

const loader=new GLTFLoader();
let baseDone=false, proxyDone=false;
function maybeReady(){ if(baseDone&&proxyDone){ loading.style.display='none'; buildFur(); } }

loader.parse(b64ToBuffer(BASE_B64), '', (gltf)=>{
  const box=new THREE.Box3().setFromObject(gltf.scene);
  const size=box.getSize(new THREE.Vector3()), ctr=box.getCenter(new THREE.Vector3());
  const s=MODEL_SCALE/Math.max(size.x,size.y,size.z);
  gltf.scene.scale.setScalar(s);
  gltf.scene.position.copy(ctr).multiplyScalar(-s);
  gltf.scene.traverse(o=>{ if(o.isMesh) o.material.side=THREE.DoubleSide; });
  scene.add(gltf.scene); baseDone=true; maybeReady();
}, e=>{ loading.textContent='模型加载失败: '+e.message; console.error(e); });

loader.parse(b64ToBuffer(PROXY_B64), '', (gltf)=>{
  gltf.scene.traverse(o=>{ if(o.isMesh) proxyMesh=o; });
  const box=new THREE.Box3().setFromObject(gltf.scene);
  const size=box.getSize(new THREE.Vector3()), ctr=box.getCenter(new THREE.Vector3());
  const s=MODEL_SCALE/Math.max(size.x,size.y,size.z);
  gltf.scene.scale.setScalar(s);
  gltf.scene.position.copy(ctr).multiplyScalar(-s);
  proxyDone=true; maybeReady();
}, e=>{ loading.textContent='代理加载失败: '+e.message; console.error(e); });

const bind=(id,vid,key,fmt)=>{
  const el=document.getElementById(id), v=document.getElementById(vid);
  el.oninput=()=>{ params[key]=parseFloat(el.value); v.textContent=fmt(params[key]); buildFur(); };
};
bind('len','vLen','len',x=>x.toFixed(3));
bind('layer','vLayer','layers',x=>String(x));
bind('den','vDen','den',x=>x.toFixed(2));
document.getElementById('rebuild').onclick=buildFur;
document.getElementById('toggle').onclick=function(){ params.on=!params.on; this.textContent=params.on?'关闭毛发（对比）':'开启毛发'; buildFur(); };

let yaw=0, pitch=0.05, dist=2.5, dragging=false, px=0, py=0, autoRotate=true;
renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;px=e.clientX;py=e.clientY;autoRotate=false;});
addEventListener('pointerup',()=>dragging=false);
addEventListener('pointermove',e=>{ if(!dragging)return; yaw+=(e.clientX-px)*0.006; pitch+=(e.clientY-py)*0.006; pitch=Math.max(-0.6,Math.min(0.9,pitch)); px=e.clientX; py=e.clientY; });
renderer.domElement.addEventListener('wheel',e=>{ dist=Math.max(1.3,Math.min(5,dist+e.deltaY*0.002)); },{passive:true});

function loop(t){
  requestAnimationFrame(loop);
  if(autoRotate) yaw+=0.004;
  for(const m of furMats){ const sh=m.userData.shader; if(sh) sh.uniforms.uTime.value=t*0.001; }
  camera.position.set(Math.sin(yaw)*Math.cos(pitch)*dist, Math.sin(pitch)*dist+0.05, Math.cos(yaw)*Math.cos(pitch)*dist);
  camera.lookAt(0,0,0);
  renderer.render(scene,camera);
}
loop(0);
addEventListener('resize',()=>{ camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight); });
