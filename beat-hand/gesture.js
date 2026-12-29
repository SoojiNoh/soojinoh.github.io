// 내 동작 배우기. 전부 이 폰 안에서 돈다(밖으로 안 보냄).
// 가) DTW: 시간을 늘였다 줄였다 하며 배운 5번과 견준다 + 크기·길이 특징값
// 나) 작은 1D 합성곱 신경망: 미리 익힌 앞부분 + 마지막 층만 그 자리에서 다시 배움
import {rot,qinv,omega,heading,YAW,FWD} from './math.js';
export const N=40,C=8,WS=4,AS=9;
// 움직임이 시작되고 끝나는 곳을 저절로 자른다. 한 값 {t(초),q,a(중력 뺀 가속도, 바깥 기준)}
// early: 0.24초만 멈춰도 아주 확실하면(true 를 돌려주면) 더 기다리지 않는다
// base: 이 사람이 가만히 들고 있을 때의 떨림 정도(저절로 맞춘다). hold: 이만큼 멈추면 끝난 것으로 본다
export class Cutter{constructor(on,hold=.24){this.on=on;this.hold=hold;this.base=.3;this.reset()}
 reset(){this.pre=[];this.buf=null;this.quiet=0;this.e=0;this.last=null}
 push(s){const l=this.last;this.last=s;if(!l||s.t<=l.t)return;const dt=s.t-l.t;if(dt>.25){this.reset();this.last=s;return}
  const w=omega(l.q,s.q,dt),r=Math.hypot(...w)/1.3+Math.hypot(...s.a)/3;this.e+=(r-this.e)*Math.min(1,dt*22);const x={t:s.t,q:s.q,a:s.a,w,e:this.e};
  if(!this.buf){this.base+=(Math.min(this.e,1)-this.base)*Math.min(1,dt*(this.e<this.base?6:1.5));this.pre.push(x);while(this.pre.length&&s.t-this.pre[0].t>.12)this.pre.shift();if(this.e>this.base*1.25+.55){this.buf=this.pre.slice();this.quiet=0;this.pk=0;this.gap=0}return}
  this.buf.push(x);this.pk=Math.max(this.pk,this.e);const still=this.e<Math.max(this.base*1.25+.25,this.pk*.09);if(still)this.quiet+=dt;else{this.gap=Math.max(this.gap,this.quiet);this.quiet=0;this.asked=false}
  if(this.early&&this.quiet>.24&&!this.asked&&this.hold>.3){this.asked=true;const c=this.buf.filter(v=>v.t<=s.t-this.quiet+.06);if(c.length>13&&this.pk>this.base+1&&this.early(c,this.quiet)){this.buf=null;this.pre=[];this.quiet=0;return}}
  if(this.quiet>this.hold||s.t-this.buf[0].t>3.6){const b=this.buf,end=s.t-this.quiet+.06,c=b.filter(v=>v.t<=end),d=c.length>2?c[c.length-1].t-c[0].t:0,q=this.quiet;this.buf=null;this.pre=[];this.quiet=0;if(q<=this.hold)this.base=Math.min(1,this.base+.15);else if(d>=.22&&d<3.1&&this.pk>this.base+1)this.on(c,q,this.gap)}}}
// 배운 동작 안의 가장 긴 멈춤보다 조금 길게 기다린다
export const holdFor=gaps=>Math.max(.24,Math.min(.65,Math.max(0,...gaps)*1.2+.08));
// 조각 -> 40칸 x 8줄. 첫 순간의 앞쪽을 기준으로 돌려 어느 쪽을 보고 서 있어도 같게
export function feat(c){const h=qinv(YAW(heading(c[0].q))),n=c.length,t0=c[0].t,T=c[n-1].t-t0,X=new Float32Array(N*C);let j=0,ew=0,ea=0;const R=c.map(s=>{const w=rot(h,s.w),a=rot(h,s.a),f=rot(h,rot(s.q,FWD));return[...w.map(v=>v/WS),...a.map(v=>v/AS),f[0],f[1]]});
 const f0=R[0].slice(6);for(let i=0;i<N;i++){const t=t0+T*i/(N-1);while(j<n-2&&c[j+1].t<t)j++;const k=Math.min(1,Math.max(0,(t-c[j].t)/(c[j+1].t-c[j].t||1)));for(let m=0;m<C;m++)X[i*C+m]=R[j][m]+(R[j+1][m]-R[j][m])*k-(m>5?f0[m-6]:0)}
 for(const r of R){ew+=r[0]**2+r[1]**2+r[2]**2;ea+=r[3]**2+r[4]**2+r[5]**2}return{X,T,g:[Math.log(T),.5*Math.log(ew/n+.002),.5*Math.log(ea/n+.002)]}}
export function dtw(A,B,band=7){const W=2*band+1;let p=new Float64Array(N+1).fill(1e9),q=new Float64Array(N+1);p[0]=0;for(let i=1;i<=N;i++){q.fill(1e9);const lo=Math.max(1,i-band),hi=Math.min(N,i+band);for(let j=lo;j<=hi;j++){let d=0;const a=(i-1)*C,b=(j-1)*C;for(let m=0;m<C;m++){const e=A[a+m]-B[b+m];d+=e*e}q[j]=Math.sqrt(d)+Math.min(p[j-1],p[j]+.03,q[j-1]+.03)}[p,q]=[q,p]}return p[N]/N}
const gd=(a,b)=>.10*Math.abs(a[0]-b[0])+.07*Math.abs(a[1]-b[1])+.05*Math.abs(a[2]-b[2]),dist=(a,b)=>dtw(a.X,b.X)+gd(a.g,b.g);
export class Dtw{constructor(k=3){this.k=k}
 learn(S,neg=[]){this.S=S;this.neg=neg;this.lim={};for(const n in S){const L=S[n],d=[];L.forEach((a,i)=>{let m=1e9;L.forEach((b,j)=>{if(i!==j)m=Math.min(m,dist(a,b))});if(m<1e9)d.push(m)});d.sort((x,y)=>x-y);const mid=d.length?d[d.length>>1]:.2;this.lim[n]=Math.min(1.2,Math.max(.12,mid*this.k+.03))}}
 test(x){let R=[];for(const n in this.S){const d=this.S[n].map(s=>dist(x,s)).sort((a,b)=>a-b);R.push([n,(d[0]+(d[1]??d[0]))/2])}if(!R.length)return{name:null,p:0};R.sort((a,b)=>a[1]-b[1]);const[n,d]=R[0],r=d/this.lim[n];let nd=1e9;for(const s of this.neg)nd=Math.min(nd,dist(x,s));const near=R[1]?d/R[1][1]:0;const p=Math.max(0,Math.min(1,1.5-r))*(near>.9?.5:1)*(nd<d?.3:1);return{name:p>=.5?n:null,best:n,p}}}
// ---- 신경망
export const L1=16,L2=24,L3=32,K=5;
const conv=(x,n,ci,w,b,co,st)=>{const m=Math.ceil(n/st),y=new Float32Array(m*co);for(let i=0;i<m;i++)for(let o=0;o<co;o++){let s=b[o];for(let k=0;k<K;k++){const t=i*st+k-2;if(t<0||t>=n)continue;const u=(o*K+k)*ci,v=t*ci;for(let c=0;c<ci;c++)s+=w[u+c]*x[v+c]}y[i*co+o]=s>0?s:.1*s}return y};
export const shapes=()=>[[L1*K*C,L1],[L2*K*L1,L2],[L3*K*L2,L3]];
export const EMB=L3*3+3;
// 앞부분: 동작 -> 숫자 99개
export function embed(net,x){const a=conv(x.X,N,C,net.w[0],net.b[0],L1,2),b=conv(a,20,L1,net.w[1],net.b[1],L2,2),c=conv(b,10,L2,net.w[2],net.b[2],L3,2),y=new Float32Array(EMB);for(let o=0;o<L3;o++){let m=-1e9,s=0;for(let i=0;i<5;i++){const v=c[i*L3+o];s+=v;if(v>m)m=v}y[o]=s/5;y[L3+o]=m;y[2*L3+o]=(c[o]+c[L3+o]-c[3*L3+o]-c[4*L3+o])/2}for(let i=0;i<3;i++)y[3*L3+i]=x.g[i]*.5;return y}
// 5번을 조금씩 바꿔 늘린다: 크기, 빠르기, 시간 휨, 쥔 기울기
export function augment(x,r){const g=()=>r()+r()+r()-1.5,s=Math.exp(g()*.28),t=Math.exp(g()*.25),sk=Math.exp(g()*.3),ro=g()*.3,yw=g()*.22,X=new Float32Array(N*C),cr=Math.cos(ro),sr=Math.sin(ro),cy=Math.cos(yw),sy=Math.sin(yw);for(let i=0;i<N;i++){const u=Math.pow(i/(N-1),sk)*(N-1),j=Math.min(N-2,u|0),k=u-j,v=[];for(let m=0;m<C;m++)v[m]=x.X[j*C+m]*(1-k)+x.X[(j+1)*C+m]*k;
  for(const o of[0,3]){const a=v[o],c=v[o+2];v[o]=a*cy+c*sy;v[o+2]=c*cy-a*sy;const f=s*(o?t*t:t);for(let m=0;m<3;m++)v[o+m]*=f}
  const a=v[6],b=v[7];v[6]=(a*Math.cos(ro*.3)-b*Math.sin(ro*.3))*s;v[7]=(b*Math.cos(ro*.3)+a*Math.sin(ro*.3))*s;for(let m=0;m<C;m++)X[i*C+m]=v[m]+g()*.03}return{X,g:[x.g[0]-Math.log(t),x.g[1]+Math.log(s*t),x.g[2]+Math.log(s*t*t)]}}
export class Net{constructor(net,cut=.75){this.net=net;this.cut=cut}
 // 마지막 층만 배운다. 「아무 동작도 아님」 재료는 모형 파일에 같이 들어 있다
 learn(S,neg=[],seed=7){let z=seed;const r=()=>{z=Math.imul(z^z>>>15,z|1);z^=z+Math.imul(z^z>>>7,z|61);return((z^z>>>14)>>>0)/4294967296},rr=(()=>{let s=seed;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();
  this.names=Object.keys(S);const Q=this.names.length+1,D=[],E=EMB,mu=this.net.mu,sd=this.net.sd,z1=e=>e.map((v,i)=>(v-mu[i])/sd[i]);
  this.names.forEach((n,c)=>S[n].forEach(x=>{D.push([z1(embed(this.net,x)),c,1]);for(let i=0;i<14;i++)D.push([z1(embed(this.net,augment(x,rr))),c,1])}));
  const pos=D.length,none=this.net.none.map(e=>[e,Q-1,0]);for(const x of neg)for(let i=0;i<4;i++)none.push([z1(embed(this.net,i?augment(x,rr):x)),Q-1,0]);const nw=Math.max(.25,pos/Math.max(1,this.names.length)/none.length*2);for(const n of none){n[2]=nw;D.push(n)}
  const W=new Float32Array(Q*(E+1)),V=new Float32Array(Q*(E+1)),P=new Float32Array(Q);for(let ep=0;ep<26;ep++){for(let i=D.length-1;i>0;i--){const j=Math.floor(rr()*(i+1));[D[i],D[j]]=[D[j],D[i]]}const lr=.02*(1-ep/28);for(const[x,y,w]of D){let m=-1e9,s=0;for(let c=0;c<Q;c++){let v=W[c*(E+1)+E];for(let k=0;k<E;k++)v+=W[c*(E+1)+k]*x[k];P[c]=v;if(v>m)m=v}for(let c=0;c<Q;c++)s+=P[c]=Math.exp(P[c]-m);for(let c=0;c<Q;c++){const g=(P[c]/s-(c===y?1:0))*w*lr,o=c*(E+1);for(let k=0;k<E;k++)W[o+k]-=g*x[k]+lr*.002*W[o+k];W[o+E]-=g}}}this.W=W;
  // 배운 무리에서 너무 먼 것도 거른다
  this.cen={};this.names.forEach((n,c)=>{const m=D.filter(d=>d[1]===c).map(d=>d[0]),u=new Float32Array(E);m.forEach(v=>v.forEach((q,i)=>u[i]+=q/m.length));const d=m.map(v=>Math.hypot(...v.map((q,i)=>q-u[i]))).sort((a,b)=>a-b);this.cen[n]=[u,d[Math.floor(d.length*.95)]]})}
 test(x){if(!this.W)return{name:null,p:0};const E=EMB,Q=this.names.length+1,e=embed(this.net,x).map((v,i)=>(v-this.net.mu[i])/this.net.sd[i]),P=[];for(let c=0;c<Q;c++){let v=this.W[c*(E+1)+E];for(let k=0;k<E;k++)v+=this.W[c*(E+1)+k]*e[k];P.push(v)}const m=Math.max(...P),s=P.reduce((a,v)=>a+Math.exp(v-m),0),R=P.map(v=>Math.exp(v-m)/s);let b=0;for(let c=1;c<Q-1;c++)if(R[c]>R[b])b=c;const n=this.names[b],[u,lim]=this.cen[n],d=Math.hypot(...e.map((q,i)=>q-u[i]));let p=R[b]*(d>lim*1.35?.4:1);return{name:p>=this.cut&&R[b]>R[Q-1]?n:null,best:n,p}}}
const b64=a=>{const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(const v of b)s+=String.fromCharCode(v);return btoa(s)},un=s=>new Float32Array(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
export const pack=n=>({w:n.w.map(b64),b:n.b.map(b64),mu:b64(n.mu),sd:b64(n.sd),none:n.none.map(b64)}),unpack=n=>({w:n.w.map(un),b:n.b.map(un),mu:un(n.mu),sd:un(n.sd),none:n.none.map(un)});
export const saveX=x=>({X:b64(x.X),T:x.T,g:x.g}),loadX=x=>({X:un(x.X),T:x.T,g:x.g});
