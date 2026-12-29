import * as T from './lib/three.module.js';
import {Head,heading,screenAngle} from './head2.js';
import {Studio,wrap} from './link2.js';
const $=i=>document.getElementById(i),P=new URLSearchParams(location.search),V=(x,y,z)=>new T.Vector3(x,y,z);
// ---- 설정(폰에 남는다)
const cfg={stereo:true,warp:true,inch:5.8,ipd:63,smooth:false,glass:'v2'};
const HOST=(location.hash.match(/^#(172\.30\.(?:\d|1[0-5])\.\d{1,3}:58\d{3})$/)||[])[1]; // 조종 화면이 열어 준 창인가
try{const o=JSON.parse(localStorage.getItem('beatvr')||'{}');for(const k in cfg)if(typeof o[k]===typeof cfg[k])cfg[k]=o[k]}catch(e){say('저장된 설정을 읽지 못해 처음 값으로 시작해요')}
for(const k in cfg){const e=$(k);if(typeof cfg[k]==='boolean')e.checked=cfg[k];else e.value=cfg[k];e.onchange=()=>{if(typeof cfg[k]==='boolean')cfg[k]=e.checked;else if(typeof cfg[k]==='number'){const v=+e.value;if(v>=+e.min&&v<=+e.max)cfg[k]=v;else e.value=cfg[k]}else cfg[k]=e.value.trim();save();layout()}}
function save(){try{localStorage.setItem('beatvr',JSON.stringify(cfg))}catch(e){say('설정을 저장하지 못했어요')}}
let mt;function say(s,ms=4000){$('msg').textContent=s;$('msg').style.opacity=s?1:0;clearTimeout(mt);if(s)mt=setTimeout(()=>$('msg').style.opacity=0,ms)}
// ---- 그리개
const R=new T.WebGLRenderer({canvas:$('c'),antialias:false,alpha:false,powerPreference:'high-performance'});R.autoClear=false;R.outputColorSpace=T.LinearSRGBColorSpace;R.info.autoReset=false;
const S=new T.Scene();S.matrixWorldAutoUpdate=false;
const U={t:{value:0},sun:{value:V(-.289,.788,.544).normalize()},fil:{value:V(-.251,.242,-.937).normalize()},top:{value:V(.05,.33,.86)},hor:{value:V(.47,.72,.97)},eye:{value:V(0,0,0)},atl:{value:null},bit:{value:null},sh:{value:null},sm:{value:new T.Matrix4()},shOn:{value:0},fade:{value:1},tun:{value:0}};
const FOG='float fg=smoothstep(26.,72.,-mv.z);';
const LIT=`uniform vec3 sun,fil,top,hor;varying vec3 vA,vS;varying vec4 vQ;varying float vG;uniform mat4 sm;
void lit(vec3 c,vec3 e,vec3 n,vec4 w){vec3 sky=mix(hor*.55,mix(hor,top,.35),n.y*.5+.5);vA=c*(sky*.72+vec3(1.,.9,.78)*.5*max(dot(n,fil),0.))+e;vS=c*vec3(1.,.92,.79)*1.02*max(dot(n,sun),0.);vQ=sm*w;}`;
const SHF=`precision highp float;precision highp sampler2DShadow;uniform sampler2DShadow sh;uniform float shOn;uniform vec3 hor;varying vec3 vA,vS;varying vec4 vQ;varying float vG;
float shade(){vec3 p=vQ.xyz*.5+.5;if(shOn<.5||p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.)return 1.;return texture(sh,vec3(p.xy,p.z-.0022));}
vec3 enc(vec3 c){return pow(clamp(c,0.,1.),vec3(.4545));}`;
const M={
 pal:new T.ShaderMaterial({uniforms:U,vertexShader:`attribute vec4 col;attribute float fl;varying float vF;${LIT}
 void main(){vec4 w=modelMatrix*vec4(position,1.);vec4 mv=viewMatrix*w;${FOG}vG=fg;vec3 c=col.rgb*col.rgb;lit(c*(1.-min(col.a*2.2,1.)*.45),c*col.a*2.52,normalize(mat3(modelMatrix)*normal),w);vF=fl;gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform float t;varying float vF;${SHF}
 void main(){vec3 c=vA+vS*shade();if(vF>=0.){float x=fract((vF-t*5.)/8.);c+=vec3(1.,.82,.35)*2.6*smoothstep(.86,.98,x)*(1.-smoothstep(.985,1.,x));}gl_FragColor=vec4(enc(mix(c,hor,vG)),1.);}`}),
 bit:new T.ShaderMaterial({uniforms:U,vertexShader:`varying vec2 vU;${LIT}void main(){vec4 w=modelMatrix*vec4(position,1.);vec4 mv=viewMatrix*w;${FOG}vG=fg;lit(vec3(1.),vec3(.38),normalize(mat3(modelMatrix)*normal),w);vU=uv;gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform sampler2D bit;varying vec2 vU;${SHF}void main(){vec3 k=texture2D(bit,vU).rgb;gl_FragColor=vec4(enc(k*k*(vA+vS*shade())),1.);}`}),
 flat:new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,premultipliedAlpha:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,vertexShader:`varying vec2 vU;varying float vG;void main(){vec4 mv=viewMatrix*modelMatrix*vec4(position,1.);${FOG}vG=fg;vU=uv;gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform sampler2D atl;varying vec2 vU;varying float vG;void main(){gl_FragColor=texture2D(atl,vU)*(1.-vG);}`}),
 bill:new T.ShaderMaterial({uniforms:U,transparent:true,premultipliedAlpha:true,side:T.DoubleSide,vertexShader:`attribute vec2 off;uniform vec3 eye;varying vec2 vU;varying float vG;void main(){vec3 c=(modelMatrix*vec4(position-vec3(off,0.),1.)).xyz;vec3 r=normalize(vec3(eye.z-c.z,0.,c.x-eye.x)+vec3(1e-5,0.,0.));vec4 mv=viewMatrix*vec4(c+r*off.x+vec3(0.,off.y,0.),1.);${FOG}vG=fg;vU=uv;gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform sampler2D atl;varying vec2 vU;varying float vG;void main(){vec4 c=texture2D(atl,vU);if(c.a<.03)discard;gl_FragColor=c*(1.-vG);}`}),
 sky:new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,depthTest:false,vertexShader:`varying vec3 vP;void main(){vP=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,fragmentShader:`uniform vec3 top,hor;varying vec3 vP;void main(){float h=normalize(vP).y;gl_FragColor=vec4(pow(mix(hor,top,smoothstep(-.02,.55,h)),vec3(.4545)),1.);}`}),
 fade:new T.ShaderMaterial({uniforms:U,transparent:true,depthTest:false,depthWrite:false,vertexShader:`varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`uniform float fade,tun;varying vec2 q;void main(){gl_FragColor=vec4(0.,0.,0.,max(fade,tun*smoothstep(.45,.85,length(q))));}`}),
 dep:new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})};
const ord={sky:-10,pal:0,bit:0,flat:2,bill:3};
{const s=new T.Mesh(new T.SphereGeometry(1,24,16),M.sky);s.frustumCulled=false;s.renderOrder=-10;S.add(s);const f=new T.Mesh(new T.PlaneGeometry(2,2),M.fade);f.frustumCulled=false;f.renderOrder=99;S.add(f);M.fq=f}
// ---- 불러오기
const PL={},MV=[];let ST=[],bitG,meshes,bytes=0;
async function get(u,ty){const r=await fetch(u);if(!r.ok)throw new Error(u+' '+r.status);const b=await r.blob();bytes+=b.size;return ty==='json'?JSON.parse(await b.text()):ty==='buf'?b.arrayBuffer():b}
async function tex(u,aniso){const b=await get(u);const im=await createImageBitmap(b,{premultiplyAlpha:'premultiply',colorSpaceConversion:'none'});const t=new T.Texture(im);t.flipY=false;t.colorSpace=T.NoColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=Math.min(aniso,R.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t}
async function load(){const[j,b,a,k]=await Promise.all([get('data/scene.json','json'),get('data/scene.bin','buf'),tex('data/atlas.webp',4),tex('data/bit.webp',2),document.fonts.load('800 40px Paperlogy','가')]);U.atl.value=a;U.bit.value=k;ST=j.st;
 meshes=n=>{const g=new T.Group();for(const d of j.meshes[n]||[]){const e=new T.BufferGeometry(),A=(nm,C,o,it,no,cnt=it)=>{const s=C.BYTES_PER_ELEMENT;const q=new T.InterleavedBuffer(new C(b,o,d.nv*it),it);e.setAttribute(nm,new T.InterleavedBufferAttribute(q,cnt,0,no))};
  A('position',Int16Array,d.p,4,true,3);if(d.n!=null)A('normal',Int8Array,d.n,4,true,3);if(d.col!=null)A('col',Uint8Array,d.col,4,true);if(d.f!=null)A('fl',Float32Array,d.f,1,false);if(d.uv!=null)A('uv',Uint16Array,d.uv,2,true);
  if(d.o!=null){const o=new Float32Array(b,d.o,d.nv*2).map(v=>v/d.s);e.setAttribute('off',new T.BufferAttribute(o,2))}
  e.setIndex(new T.BufferAttribute(new Uint16Array(b,d.i,d.ni),1));e.boundingSphere=new T.Sphere(V(0,0,0),d.k==='bill'?2.2:1.7321);const m=new T.Mesh(e,M[d.k]);m.scale.setScalar(d.s);m.position.fromArray(d.c);m.renderOrder=ord[d.k];m.userData.k=d.k;g.add(m)}return g};
 // 이름표는 크기 곱(d.s)이 modelMatrix 에 있으므로 셰이더에서 길이를 다시 곱해 준다
 M.bill.vertexShader=M.bill.vertexShader.replace('vec3 r=','float sc=length(modelMatrix[0].xyz);vec3 r=').replace('c+r*off.x+vec3(0.,off.y,0.)','c+r*off.x*sc+vec3(0.,off.y*sc,0.)');
 PL.ground=meshes('PZ_ground');S.add(PL.ground);
 for(const s of ST){const g=new T.Group();g.position.set(s.x,0,s.z);g.rotation.y=s.rot*Math.PI/180;for(const p of['PZ_','FL_','BB_'])g.add(meshes(p+s.id));S.add(g);PL[s.id]=g;s.m=null}
 j.movers.forEach((q,i)=>{const g=new T.Group();g.add(meshes('MV_'+q.n),meshes('MF_'+q.n));g.position.fromArray(q.p);PL[q.pl].add(g);MV.push({...q,g,i})});
 bitG=new T.Group();const m=meshes('bit');m.scale.setScalar(1.75);bitG.add(m);S.add(bitG);ui();S.updateMatrixWorld(true)}
// ---- 바라보기 단추
const BT=[],uiG=new T.Group();let ring,dot,note;
function label(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.textAlign='center';g.textBaseline='middle';const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.premultiplyAlpha=true;return{t,draw(...a){g.clearRect(0,0,w,h);f(g,...a);t.needsUpdate=true}}}
const top=(geo,o)=>{const m=new T.Mesh(geo,new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,premultipliedAlpha:!!o.map,...o}));m.renderOrder=50;m.frustumCulled=false;return m};
function ui(){S.add(uiG);const mk=(id,w,h,yaw,pit,d,col)=>{const L=label(512,Math.round(512*h/w),(g,a,b)=>{const H=g.canvas.height;g.fillStyle=col;g.beginPath();g.roundRect(4,4,504,H-8,44);g.fill();g.fillStyle=col==='#D97757'?'#1c0f08':'#fff';g.font='800 74px Paperlogy,sans-serif';g.fillText(a,256,b?H*.34:H/2,470);if(b){g.font='800 50px Paperlogy,sans-serif';g.fillText(b,256,H*.72,470)}});const m=top(new T.PlaneGeometry(w,h),{map:L.t});uiG.add(m);const b={id,m,L,yaw:yaw*Math.PI/180,pit:pit*Math.PI/180,d,w,h,on:true};BT.push(b);return b};
 mk('next',.86,.36,-27,-20,2.4,'#D97757');mk('prev',.62,.3,43,-20,2.4,'#2a3a6b');mk('rec',.7,.24,0,-46,2.2,'#2a3a6b').L.draw('정면 맞추기');
 dot=top(new T.CircleGeometry(.0045,20),{color:0xffffff});dot.renderOrder=61;const bk=top(new T.RingGeometry(.0045,.0068,24),{color:0x14233b});bk.renderOrder=60;ring=top(new T.RingGeometry(.021,.03,48,1,Math.PI/2,-Math.PI*2),{color:0xffffff,side:T.DoubleSide});ring.renderOrder=62;{const b=top(new T.RingGeometry(.018,.033,48),{color:0x14233b});b.renderOrder=60;ring.add(b)}dot.add(bk);S.add(dot,ring);
 const L=label(1024,160,(g,a)=>{g.fillStyle='rgba(12,20,44,.92)';g.beginPath();g.roundRect(4,4,1016,152,50);g.fill();g.fillStyle='#fff';g.font='800 60px Paperlogy,sans-serif';g.fillText(a,512,82,960)});note=top(new T.PlaneGeometry(1.1,.172),{map:L.t});note.L=L;note.visible=false;S.add(note)}
// ---- 있는 자리
const view={pos:V(0,1.6,0),yaw:0,i:0,mode:'menu'},head=new Head();let link=null,alone=false,quiet=0,fx=null,arr=0,dark=0;
const names={desk:'키보드',bits:'0과 1',usb:'1역 USB',trace:'회로 선',chipset:'2역 칩셋',flat:'칩셋이 잇는 곳',vrm:'3역 전원부',cpu:'4역 CPU',ram:'5역 RAM',ssd:'6역 SSD',gpu:'7역 그래픽카드',out:'8역 모니터 단자',lan:'9역 LAN',bios:'시작 BIOS',cmos:'시계 CMOS',end:'정리'};
const EYE=1.6,tmp=V(0,0,0),q0=new T.Quaternion(),YA=V(0,1,0);
function setEnv(i){const e=ST[i].env;U.top.value.fromArray(e[0]);U.hor.value.fromArray(e[1])}
function near(){for(const s of ST){const d=Math.hypot(s.x-view.pos.x,s.z-view.pos.z);PL[s.id].visible=d<52}shadow()}
function place(i){view.i=i;const s=ST[i],r=s.rot*Math.PI/180;setEnv(i);view.pos.set(0,s.fv+EYE,3.5).applyAxisAngle(YA,r);view.pos.x+=s.x;view.pos.z+=s.z;view.yaw=r;
 bitG.visible=true;bitG.position.set(-1.9,s.fb+.875,.4).applyAxisAngle(YA,r);bitG.position.x+=s.x;bitG.position.z+=s.z;bitG.rotation.y=r+Math.atan2(1.9,3.1);arr=now();doors=0;
 names2(i);near()}
function names2(i){const n=ST[i+1],p=ST[i-1];BT[0].L.draw(n?'다음 ▶':'처음으로',names[(n||ST[0]).id]);BT[1].on=!!p;if(p)BT[1].L.draw('◀ 이전',names[p.id])}
function blink(f){if(fx)return false;fx={t:now(),f,done:false};return true}
const go=i=>{if(blink(()=>place((i+ST.length)%ST.length)))click('go'+i)};
let clicks=[],sent=-9;const click=s=>{clicks.push(s);if(clicks.length>50)clicks.shift()};
function press(id){if(view.mode==='follow'&&!alone&&id!=='rec'){if(link.driver){click('C'+id);link.cmd(id);sent=now()}return}if(id==='next')go(view.i+1);else if(id==='prev'){if(view.i>0)go(view.i-1)}else if(id==='rec'){click('rec');blink(()=>{if(view.mode==='follow'&&!alone&&bw)view.yaw=bw.front;head.recenter()})}}
// ---- 스튜디오 따라가기. 고개 방향(view.yaw)은 처음 들어올 때와 「정면 맞추기」 때만 정하고, 스튜디오 값으로는 돌리지 않는다
// 기본 = 제자리에 있다가 비트가 멀어지면 짧게 깜빡이고 옮긴다. 고르면 = 0.5초쯤 늦게 부드럽게 따라가며 걷는 동안 가장자리를 어둡게
let bw=null,still=0,seat=-1;const eyeY=y=>y+.45;
function zoneAt(x,z){let b=0,m=1e9;ST.forEach((s,i)=>{const d=(s.x-x)**2+(s.z-z)**2;if(d<m){m=d;b=i}});return b}
function follow(dt){if(!link.live){quiet+=dt;U.tun.value*=.9;if(quiet>(view.on?3:8)&&!alone&&!fx){alone=true;if(!view.on)blink(()=>place(view.i));else{names2(view.i);arr=now()}}return}
 quiet=0;if(alone){alone=false;view.on=false;bw=null;seat=-1}
 const first=!view.on;
 if(!link.fresh){ // 비트 자리 값이 없으면 정거장만 따라간다
  const z=link.st.zone;if(z>=0&&z<ST.length&&z!==seat&&!(link.buf.length&&view.on&&link.st.zone===view.i)){const y=view.yaw;if(blink(()=>{place(z);if(!first)view.yaw=y;view.on=true}))seat=z}return}
 seat=-1;const s=link.sample(),mv=bw?Math.hypot(s.x-bw.x,s.z-bw.z)/Math.max(dt,.001):0;bw=s;still=mv>.25?0:still+dt;const i=zoneAt(s.x,s.z);
 const jump=()=>{const c=link.sample()||s,k=zoneAt(c.x,c.z);view.pos.set(c.x,eyeY(c.y),c.z);if(!view.on)view.yaw=c.front;view.on=true;if(k!==view.i){view.i=k;arr=now()}setEnv(k);names2(k);near()};
 const d=Math.hypot(s.x-view.pos.x,s.z-view.pos.z);
 if(first||i!==view.i&&d>5||d>(cfg.smooth?6:2.5))blink(jump);
 else if(cfg.smooth){const k=1-Math.exp(-dt*6);view.pos.x+=(s.x-view.pos.x)*k;view.pos.z+=(s.z-view.pos.z)*k;const dy=eyeY(s.y)-view.pos.y;if(Math.abs(dy)>.12)view.pos.y+=dy*k*.4;U.tun.value+=((d>.12?1:0)-U.tun.value)*Math.min(1,dt*6);if(i!==view.i){view.i=i;arr=now();setEnv(i);names2(i);near()}}
 else if(still>.4&&d>.3)blink(jump);
 bitG.position.set(s.x,s.y-.085,s.z);bitG.rotation.y=s.yaw+Math.PI;bitG.visible=d>.9}
// ---- 그림자: 정거장에 닿을 때 한 번만
const sc=new T.OrthographicCamera(-13,13,13,-13,1,70);let srt=null,shDirty=false;
function shadow(){shDirty=true}
function bakeShadow(){shDirty=false;if(!srt){srt=new T.WebGLRenderTarget(2048,2048,{depthTexture:new T.DepthTexture(2048,2048,T.UnsignedIntType)});srt.depthTexture.compareFunction=T.LessEqualCompare;srt.depthTexture.minFilter=srt.depthTexture.magFilter=T.LinearFilter;U.sh.value=null}
 const s=ST[view.i],c=view.mode==='follow'?view.pos:V(s.x,0,s.z);sc.position.copy(c).addScaledVector(U.sun.value,35);sc.position.y=Math.max(sc.position.y,20);sc.up.set(0,1,0);sc.lookAt(c.x,0,c.z);sc.updateMatrixWorld(true);sc.updateProjectionMatrix();
 const hid=[];S.traverse(o=>{if(o.isMesh&&o.visible&&!(o.userData.k==='pal')){o.visible=false;hid.push(o)}});const mg=MV.map(m=>m.g.visible);MV.forEach(m=>m.g.visible=false);U.sh.value=null;S.overrideMaterial=M.dep;R.setRenderTarget(srt);R.clear();R.render(S,sc);S.overrideMaterial=null;hid.forEach(o=>o.visible=true);MV.forEach((m,i)=>m.g.visible=mg[i]);
 U.sm.value.multiplyMatrices(sc.projectionMatrix,sc.matrixWorldInverse);U.sh.value=srt.depthTexture;U.shOn.value=1;R.setRenderTarget(null)}
// ---- 두 눈
const eyes=[0,1].map(()=>{const c=new T.PerspectiveCamera();c.matrixAutoUpdate=false;c.matrixWorldAutoUpdate=false;c.viewport=new T.Vector4();return c});const both=new T.ArrayCamera(eyes);both.matrixAutoUpdate=false;both.matrixWorldAutoUpdate=false;
// 안경마다 렌즈 값: 화면에서 렌즈까지(mm), 휨 두 값. v2 = 시중 카드보드(구글 2세대), own = 직접 만든 안경(지름 37·초점 45mm 렌즈, D:/Beat_VR_안경도면)
const GL={v2:[39,.34,.55],own:[42,.441,.156]};let[S2L,K1,K2]=GL[cfg.glass]||GL.v2;$('glass').value=GL[cfg.glass]?cfg.glass:'v2';$('glass').onchange=e=>{cfg.glass=e.target.value;[S2L,K1,K2]=GL[cfg.glass];if(cfg.glass==='own'){cfg.ipd=63;$('ipd').value=63}save();layout()};
const bend=r=>r*(1+K1*r*r+K2*r**4);
let W,H,rt=null,wg=[],opt,scale=1,auto=true,EYEW=1;const ws=new T.Scene(),wc=new T.OrthographicCamera(-1,1,1,-1,0,1);let wm;
// 폰을 가로로 돌리면 크롬이 세로 길이를 옛값으로 줄 때가 있어(갤럭시 S9 에서 668, 진짜는 360) 화면 크기와 견줘 작은 쪽을 쓴다
const tune={aa:4,dpr:3};// VR 은 늘 가로. 화면이 세로로 남아 있으면(아이폰 세로 잠금) 그림 칸을 통째로 90도 돌린다
function size(){const land=screenAngle()%180!==0||innerWidth>innerHeight,a=Math.max(screen.width,screen.height),b=Math.min(screen.width,screen.height),w=Math.min(innerWidth,land?a:b),h=Math.min(innerHeight,land?b:a);const t=view.mode!=='menu'&&h>w;head.turned=t;return t?[h,w]:[w,h]}
const key=(w,h)=>w+'x'+h+(head.turned?'r'+head.side:'');head.onside=()=>layout();let was='';
function layout(){const[w,h]=size();if(!(w>0&&h>0))return;const dpr=Math.min(devicePixelRatio||1,tune.dpr);was=key(w,h);const v=$('vr').style;v.width=w+'px';v.height=h+'px';v.transform=!head.turned?'none':head.side===90?`translateX(${h}px) rotate(90deg)`:`translateY(${w}px) rotate(-90deg)`;R.setPixelRatio(dpr);R.setSize(w,h,false);W=R.domElement.width;H=R.domElement.height;
 const two=cfg.stereo&&view.mode!=='menu';const mm=cfg.inch*25.4/Math.hypot(screen.width,screen.height)/(W/w),wm_=W*mm,hm=H*mm;const lens=Math.min(cfg.ipd,wm_*.52); // 렌즈 사이도 눈 사이에 맞춘다
 opt={two,warp:two&&cfg.warp,ex:[]};
 for(const e of[0,1]){const cx=wm_/2+(e?1:-1)*lens/2,x0=e?wm_/2:0,x1=e?wm_:wm_/2;const t={l:(cx-x0)/S2L,r:(x1-cx)/S2L,u:hm/2/S2L,d:hm/2/S2L};opt.ex.push(t);const c=eyes[e],n=.08,f=160;let q;
  if(opt.warp){q={l:bend(t.l),r:bend(t.r),u:bend(t.u),d:bend(t.d)};for(const k in q)q[k]=Math.min(q[k],1.35)}
  else if(two){const g=1/Math.max(t.u,.01);q={l:t.l*g,r:t.r*g,u:1,d:1}}
  else{const a=W/H,v=a>1?.75:1.05;q={l:v*a,r:v*a,u:v,d:v}}
  opt.q=opt.q||[];opt.q[e]=q;c.projectionMatrix.makePerspective(-q.l*n,q.r*n,q.u*n,-q.d*n,n,f,R.coordinateSystem);c.projectionMatrixInverse.copy(c.projectionMatrix).invert()}
 wg.forEach(m=>{ws.remove(m);m.geometry.dispose()});wg=[];
 if(opt.warp)for(const e of[0,1]){const t=opt.ex[e],q=opt.q[e],nx=32,ny=24,p=[],uv=[],br=[],ix=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const a=i/nx,b=j/ny,x=-t.l+(t.l+t.r)*a,y=-t.d+(t.u+t.d)*b,r=Math.hypot(x,y),k=r>1e-6?bend(r)/r:1;p.push(-1+e+a,-1+2*b,0);uv.push((e+(x*k+q.l)/(q.l+q.r))/2,(y*k+q.d)/(q.u+q.d));const m=Math.min((x*k+q.l),(q.r-x*k),(y*k+q.d),(q.u-y*k));br.push(m)}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const o=j*(nx+1)+i;ix.push(o,o+1,o+nx+2,o,o+nx+2,o+nx+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('br',new T.Float32BufferAttribute(br,1));g.setIndex(ix);
  wm=wm||new T.ShaderMaterial({uniforms:{m:{value:null}},depthTest:false,depthWrite:false,vertexShader:'attribute float br;varying float vB;varying vec2 vU;void main(){vU=uv;vB=br;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D m;varying vec2 vU;varying float vB;void main(){gl_FragColor=vec4(texture2D(m,vU).rgb*smoothstep(0.,.05,vB),1.);}'});const m=new T.Mesh(g,wm);m.frustumCulled=false;wg.push(m);ws.add(m)}
 target()}
function target(){if(rt){rt.dispose();rt=null}if(opt.warp){EYEW=Math.round(H*1.12*scale/8)*8;rt=new T.WebGLRenderTarget(EYEW*2,EYEW,{samples:tune.aa,depthBuffer:true,stencilBuffer:false,resolveDepthBuffer:false});wm.uniforms.m.value=rt.texture}}
addEventListener('resize',layout);if(screen.orientation)screen.orientation.addEventListener('change',layout);
const cp=V(0,0,0),nk=V(0,.075,-.08);
function render(q){const base=cp.copy(view.pos).sub(tmp.set(0,.075,0)).add(tmp.copy(nk).applyQuaternion(q));U.eye.value.copy(base);
 R.info.reset();if(shDirty)bakeShadow();R.setRenderTarget(rt);const n=opt.two?2:1,pr=R.getPixelRatio();if(!rt)R.setViewport(0,0,W/pr,H/pr);R.setScissorTest(false);R.clear();
 for(let e=0;e<n;e++){const c=eyes[e];c.position.copy(base).add(tmp.set(opt.two?(e?1:-1)*cfg.ipd/2000:0,0,0).applyQuaternion(q));c.quaternion.copy(q);c.updateMatrix();c.matrixWorld.copy(c.matrix);c.matrixWorldInverse.copy(c.matrixWorld).invert();
  if(n===2){const w=rt?EYEW:W/2;c.viewport.set(e*w,0,w,rt?EYEW:H)}}
 if(n===1)R.render(S,eyes[0]);else{ // 두 눈을 한 번에 그린다(폰 그래픽칩은 그림판을 바꿀 때마다 크게 느려진다)
  both.matrixWorld.copy(eyes[0].matrixWorld).setPosition(tmp.copy(base).add(nk.clone().set(0,0,.06).applyQuaternion(q)));both.matrixWorldInverse.copy(both.matrixWorld).invert();const a=opt.q[0],b=opt.q[1],n_=.08;both.projectionMatrix.makePerspective(-Math.max(a.l,b.l)*n_,Math.max(a.r,b.r)*n_,a.u*n_,-a.d*n_,n_,170,R.coordinateSystem);both.projectionMatrixInverse.copy(both.projectionMatrix).invert();R.render(S,both)}
 if(rt){R.setRenderTarget(null);R.setViewport(0,0,W/pr,H/pr);R.render(ws,wc)}}
// ---- 매 장면
const now=()=>performance.now()/1000;let last=now(),doors=0,hot=null,dwell=0,armed=true,fr=[],slow=0,good=0;const dir=V(0,0,0),Q=new T.Quaternion();
function frame(){requestAnimationFrame(frame);const t=now(),dt=Math.min(.1,t-last);fr.push((t-last)*1000);if(fr.length>240)fr.shift();const gap=t-last;last=t;if(!ST.length)return;{const[w,h]=size();if(was!==key(w,h))layout()}U.t.value=t%800;
 // 느리면 그림 칸 수를 줄인다
 if(rt&&auto&&!fx&&gap<.3){if(gap>.0195)slow++;else good++;if(slow+good>=60){if(slow>18&&scale>.56){scale=Math.max(.55,scale-(slow>40?.15:.08));target()}slow=good=0}}
 if(view.mode==='follow')follow(dt);
 if(fx){const k=t-fx.t,A=.16,B=.24;if(k<A)U.fade.value=k/A;else{if(!fx.done){fx.done=true;U.fade.value=1;fx.f();S.updateMatrixWorld(true);fx.t=t-A}else U.fade.value=Math.max(0,1-(t-fx.t-A)/B);if(t-fx.t>A+B){fx=null;U.fade.value=0}}}else U.fade.value=Math.max(0,U.fade.value-dt*3);M.fq.visible=U.fade.value>0||U.tun.value>.01;
 const el=t-arr;for(const m of MV){const pv=PL[m.pl].visible;if(!pv)continue;const g=m.g;let vis=true;if(view.mode!=='follow'&&view.i>=0&&ST[view.i].id===m.pl){if(m.show>0)vis=el>7;if(m.hide>0)vis=el<=7}else if(m.show>0)vis=false;g.visible=vis;
  if(m.kind==='spin')g.rotation.y=t*.8;else if(m.kind==='bob'){g.position.y=m.p[1]+Math.sin(t*1.8+m.i*.7)*.07;g.rotation.y=Math.sin(t*.9+m.i)*.25}else if(m.kind==='fan')g.rotation.z=-t*7;else if(m.kind==='second')g.rotation.z=-Math.floor(t%60)*Math.PI/30;else if(m.kind==='door'){const o=ST[view.i].id===m.pl?Math.min(1,Math.max(0,(el-1.5)/1.2)):0;g.position.x=m.p[0]+m.slide*o*o*(3-2*o)}g.updateMatrixWorld(true)}
 if(bitG){if(view.mode!=='follow')bitG.children[0].position.y=Math.abs(Math.sin(t*2.5))*.03;bitG.updateMatrixWorld(true)}
 Q.copy(head.update(view.yaw+(view.mode==='menu'?Math.sin(t*.25)*.5:0)));gaze(dt);render(Q)}
function gaze(dt){const on=view.mode!=='menu';uiG.visible=dot.visible=on;ring.visible=false;if(!on){note.visible=false;return}
 dir.set(0,0,-1).applyQuaternion(Q);let h=null;for(const b of BT){const ok=b.id==='rec'||((view.mode==='solo'||view.mode==='follow'&&(alone||link.driver&&view.on&&now()-sent>1.5))&&b.on);b.m.visible=ok&&!(b.id==='rec'&&dir.y>-.25);if(!ok)continue;const y=view.yaw+b.yaw,cp_=Math.cos(b.pit);b.m.position.set(-Math.sin(y)*cp_,Math.sin(b.pit),-Math.cos(y)*cp_).multiplyScalar(b.d).add(view.pos);b.m.lookAt(view.pos);b.m.updateMatrixWorld(true);
  q0.copy(b.m.quaternion).invert();tmp.copy(dir).applyQuaternion(q0);if(tmp.z<0){const k=-b.d/tmp.z,hx=tmp.x*k,hy=tmp.y*k;if(b.m.visible&&Math.abs(hx)<b.w/2+.04&&Math.abs(hy)<b.h/2+.04)h=b}}
 if(h!==hot){hot=h;dwell=0;armed=true}BT.forEach(b=>b.m.scale.setScalar(b===hot?1.07:1));if(hot&&armed&&!fx){dwell+=dt;if(dwell>=2){armed=false;press(hot.id)}}
 const D=hot?hot.d-.05:3.2,k=D;dot.position.copy(view.pos).addScaledVector(dir,D);dot.quaternion.copy(Q);dot.scale.setScalar(k);dot.updateMatrixWorld(true);if(hot&&armed&&dwell>.12){ring.visible=true;ring.position.copy(dot.position);ring.quaternion.copy(Q);ring.scale.setScalar(k);ring.geometry.setDrawRange(0,Math.ceil(48*Math.min(1,dwell/2))*6);ring.updateMatrixWorld(true)}
 let s='';if(view.mode==='follow'){if(alone)s=link.end?link.state+' · 혼자 보기':'스튜디오와 끊겼어요 · 혼자 보기';else if(!link.live&&quiet>1)s='스튜디오와 다시 잇는 중';else if(view.on&&bw&&link.fresh){const f=wrap(bw.front-heading(Q));if(Math.abs(f)>1.75)s=f>0?'◀ 스튜디오는 왼쪽을 보고 있어요':'스튜디오는 오른쪽을 보고 있어요 ▶'}}if(note.s!==s){note.s=s;if(s)note.L.draw(s)}note.visible=!!s;if(s){note.position.copy(view.pos).add(tmp.set(0,.62,-2.2).applyQuaternion(Q));note.quaternion.copy(Q);note.updateMatrixWorld(true)}}
// ---- 켜기·끄기
let xt;function showX(){$('x').style.opacity=1;clearTimeout(xt);xt=setTimeout(()=>{if(view.mode!=='menu')$('x').style.opacity=cfg.stereo?0:.3},4000)}
let wake=null;async function keep(){if(!('wakeLock'in navigator)){say('이 폰은 화면 꺼짐을 막지 못해요. 화면 자동 꺼짐 시간을 늘려 주세요');return}try{wake=await navigator.wakeLock.request('screen')}catch(e){wake=null;say('화면 꺼짐 막기를 켜지 못했어요: '+e.name)}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&view.mode!=='menu'){keep();last=now()}});
async function enter(mode){const perm=head.start(); // 누른 바로 그 순간에 허락부터 묻는다. 이 앞에 await 를 두면 아이폰이 거절한다
 view.mode=mode;$('menu').style.display='none';$('x').style.display='block';showX();view.on=false;bw=null;alone=false;quiet=0;seat=-1;if(mode==='solo')place(view.i);layout();keep();
 const el=document.documentElement;try{if(el.requestFullscreen)await el.requestFullscreen({navigationUI:'hide'});if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape')}catch(e){console.warn('가로 전체 화면 안 됨',e.name)}
 await sensor(perm)}
async function sensor(perm){const ok=await perm;$('deny').style.display=!ok&&head.denied?'flex':'none';if(ok)say(head.turned?'폰을 가로로 눕혀 안경에 넣어 주세요':'',5000);else if(head.denied)$('dq').style.display=head.quick?'':'none';else say((head.err||'기울기 센서가 없어요')+' — 손가락으로 끌어서 둘러보세요',7000)}
$('again').onclick=()=>sensor(head.start());$('finger').onclick=()=>{$('deny').style.display='none';say('손가락으로 끌어서 둘러보세요')};
if(/iPhone|iPod/.test(navigator.userAgent)&&!navigator.standalone)$('ios').style.display='';
function leave(){view.mode='menu';alone=false;U.tun.value=0;$('menu').style.display='flex';$('x').style.display=$('deny').style.display='none';head.stop();if(wake){wake.release();wake=null}if(document.fullscreenElement)document.exitFullscreen();place(Math.max(0,view.i));layout()}
$('solo').onclick=()=>enter('solo');$('rec').onclick=()=>{head.recenter();say('지금 보는 쪽을 정면으로 맞췄어요')};
if(HOST&&window.opener){$('studio').style.display='';$('solo').classList.add('b');const show=s=>{$('sst').textContent=s==='연결됨'?'● 스튜디오와 이어졌어요':s};link=new Studio(HOST,show);show('스튜디오와 잇는 중…');$('follow').onclick=()=>enter('follow');$('back').onclick=()=>{link.bye();window.close();say('이 창을 닫고 조종 화면으로 돌아가 주세요')}}
$('x').onclick=leave;
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&view.mode!=='menu')leave()});
let pd=null;$('c').addEventListener('pointerdown',e=>{if(view.mode!=='menu')showX();pd={x:e.clientX,y:e.clientY,m:0}});addEventListener('pointermove',e=>{if(!pd)return;let dx=e.clientX-pd.x,dy=e.clientY-pd.y;pd.m+=Math.abs(dx)+Math.abs(dy);pd.x=e.clientX;pd.y=e.clientY;if(head.turned)[dx,dy]=head.side===90?[dy,-dx]:[-dy,dx];if(head.kind==='touch')head.drag(dx,dy)});addEventListener('pointerup',()=>{if(pd&&pd.m<10&&hot&&armed&&view.mode!=='menu'){armed=false;press(hot.id)}pd=null});addEventListener('pointercancel',()=>pd=null);
$('c').addEventListener('webglcontextlost',e=>{e.preventDefault();say('그림이 멈췄어요. 새로고침해 주세요',60000)});
// 시험용 들여다보기
let mk=null;window.__vr={tune(o){Object.assign(tune,o);if('scale'in o)scale=o.scale;if('auto'in o)auto=o.auto;layout();fr.length=0},mark(x,y,z,r=.05){if(!mk){mk=top(new T.SphereGeometry(1,16,12),{color:0xff00ff});mk.renderOrder=90;S.add(mk)}mk.visible=r>0;mk.scale.setScalar(r||1);mk.position.set(x,y,z);mk.updateMatrixWorld(true)},view,head,cfg,U,BT,get link(){return link},get alone(){return alone},get glass(){return[S2L,K1,K2]},press,tun:()=>U.tun.value,get noteText(){return note.s},get hot(){return hot&&hot.id},get dwell(){return dwell},clicks,go,place,layout,get ST(){return ST},get opt(){return opt},stat(){const f=fr.slice(-180).sort((a,b)=>a-b);const m=f.reduce((a,b)=>a+b,0)/f.length;return{fps:+(1000/m).toFixed(1),p95:+f[Math.floor(f.length*.95)].toFixed(1),scale:+scale.toFixed(2),W,H,EYEW,tri:R.info.render.triangles,calls:R.info.render.calls,bytes}},
 // 세계의 한 점이 각 눈 화면 어디에 오나(0~1, 왼쪽 위가 0)
 at(x,y,z){return eyes.map(c=>{const p=V(x,y,z).project(c),f=V(x,y,z).applyMatrix4(c.matrixWorldInverse);return[+(p.x*.5+.5).toFixed(4),+(.5-p.y*.5).toFixed(4),f.z<0]})},eyes,bit:()=>bitG};
load().then(()=>{place(Math.max(0,ST.findIndex(s=>s.id===(P.get('st')||'desk'))));layout();$('solo').disabled=false;$('solo').textContent='혼자 보기';$('follow').disabled=false;$('follow').textContent='같이 보기 시작';frame();if('serviceWorker'in navigator&&!P.has('nosw'))navigator.serviceWorker.register('sw.js').catch(e=>console.warn('폰에 담아 두기 안 됨',e.message))}).catch(e=>{$('solo').textContent='불러오지 못했어요';say('불러오지 못했어요: '+e.message,60000);console.error(e)});
