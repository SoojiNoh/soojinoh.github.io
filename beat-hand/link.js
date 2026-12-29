// 두 폰 잇기. 첫 인사만 강의실 PC 가 옮겨 주고, 그 뒤 값은 폰끼리 바로 간다. 바로 안 되면 강의실 PC 를 거친다. 밖의 서버는 쓰지 않는다
export class Link{
 constructor(role,on){this.role=role;this.on=on;this.P={};this.off=null;this.rtt=null;this.best=1e9;this.lat=[];this.rx=0;this.state='기다리는 중';this.q=[];
  const o=new URLSearchParams(location.hash.slice(1)).get('o');this.origin=o;addEventListener('message',e=>{if(e.source!==window.opener||e.origin!==o||!e.data||e.data.bh!==1)return;this.sig(e.data)});
  if(window.opener&&o){window.opener.postMessage({bh:1,t:'ready'},o)}else this.set('시작 화면에서 열어 주세요');this.tm=setInterval(()=>this.tick(),500)}
 set(s){if(s!==this.state){this.state=s;this.on('state',s)}}
 up(m){if(window.opener&&!window.opener.closed)window.opener.postMessage({bh:1,...m},this.origin)}
 async sig(m){if(m.t==='paired'){this.set('잇는 중');if(this.role==='hand')this.offer('d');clearTimeout(this.rt);this.rt=setTimeout(()=>{if(!this.active())this.up({t:'relay'})},m.both?0:5000);setTimeout(()=>{if(!this.active())this.set('두 폰이 이어지지 않아요. 같은 와이파이인지 보고 시작 화면에서 다시 해 주세요')},16000)}
  else if(m.t==='sig'&&(m.path==='d'||m.path==='r')){try{if(m.d.type==='offer'){const p=this.mk(m.path);p.ondatachannel=e=>this.ch(m.path,e.channel);await p.setRemoteDescription(m.d);await p.setLocalDescription();await this.ice(p);this.up({t:'sig',path:m.path,d:p.localDescription.toJSON()})}else if(m.d.type==='answer'&&this.P[m.path])await this.P[m.path].pc.setRemoteDescription(m.d)}catch(e){console.error('잇기 오류',e.message);this.set('잇기 오류: '+e.message)}}
  else if(m.t==='gone'&&!this.active())this.set('상대 폰의 시작 화면이 닫혔어요')}
 mk(k){this.P[k]?.pc.close();const pc=new RTCPeerConnection();this.P[k]={pc,c:{}};pc.onconnectionstatechange=()=>this.look();return pc}
 async offer(k){const p=this.mk(k);this.ch(k,p.createDataChannel('p',{ordered:false,maxRetransmits:0}));this.ch(k,p.createDataChannel('e'));await p.setLocalDescription();await this.ice(p);this.up({t:'sig',path:k,d:p.localDescription.toJSON()})}
 ice(p){return new Promise(r=>{if(p.iceGatheringState==='complete')return r();const t=setTimeout(r,1200);p.addEventListener('icegatheringstatechange',()=>{if(p.iceGatheringState==='complete'){clearTimeout(t);r()}})})}
 ch(k,c){c.binaryType='arraybuffer';this.P[k].c[c.label]=c;c.onopen=c.onclose=()=>this.look();c.onmessage=e=>this.msg(k,e.data)}
 active(){for(const k of[this.force,'d','r']){const p=this.P[k];if(p&&p.c.p?.readyState==='open'&&p.c.e?.readyState==='open'&&p.pc.connectionState!=='failed'&&p.pc.connectionState!=='disconnected')return k}return null}
 look(){const a=this.active();if(a!==this.now){this.now=a;this.best=1e9;this.off=null}if(a){this.was=true;this.set(a==='d'?'바로 이어짐':'강의실 PC 를 거쳐 이어짐')}else if(this.was)this.set('끊겼어요. 다시 잇는 중…');if(!a&&this.was&&!this.P.r)this.up({t:'relay'})}
 tick(){this.look();const a=this.now;if(a){this.P[a].c.p.send(JSON.stringify({i:performance.now()}))}}
 msg(k,d){if(typeof d!=='string'){if(d.byteLength===F*4){const v=new Float32Array(d);if(v.every(Number.isFinite)){this.rx=performance.now();if(this.off!=null){this.lat.push(this.rx-(v[1]*1000+v[2]-this.off));if(this.lat.length>4000)this.lat.shift()}this.on('pose',v)}}return}
  let m;try{m=JSON.parse(d)}catch(e){return}if('i'in m){const c=this.P[k].c.p;if(c?.readyState==='open')c.send(JSON.stringify({o:m.i,y:performance.now()}))}
  else if('o'in m){const n=performance.now(),r=n-m.o;this.rtt=r;(this.rtts??=[]).push(r);if(r<=this.best+1){this.best=Math.min(r,this.best);this.off=m.y-(m.o+n)/2}}else if(m.ev)this.on('ev',m)}
 pose(v){const k=this.now;if(k){const c=this.P[k].c.p;if(c.readyState==='open'&&c.bufferedAmount<600)c.send(v)}}
 ev(o){const k=this.now;if(k)this.P[k].c.e.send(JSON.stringify({ev:1,...o}))}}
// 자세 한 묶음: 번호, 시각(초·밀리초), 방향4, 회전세기, 막대2, 단추(1 잡기 2 누르기)
export const F=11;
