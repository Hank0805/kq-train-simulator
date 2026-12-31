// 金沢検車区の留置線。走っていない電車の、ふだんの置き場所(2026-12-31、利用者の依頼「今三崎口に止まってるやつを金沢検車区に移動できる？」)
// 位置は国土地理院の2021年の空中写真から: 8両の電車が S 25,200〜25,345 に並んで停まっている2本の線。1500形は、同じ写真で6両の電車が停まっている、となりの線(32番)。線路の数値は model/depot.json(walk/build/depot.py)
// 推定: どちらの線にどの形式がいるか、停車中は前照灯と尾灯が消えていること。作り物: 留置線のわきを歩けること、ボタンでの乗り降り(実物では、立ち入れない場所)
// このファイルを消せば、電車は前のとおり三崎口に停まる
(()=>{const K=KQR,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t;
const D0=25200,P0=3.9,OT=[-33.2,-37.1,-28.6],OF=[0,0,2],SG=[1,-1,1],AR=[25197,25392,-46.5,-22.5],GH=-.17,HW=1.6;      // D0: 編成のずれの長さ(屋外の扱いになる大きい数)。P0: 線の端から1号車の先まで。OT: 線の左右の位置。OF: 線の端のずれ。SG: わきを歩く側(+ が品川方へ向かって左)。AR: 歩ける範囲 [S, S, o, o]。GH: レールの上面から砕石まで。HW: 車体の幅の半分とすきま
// A: drive.js の中身 {J: depot.json, V1, V2, S, CARS, LN, at0(電車) 前照灯などを消す, idle(電車) 置き場所にいるか, V, EYE}
K.depot=A=>{const{J,V1,V2,V3,S,CARS,LN}=A,Q=J.tracks,P={on:true},ix=v=>v===V1?1:v===V3?2:0,vs=()=>[V2,V1,V3].filter(v=>v&&v.ok()),vOf=k=>k>16?V3:k>8?V1:V2;try{P.on=localStorage.getItem('kq_pk')!=='m';}catch{}
  P.pref=on=>{P.on=on;try{localStorage.setItem('kq_pk',on?'k':'m');}catch{}};
  // 線の端からの長さ l の場所 [東, 北, 高さ]
  const pt=(i,l)=>{const q=Q[i],x=clamp(l/J.step,0,q.length-1.001),a=x|0,f=x-a;return[0,1,2].map(k=>lerp(q[a][k],q[a+1][k],f));};
  const ats=new Map,at=v=>{if(!ats.has(v)){const f=u=>pt(ix(v),u-D0-v.F0+P0+OF[ix(v)]);f.dk=()=>1;ats.set(v,f);}return ats.get(v);};P.at=at;P.D0=D0;
  P.put=v=>{v.place(D0,at(v));v.under(5000);v.lead(0);};
  const here=v=>A.inD(v)&&A.idle(v)&&(v!==V3||A.ok3());P.here=v=>!!v&&here(v);
  // ---- 歩く。z: いまの足もとの高さ
  const gz=s=>pt(0,s-J.s0)[2]+GH,inA=(s,o)=>s>AR[0]&&s<AR[1]&&o>AR[2]&&o<AR[3];
  const body=(s,o)=>{for(const v of vs())if(here(v)){const a=J.s0+P0-.7,b=J.s0+P0+v.HEAD-v.F0+.7;if(s>a&&s<b&&Math.abs(o-OT[ix(v)])<HW)return true;}return false;};
  P.floor=(E,N)=>{const L=LN(),p=L.pt(25290,-34);if(Math.hypot(E-p[0],N-p[1])>130)return null;const[s,o]=L.so(E,N);return inA(s,o)&&!body(s,o)?{h:gz(s),w:'dp'}:null;};
  const stand=(s,o,s1,o1,pit=0)=>{const L=LN(),[E,N]=L.pt(s,o),b=L.pt(s1,o1);S.sit=null;S.cab=0;S.x=E;S.z=-N;S.y=S.y0=gz(s);S.yaw=Math.atan2(-(b[0]-E),b[1]-N);S.pit=pit;S.at={h:S.y0,w:'dp'};};P.stand=stand;
  // 乗降ドアの場所(車両の中の X)
  const dx=(v,k)=>v.dx(k);
  // 「移動」の行き先
  P.spots=()=>[['電車の前',()=>stand(25360,-30.6,25340,-34.9,.05)],...vs().filter(here).map(v=>[v.n+'のわき',()=>{const k=v.N-1,c=CARS[v.B+k-1],p=c.w(dx(v,k)[1],0,0),s=LN().so(p.x,-p.z)[0],i=ix(v),g=SG[i];stand(s,OT[i]+g*(i===2?4.4:4.7),s+23,OT[i]+g*.2,.05);}])];      // 後ろから2両目のドアのそば
  P.front=v=>{const e=J.s0+P0+v.HEAD-v.F0;stand(e+11.6,OT[ix(v)]+SG[ix(v)]*3.4,e-3.4,OT[ix(v)],.05);};
  // ---- 乗り降り。いちばん近い乗降ドアの所で、ボタンで行き来する
  const near=()=>{const a=S.at;if(!a||S.sit||S.cab)return null;if(a.w==='car'){const v=vOf(a.k);if(!v||!here(v))return null;const c=CARS[a.k-1],x=c.ix(S.x,-S.z);let b=dx(v,a.k-v.B)[0];for(const q of dx(v,a.k-v.B))if(Math.abs(q-x)<Math.abs(b-x))b=q;return Math.abs(b-x)<2.2?{v,c,x:b,out:1}:null;}
    if(a.w!=='dp')return null;let b=null;for(const v of vs())if(here(v))for(let k=1;k<=v.N;k++){const c=CARS[v.B+k-1];if(Math.hypot(c.w(9,0,0).x-S.x,c.w(9,0,0).z-S.z)>13)continue;const y=c.iy(S.x,-S.z);if(Math.abs(y)>5.4||y*c.iy(...LN().pt(LN().so(c.w(9,0,0).x,-c.w(9,0,0).z)[0],OT[ix(v)]+SG[ix(v)]*3))<0)continue;for(const x of dx(v,k)){const d=Math.hypot(c.ix(S.x,-S.z)-x,Math.abs(y)-1.5);if(d<4&&(!b||d<b.d))b={v,c,x,d,k:v.B+k};}}return b;};
  P.hop=()=>{const q=near();return q?q.out?'電車から降りる':q.v.n+'に乗る':'';};
  P.go=()=>{const q=near();if(!q)return;const{v,c,x}=q;if(q.out){const L=LN(),p=c.w(x,0,0),s=L.so(p.x,-p.z)[0],g=SG[ix(v)];stand(s,OT[ix(v)]+g*2.75,s+9,OT[ix(v)]+g*1.2);}else{const p=c.w(x,0,v.h);S.x=p.x;S.z=p.z;S.y=S.y0=p.y;S.yaw=c.yaw-Math.PI/2;S.pit=0;S.at={h:p.y,w:'car',k:q.k};}};
  return P;};
})();
