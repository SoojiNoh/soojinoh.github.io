// 스튜디오와 같이 보기. 조종 화면(http)이 이 창(https)을 열면, 첫 인사만 조종 화면이 거들고 그 뒤로는 강의실 컴퓨터와 WebRTC 로 바로 주고받는다.
// WebRTC 가 안 되는 동안에는 조종 화면이 글을 대신 넘겨 준다.
export const wrap=a=>{a=(a+Math.PI)%(2*Math.PI);if(a<0)a+=2*Math.PI;return a-Math.PI};
const now=()=>performance.now();
export class Studio{
 constructor(host,on){this.org='http://'+host;this.op=window.opener;this.on=on;this.state='연결 중';this.buf=[];this.st=null;this.off=null;this.seq=-1;this.rx=0;this.prx=0;this.me=null;this.wait=3000;this.ask=now();this.via='';
  addEventListener('message',this.h=e=>{if(e.origin===this.org&&e.source===this.op&&e.data)this.from(e.data)});
  this.hi=setInterval(()=>{if(this.me)clearInterval(this.hi);else this.post({t:'hi'})},300);this.post({t:'hi'});this.tk=setInterval(()=>this.tick(),500)}
 post(o){try{this.op.postMessage(o,this.org)}catch(e){this.bad=e.name}}
 get gone(){return !this.op||this.op.closed}
 set(s){if(this.state!==s){this.state=s;this.on(s)}}
 from(d){if(d.t==='me'){this.me={code:String(d.code),id:String(d.id)}}
  else if(d.t==='offer')this.offer(d);
  else if(d.t==='no')this.why=d.m;
  else if(d.t==='m'&&!this.dc&&typeof d.m==='string'){this.via='창';if(!this.v1&&d.m[0]==='S'){this.v1=true;this.up('V;1')}this.msg(d.m)}}
 async offer(d){if(this.k===d.k||!this.me)return;this.k=d.k;if(this.pc)this.pc.close();const p=this.pc=new RTCPeerConnection();
  p.ondatachannel=e=>{const c=e.channel;c.onopen=()=>{if(this.pc!==p||this.dc===c)return;this.dc=c;this.seq=-1;this.off=null;this.v2=false;this.post({t:'rtc'});setTimeout(()=>{if(this.dc===c&&c.readyState==='open')c.send('A;'+this.me.code+';'+this.me.id)},120)};if(c.readyState==='open')c.onopen();
   c.onmessage=e=>{if(this.dc!==c)return;if(!this.v2&&e.data[0]==='S'){this.v2=true;this.via='직접';this.wait=3000;c.send('V;1')}this.msg(e.data)};c.onclose=()=>{if(this.dc===c)this.lost()}};
  p.onconnectionstatechange=()=>{if(this.pc===p&&p.connectionState==='failed')this.lost()};
  try{await p.setRemoteDescription({type:'offer',sdp:d.sdp});await p.setLocalDescription(await p.createAnswer());
   if(p.iceGatheringState!=='complete')await new Promise(r=>{p.onicegatheringstatechange=()=>p.iceGatheringState==='complete'&&r();setTimeout(r,800)});
   if(this.pc===p)this.post({t:'ans',k:d.k,sdp:p.localDescription.sdp})}catch(e){this.why='바로 잇지 못했어요('+e.name+')';console.warn(this.why)}}
 lost(){this.dc=null;this.v1=this.v2=false;this.st=null;if(!this.end)this.set('다시 잇는 중')}
 tick(){if(this.end)return;const t=now();if(this.dc&&this.rx&&t-this.rx>6000){const p=this.pc;this.pc=null;this.lost();p.close()}
  if(!this.dc&&t-this.ask>this.wait){this.ask=t;this.wait=Math.min(10000,this.wait*1.4);if(this.gone)this.set('조종 화면이 닫혔어요');else if(this.me&&!document.hidden)this.post({t:'again'});if(this.state==='연결됨'&&t-this.rx>2000)this.set('다시 잇는 중')}}
 msg(m){const k=m[0];this.rx=now();
  if(k==='P')this.up('O;'+m.slice(2)+';'+now().toFixed(1));
  else if(k==='S'){try{this.st=JSON.parse(m.slice(2))}catch(e){return}this.set('연결됨')}
  else if(k==='X'){this.st=null;this.up('O;0;'+now().toFixed(1));this.set('벽PC 를 기다리는 중')}
  else if(k==='N'||k==='Q'){this.end=true;this.st=null;this.set(m.slice(2))}
  else if(k==='B'){const a=m.split(';').slice(1).map(Number);if(a.length!==7||!a.every(Number.isFinite)||a[0]<=this.seq)return;this.seq=a[0];const n=now(),o=n-a[1];this.off=this.off==null||o<this.off?o:this.off+(o-this.off)*.002;this.prx=n;
   // 언리얼(0.1cm, X·Y 바닥, Z 위) -> 화면(m). front = 벽이 보는 쪽, yaw = 비트가 보는 쪽(몸 모델이 90도 돌아가 있음)
   this.buf.push({t:a[1],x:a[2]/1000,z:a[3]/1000,y:a[4]/1000,front:-Math.PI/2-a[5]/100*Math.PI/180,yaw:-Math.PI/2-(a[6]/100+90)*Math.PI/180});if(this.buf.length>60)this.buf.shift()}}
 up(m){if(this.dc){if(this.dc.readyState==='open')this.dc.send(m)}else this.post({t:'up',m})}
 cmd(c){if(this.driver)this.up('C;'+c)}
 get driver(){return !!(this.st&&this.st.role==='driver'&&this.st.game)}
 get live(){return !!(this.st&&this.st.game&&now()-this.rx<2500)}
 get fresh(){return this.live&&this.buf.length>0&&now()-this.prx<1500}
 // 0.12초 늦춰 두 값 사이를 이어 준다
 sample(){const B=this.buf;if(!B.length)return null;const t=now()-this.off-120;let i=B.length-1;while(i>0&&B[i].t>t)i--;const a=B[i],b=B[i+1];if(!b||t<=a.t||Math.hypot(b.x-a.x,b.z-a.z)>1.5)return a;const k=(t-a.t)/(b.t-a.t),L=(p,q)=>p+(q-p)*k;return{x:L(a.x,b.x),y:L(a.y,b.y),z:L(a.z,b.z),yaw:a.yaw+wrap(b.yaw-a.yaw)*k,front:a.front+wrap(b.front-a.front)*k}}
 bye(){this.post({t:'bye'});this.end=true;clearInterval(this.tk);if(this.pc)this.pc.close()}
}
