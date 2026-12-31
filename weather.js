// 天気(晴れ・くもり・雨)。このファイルを消せば、晴れのまま動く。面の明るさの式は render.js の kqC と kqD、ぬれた面は WETS、窓の雨つぶは DROP
// くもり: 太陽と影をなくし、計算済みの空の光を灰色にして全体に当てる。明るさは、カメラの自動調整でふつうの明るさに見えるようにしてある
// 雨: くもりに、雨つぶ、はね、ぬれた面、窓の雨つぶ、ワイパー、雨音を足す。真上に近い向きで描いた影の画像を使い、屋根の下・車内・トンネルでは降らないようにする
// 推定: 雲の形、明るさの割合、雨の強さ、つぶの大きさと数、音、2100形のワイパーの位置と動き(写真では「2100」のカバーの裏で見えない)、両形式のワイパーの速さ
(()=>{const T=THREE,K=KQR,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),V3=(...a)=>new T.Vector3(...a);
K.wipeT=1.4;      // ワイパー1往復の秒数
// c くもり、w ぬれ、g 光の倍率-1、sky 雲の明るさ、fog 遠くのかすみ [色, 始まり, 終わり](m)
const M=[{c:0,w:0,g:0,sky:1,fog:[[.42,.52,.64],150,4200],I:5.2},{c:1,out:1.42,w:0,g:2,sky:1.0,fog:[[.76,.78,.80],120,3600],I:0},{c:1,out:1.12,w:1,g:1.35,sky:.70,fog:[[.67,.69,.715],30,1500],I:0}];
// ---------------------------------------------------------------- 雨つぶと、はね
// 位置はカメラからの差で計算する。三崎口から数十 km 離れても、細い線がふるえないようにするため
const lazy=f=>({value:[{toArray:(r,o)=>f().toArray(r,o)}]}),R4=new T.Matrix4,I4=new T.Matrix4;
const rain=X=>{const{sc,cam}=X,B=V3(15,10,15),u={uC:{value:V3()},uF:{value:V3()},uV:{value:V3()},uB:{value:B},uT:K.time,uP:{value:.001},uL:{value:1},uI:{value:0},uCI:{value:new T.Matrix4},tS:{value:null},uSM:lazy(()=>{const l=K.sun[0].shadow;return R4.makeTranslation(cam.position.x,cam.position.y,cam.position.z).premultiply(l.matrix);}),uSI:lazy(()=>I4.copy(R4.makeTranslation(cam.position.x,cam.position.y,cam.position.z).premultiply(K.sun[0].shadow.matrix)).invert())};
  const mk=(n,vs,fs)=>{const G=new T.InstancedBufferGeometry,A=new Float32Array(n*4);let r=11;for(let i=0;i<A.length;i++)A[i]=(r=(r*16807)%2147483647)/2147483647;G.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));G.setIndex([0,1,2,0,2,3]);G.setAttribute('iR',new T.InstancedBufferAttribute(A,4));G.instanceCount=n;
    const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,vertexShader:`attribute vec4 iR;uniform vec3 uC,uF,uV,uB;uniform float uT,uP,uI;uniform mat4 uSM[1],uSI[1],uCI;uniform sampler2D tS;varying float vA;varying vec2 vU;\n#include <packing>\n`+vs,fragmentShader:'uniform float uL;varying float vA;varying vec2 vU;\n'+fs});const q=new T.Mesh(G,m);q.frustumCulled=false;q.matrixAutoUpdate=false;q.visible=false;q.renderOrder=6;sc.add(q);return q;};
  const NO='{gl_Position=vec4(2.,2.,2.,1.);return;}';
  const a=mk(1900,`void main(){vU=position.xy;vA=0.;vec3 v=vec3(.75+.5*iR.w,-(7.2+2.6*iR.w),.4),p=mod(iR.xyz*uB+v*uT-uC-uF,uB)-uB*.5+uF;vec3 w=v-uV,b=p+w*min(.024,.9/length(w));if(uI>.5){vec3 q=(uCI*vec4(b,1.)).xyz,q2=(uCI*vec4(p,1.)).xyz;if(min(abs(q.z),abs(q2.z))<1.40&&q.y<3.9&&q2.y>.6)${NO}}vec4 s=uSM[0]*vec4(b,1.);if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&unpackRGBAToDepth(texture2D(tS,s.xy))<s.z-.0012)${NO}
vec3 A=mat3(viewMatrix)*p,Q=mat3(viewMatrix)*b;if(A.z>-.45||Q.z>-.45)${NO}vec2 d=Q.xy/-Q.z-A.xy/-A.z;float l=length(d);d=l>1e-5?d/l:vec2(0.,1.);vec3 c=mix(A,Q,position.y);float h=max(.0011,uP*-c.z*.62);c.xy+=vec2(-d.y,d.x)*position.x*h;float r=length(p-uF);vA=.95*min(1.,.0011/h*1.6)*smoothstep(7.4,5.,r)*smoothstep(.45,1.1,-c.z);gl_Position=projectionMatrix*vec4(c,1.);}`,
    'void main(){float a=(1.-vU.x*vU.x)*smoothstep(0.,.25,vU.y)*smoothstep(1.,.6,vU.y)*vA;gl_FragColor=vec4(vec3(.86,.88,.90)*uL,a);}');
  const b=mk(260,`void main(){vU=vec2(position.x,position.y);vA=0.;float t=uT*(2.6+iR.w)+iR.z*9.,k=fract(t),n=floor(t);vec2 h=fract(sin(vec2(n*12.9898+iR.x*78.233,n*39.346+iR.y*11.135))*43758.5453);vec3 g=vec3((h.x-.5)*13.,-1.6,(h.y-.5)*13.)+vec3(uF.x,0.,uF.z)*.7;vec4 s=uSM[0]*vec4(g,1.);if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)${NO}float d=unpackRGBAToDepth(texture2D(tS,s.xy));if(d>.998)${NO}
vec3 c=mat3(viewMatrix)*((uSI[0]*vec4(s.xy,d,1.)).xyz+vec3(0.,.004,0.));if(c.z>-.7)${NO}float z=max(.010+.022*sqrt(k),uP*-c.z*1.5);c.xy+=vec2(position.x,position.y*1.1)*z;vA=(1.-k)*.55*smoothstep(9.,4.,-c.z);gl_Position=projectionMatrix*vec4(c,1.);}`,
    'void main(){float r=length(vU*vec2(1.,.85)),a=exp(-pow((r-.62)/.15,2.))*(.35+.65*vU.y)+.7*exp(-dot(vU-vec2(0.,.45),vU-vec2(0.,.45))*30.);gl_FragColor=vec4(vec3(.88,.90,.92)*uL,a*vA);}');
  const c0=V3(),dv=V3(),f=V3();let ok=0;const mod=(x,b)=>((x%b)+b)%b;
  return{show:on=>{a.visible=b.visible=on;if(!on)ok=0;},tick:(dt,tun,nk)=>{const p=cam.position,mp=K.sun[0].shadow.map;const on=tun<.5&&!!mp;a.visible=b.visible=on;if(!on){ok=0;return;}u.tS.value=mp.texture;u.uC.value.set(mod(p.x,B.x),mod(p.y,B.y),mod(p.z,B.z));u.uI.value=nk?1:0;if(nk)u.uCI.value.copy(X.CARS()[nk-1].M).invert().multiply(R4.makeTranslation(p.x,p.y,p.z));cam.getWorldDirection(f);u.uF.value.set(f.x*5.5,f.y*2.5,f.z*5.5);
      dv.subVectors(p,c0);if(ok&&dt>1e-4&&dv.length()<3){dv.divideScalar(dt);if(dv.length()<45)u.uV.value.lerp(dv,1-Math.exp(-dt*6));}else u.uV.value.set(0,0,0);c0.copy(p);ok=1;u.uP.value=2*Math.tan(cam.fov*Math.PI/360)/X.h();}};};
// ---------------------------------------------------------------- ワイパー
// 前面ガラスの形(高さ y と横 z から前後 x)。両形式の車体のデータに合わせた式で、ずれは 17 mm 以内
const SF=[[17.88447,-.19804,-.03641,.03122,-.06903,-.01523,-.00192,-.00365,.00538,-.00104],[17.39201,-.20453,.01308,.10728,-.07639,-.0082,-.00148,-.00251,.00378,.0014]],sf=(k,Y,z)=>{const c=SF[k],y=Y-2.5;return c[0]+c[1]*y+c[2]*y*y+c[3]*y*y*y+c[4]*z*z+c[5]*z**4+c[6]*y*z*z+c[7]*z+c[8]*z**3+c[9]*y*z;};
// [軸 z, 軸 y, 動く角度, 腕の先(軸からの z, y), ゴムの両端(軸からの z1, y1, z2, y2)]。値は render.js の KW1・KW2 とそろえる
const WP=[[[-.12,1.955,1.68,[-.72,.02],[-.34,.02,-1.12,.02]],[1.17,1.955,1.50,[-.36,.02],[-.12,.02,-.63,.02]]],[[-.262,2.018,1.62,[-.428,.142],[-.378,.178,-.918,.178]],[.898,2.006,1.10,[-.178,.294],[-.108,.124,-.323,.494]]]];
const wiper=k=>{const P=[],I=[],bar=(w,a,b,wd,h,n,t)=>{const o=P.length,dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=-dy/l*wd/2,ny=dx/l*wd/2;for(let i=0;i<=n;i++){const f=i/n,x=a[0]+dx*f,y=a[1]+dy*f,q=h(f);for(const[s,e]of[[-1,0],[-1,1],[1,1],[1,0]])P.push([w,x+nx*s,y+ny*s,q+e*t]);if(i)for(let j=0;j<4;j++){const p=o+(i-1)*4,m=(j+1)%4;I.push(p+j,p+m,p+4+m,p+j,p+4+m,p+4+j);}}const e=P.length-4;I.push(o,o+2,o+1,o,o+3,o+2,e,e+1,e+2,e,e+2,e+3);};
  WP[k].forEach((q,w)=>{const c=q[4],m=[(c[0]+c[2])/2,(c[1]+c[3])/2];bar(w,[0,0],q[3],.020,f=>.030+.020*Math.sin(Math.PI*f),8,.010);bar(w,[c[0],c[1]],[c[2],c[3]],.013,()=>.012,12,.014);bar(w,q[3],m,.012,()=>.026,2,.012);bar(w,[-.017,0],[.017,0],.034,()=>.004,1,.034);});
  const g=new T.BufferGeometry,F=new Float32Array(P.length*3);g.setAttribute('position',new T.BufferAttribute(F,3));g.setIndex(I);const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0x0c0d0e,roughness:.55,side:T.DoubleSide,flatShading:true,envMapIntensity:.22,transparent:true}));m.renderOrder=6;m.frustumCulled=false;      // 雨つぶの絵のあとに描く
  m.matrixAutoUpdate=false;m.visible=false;m.name='wiper';
  m.userData.pose=s=>{P.forEach(([w,x,y,h],i)=>{const q=WP[k][w],a=-q[2]*s,c=Math.cos(a),n=Math.sin(a),z=q[0]+x*c-y*n,Y=q[1]+x*n+y*c;F[i*3]=sf(k,Y,z)+h;F[i*3+1]=Y;F[i*3+2]=z;});g.attributes.position.needsUpdate=true;};m.userData.pose(0);return m;};
// 新1000形の止まったままのワイパーを、動くワイパーと入れ替えるために隠す(大きさでさがす。n1000/src/front_part.txt の Front_Wipers)
const BX=[[-1.184,-.641,2.192,2.205],[-.696,-.261,2.013,2.170],[-.278,-.248,2.003,2.034],[.570,.798,2.128,2.507],[.719,.908,2.004,2.310],[.885,.917,1.992,2.022]];
const still=N=>{const e=N.G['cab/k_plain'];if(!e)return null;const P=e.a.position,n=P.count,U=new Int32Array(n),at=new Map,find=i=>{while(U[i]!==i)i=U[i]=U[U[i]];return i;};for(let i=0;i<n;i++){U[i]=i;if(P.getX(i)<17.2)continue;const k=[P.getX(i),P.getY(i),P.getZ(i)].map(v=>v.toFixed(4)).join();if(at.has(k))U[i]=at.get(k);else at.set(k,i);}
  const A=e.i.array;for(let i=0;i<A.length;i+=3)for(const j of[1,2]){const a=find(A[i]),b=find(A[i+j]);if(a!==b)U[b]=a;}const bb=new Map;for(let i=0;i<n;i++){if(P.getX(i)<17.2)continue;const r=find(i),y=P.getY(i),z=P.getZ(i),b=bb.get(r)||[9,-9,9,-9];bb.set(r,[Math.min(b[0],z),Math.max(b[1],z),Math.min(b[2],y),Math.max(b[3],y)]);}
  const S=new Set;for(const[r,b]of bb)if(BX.some(q=>q.every((v,i)=>Math.abs(v-b[i])<.006)))S.add(r);const L=[e.i,e.f].map(I=>{const J=[];for(let i=0;i<I.array.length;i+=3)if(S.has(find(I.array[i])))J.push(i);return{I,J,o:J.map(i=>I.array.slice(i,i+3))};});
  return{n:S.size,set:hide=>{for(const q of L){q.J.forEach((i,j)=>{for(let k=0;k<3;k++)q.I.array[i+k]=hide?q.o[j][0]:q.o[j][k];});q.I.needsUpdate=true;}}};};
K.weather=X=>{const{sc,cam,S}=X,o={names:['晴れ','くもり','雨'],m:0,v:M[0]},SD0=K.sunDir.clone();let RA=null,ST=null,hid=false,ph=0,run=0,half=0;const WM={},cars=k=>k>16?X.N5&&X.N5()&&X.N5().cars[k-17]:k>8?X.N1K()&&X.N1K().cars[k-9]:X.KCAR()[k-1];
  o.pref=v=>{try{if(v===undefined){const q=+localStorage.getItem('kq_wx');return q===1||q===2?q:0;}localStorage.setItem('kq_wx',v);}catch{}return 0;};
  o.set=m=>{const v=o.v=M[m]||M[0];o.m=M[m]?m:0;K.sun[0].intensity=v.I;K.sun[1].intensity=v.c?1:0;if(v.c)K.sun[1].color.setRGB(v.c,v.w,v.g);else K.sun[1].color.setRGB(1,.933,.827);
    if(v.w)K.sunDir.set(-.03,.999,.02).normalize();else K.sunDir.copy(SD0);K.noShadow=v.c&&!v.w;      // 雨のときは、影の画像で雨のかかる所を見分ける
    K.wxSky.value.set(v.c,v.w,v.sky);sc.fog.color.setRGB(...v.fog[0]);sc.fog.near=v.fog[1];sc.fog.far=v.fog[2];if(!v.w){if(RA)RA.show(false);wipe(0,0);o.mute();}};
  // 目の慣れ。くもりでは外が暗いぶん、屋根の下や車内との明るさの差が小さい
  o.ex=(e,w,cab)=>{const v=o.v;if(!v.c)return e;return w==='car'?e*(cab?1:1.06):Math.max(1.05,e/(1+v.g)*1.45);};
  o.out=x=>o.v.c?Math.max(o.v.out,x/(1+o.v.g)):x;
  o.inn=(ex,car)=>o.v.c&&!car?Math.min(1+.45*o.v.g,2.3/ex):Math.min(1,2.3/ex);
  // ワイパー: 運転中の先頭の運転台か、いま入っている運転台で動かす。k: 車両の番号(1〜8 2100形、9〜16 新1000形、0 なし)
  const wipe=(k,dt)=>{const N=X.N1K(),t=k>8?1:0;if(k>16||!k&&run>16){const n=X.N5(),j=(k||run)-16;if(run&&run!==k){const u=car(run);if(u)u.uWp.value.x=0;if(run>16)n.wipe(run-16,0);else if(WM[run]){WM[run].userData.pose(0);WM[run].visible=false;}ph=half=0;}run=k;if(!k)return;ph=(ph+dt/K.wipeT)%1;const s=.5-.5*Math.cos(ph*2*Math.PI);n.wipe(j,s);car(k).uWp.value.x=1;car(k).uWp.value.y=ph;const q=ph<.5?0:1;if(q!==half){half=q;if(S.cab===k&&X.noise)X.noise(.16,420,.035);}return;}
    if(run>16){wipe(0,0);}if(k&&!WM[k]){const g=k>8?N&&N.cars[k-9].g:X.TRAIN()[k-1];if(!g)return;WM[k]=wiper(t);g.add(WM[k]);if(k>8){const j=k===9?16:9;if(!WM[j])N.cars[j-9].g.add(WM[j]=wiper(1));if(!ST)ST=still(N);}}
    if(run&&run!==k){const u=car(run);if(u)u.uWp.value.x=0;if(WM[run]){WM[run].userData.pose(0);WM[run].visible=false;}ph=half=0;}run=k;const h=k>8&&!!ST;if(h!==hid){hid=h;ST.set(h);for(const j of[9,16])if(WM[j])WM[j].visible=h;}
    if(!k)return;WM[k].visible=true;ph=(ph+dt/K.wipeT)%1;WM[k].userData.pose(.5-.5*Math.cos(ph*2*Math.PI));const u=car(k);u.uWp.value.x=1;u.uWp.value.y=ph;const q=ph<.5?0:1;if(q!==half){half=q;if(S.cab===k&&X.noise)X.noise(.16,420,.035);}},
    car=k=>cars(k)&&cars(k).u;
  // 中から見る窓の雨つぶ。いる車両の窓だけ描く
  const WD={};let inn=0;const drops=nk=>{if(nk===inn)return;if(WD[inn])for(const m of WD[inn])m.visible=false;inn=nk;if(!nk)return;if(!WD[nk]){const L=WD[nk]=[],N=X.N1K(),src=[],mt={},nm=m=>m.isMesh&&(/^glass_(side|front)$/.exec(m.material.name)||[])[0];
      if(nk>16)return;if(nk>8){if(!N)return;for(const m of N.cars[nk-9].ms)if(nm(m))src.push(m);}else X.TRAIN()[nk-1].traverse(m=>{if(nm(m)&&!X.inside(nk,m))src.push(m);});
      for(const m of src){const q=nm(m)+'_drop',c=mt[q]=mt[q]||(nk>8?N.mat(q,{u:N.cars[nk-9].u,k:nk-8}):K.trainMat(new T.MeshStandardMaterial({name:q}),false,X.KCAR()[nk-1])),d=new T.Mesh(m.userData.lod?m.userData.lod[0]:m.geometry,c);d.position.copy(m.position);d.quaternion.copy(m.quaternion);d.scale.copy(m.scale);d.matrix.copy(m.matrix);d.matrixAutoUpdate=false;d.renderOrder=5;d.name='drop';d.castShadow=false;m.parent.add(d);L.push(d);}}
    for(const m of WD[nk])m.visible=true;};
  // 雨音: 高い「サー」と、屋根をたたく低い音の2つ
  let C=null;const snd=(a,b)=>{const c=X.AC();if(!c)return;if(!C){if(!a&&!b)return;const n=c.sampleRate*3|0,bf=c.createBuffer(1,n,c.sampleRate),d=bf.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(.55+.45*Math.random());const s=c.createBufferSource();s.buffer=bf;s.loop=true;const mk=(ty,f,q)=>{const F=c.createBiquadFilter(),g=c.createGain();F.type=ty;F.frequency.value=f;F.Q.value=q;g.gain.value=0;s.connect(F).connect(g).connect(c.destination);return g;};C={c,a:mk('bandpass',3600,.45),b:mk('lowpass',620,.3)};s.start();}C.a.gain.setTargetAtTime(a,C.c.currentTime,.25);C.b.gain.setTargetAtTime(b,C.c.currentTime,.25);};
  o.mute=()=>{if(C)snd(0,0);};
  o.tick=(dt,nk)=>{const v=o.v;drops(v.w?nk:0);if(!v.c)return;K.wxT.value=(K.wxT.value+dt)%36000;if(!v.w)return;const L=X.LN(),D=X.DR(),N=X.N1K(),tun=L?L.tun:0;if(!RA)RA=rain({...X,h:()=>X.R.domElement.height});RA.tick(dt,tun,nk);
    const drv=D&&D.on,k0=drv?D.V.B+(D.dir>0?D.V.N:1):S.cab||0,k=k0&&(car(k0).uDay.value>.45||ph>.02&&ph<.98&&run===k0)?k0:0;wipe(k,dt);      // 屋根の下に停まっているときは、往復の終わりで止める
    for(let i=1;i<=22;i++){const u=car(i);if(!u||!u.uWp)continue;const t=i>8,j=i>16?i-16:t?i-8:i,mine=drv&&D.mineK(i);u.uWp.value.z=i>16?2:t?1:0;u.uWp.value.w=mine?D.v*D.dir*(t?j===1?-1:1:j===8?1:-1):0;}
    if(!S.snd||tun>.6){snd(0,0);return;}const p=cam.position,q=X.so(p.x,-p.z),rf=L&&L.cover>.5||S.at&&/^p[12]$/.test(S.at.w)&&q[0]<77||S.at&&/^(st|con)$/.test(S.at.w);if(nk)snd(.012,S.cab?.12:.095);else if(rf)snd(.045,.085);else snd(.070,.035);};
  return o;};
})();
