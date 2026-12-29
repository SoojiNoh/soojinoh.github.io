// 스튜디오 값 받기. 글 모양은 문서/스튜디오_연결_글모양 참고
export const wrap=a=>{a=(a+Math.PI)%(2*Math.PI);if(a<0)a+=2*Math.PI;return a-Math.PI};
export class Link{
 constructor(url,code,on){this.url=url;this.code=code;this.on=on;this.buf=[];this.state='연결 중';this.wait=500;this.off=null;this.seq=-1;this.tries=0;this.rx=0;this.open()}
 set(s){if(this.state!==s){this.state=s;this.on(s)}}
 open(){if(this.dead)return;this.tries++;let w;try{w=new WebSocket(this.url)}catch(e){this.set('주소를 확인해 주세요');return}this.w=w;const t=setTimeout(()=>w.close(),4000);
  w.onopen=()=>{clearTimeout(t);w.send(JSON.stringify({v:1,type:'hello',role:'vr',code:this.code}))};
  w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){this.bad=(this.bad||0)+1;return}if(!m||m.v!==1)return;
   if(m.type==='welcome'){this.buf=[];this.seq=-1;this.off=null;this.wait=500;this.set('연결됨')}
   else if(m.type==='deny'){this.dead=true;this.set(m.reason||'번호가 맞지 않아요');w.close()}
   else if(m.type==='ping')w.send(JSON.stringify({v:1,type:'pong',t:m.t}));
   else if(m.type==='pose')this.pose(m)};
  w.onclose=()=>{clearTimeout(t);if(this.dead||this.w!==w)return;this.set('다시 잇는 중');this.tm=setTimeout(()=>this.open(),this.wait);this.wait=Math.min(5000,this.wait*1.7)}}
 pose(m){if(!Array.isArray(m.pos)||m.pos.length!==3||![...m.pos,m.yaw,m.t].every(Number.isFinite)||m.seq<=this.seq)return;this.seq=m.seq;const n=performance.now(),o=n-m.t;this.off=this.off==null||o<this.off?o:this.off+(o-this.off)*.002;this.rx=n;
  // 언리얼(cm, X·Y 바닥, Z 위) -> 화면(m, X·Z 바닥, Y 위). pos 는 비트 몸통 가운데
  this.buf.push({t:m.t,x:m.pos[0]/100,z:m.pos[1]/100,y:m.pos[2]/100,yaw:-Math.PI/2-m.yaw*Math.PI/180,st:m.station,cut:!!m.cut});if(this.buf.length>40)this.buf.shift()}
 get fresh(){return this.buf.length>0&&performance.now()-this.rx<1500}
 // 100ms 늦춰 두 값 사이를 이어 준다
 sample(){const B=this.buf;if(!B.length)return null;const t=performance.now()-this.off-100;let i=B.length-1;while(i>0&&B[i].t>t)i--;const a=B[i],b=B[i+1];if(!b||b.cut||t<=a.t)return a;const k=(t-a.t)/(b.t-a.t),L=(p,q)=>p+(q-p)*k;return{x:L(a.x,b.x),y:L(a.y,b.y),z:L(a.z,b.z),yaw:a.yaw+wrap(b.yaw-a.yaw)*k,st:a.st}}
 close(){this.dead=true;clearTimeout(this.tm);if(this.w)this.w.close()}
}
