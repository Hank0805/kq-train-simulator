// ホームドア(泉岳寺)。電車が停まってドアが開くと、同じ動きで開く。このファイルを消せば、閉じたままの形になり、通り抜けを止める物もなくなる
// 実物は、都営浅草線の「電車のドアに貼った QRコードをカメラで読み、電車のドアの数に合わせて開け閉めする」方式(東京都交通局の発表、2020年12月23日)。だから2扉の2100形も停まれる。ゲームでは、2100形と6両の1500形のときは、電車のドアがある所だけ開く
// 形は walk/build/line_station30.py(名前が pdoor と pdglass の部品)。駅のデータの pd: 扉の中心の S、開く幅の半分 w、ふちからの距離 d、内側の向き sg。部品の粗さの値の大きいほうが、S の大きい側へ開く扉
(()=>{const K=KQR,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),ease=v=>v*v*(3-2*v);
// L: line.js の中身、DR(): drive.js の中身、S: walk.js の状態
K.pdoor=(L,DR,S)=>{const Q=L.J.stations.filter(q=>q.pd).map(q=>({q,pd:q.pd,op:{main:0,'1':0},was:{main:-1,'1':-1},two:{main:0,'1':0}}));if(!Q.length)return null;const seen=new WeakSet;let M=[];
  const edge=(id,s,e)=>(id==='main'?0:L.od(s))+e.o;
  // 閉じたままの扉。i: 電車の先頭から数えた番号(0〜23)。2100形はまん中の扉、6両の1500形は電車がいない前後1両ずつ(8両の停止範囲のまん中に停める)
  const off=(w,id,i)=>w.two[id]===1?i%3===1:w.two[id]===2?i<3||i>20:false;
  // 読み込んだ部品を、扉ごとに分ける
  const scan=()=>{for(const m of L.ms){if(!/^pd(oor|glass)$/.test(m.name)||seen.has(m))continue;seen.add(m);const a=m.geometry.attributes.position,V=Float32Array.from(a.array),R=m.geometry.attributes.aM,g=[];for(const w of Q)for(const id of['main','1']){const e=w.pd[id],P=e.c.map((c,i)=>{const o=edge(id,c,e),p=L.pt(c,o),r=L.pt(c+1,o),n=Math.hypot(r[0]-p[0],r[1]-p[1]);return{i,p,t:[(r[0]-p[0])/n,(r[1]-p[1])/n],v:[[],[]]};});
      for(let j=0;j<a.count;j++){const x=V[j*3],y=-V[j*3+2];let b=null,d=1.9;for(const q of P){const h=Math.hypot(x-q.p[0],y-q.p[1]);if(h<d){d=h;b=q;}}if(b)b.v[Math.round(R.getX(j)*(R.normalized?255:1)/255*100)%8>3?1:0].push(j);}
      for(const q of P)if(q.v[0].length+q.v[1].length)g.push({w,id,...q});}if(g.length)M.push({m,a,V,g});}M=M.filter(q=>q.m.parent);};
  const now=(w,id)=>{const D=DR&&DR();if(!D||!D.on&&!D.d||D.lane!==id)return 0;const v=D.V,st=w.q.stop,h=id==='main'?L.us(id,st.up)-v.HEAD:L.us(id,st.down)-v.F0;w.two[id]=v===D.V2?1:v===D.V3?2:0;return Math.abs(D.d-h)<40?ease(clamp(S[v.dr],0,1)):0;};
  L.pdoors=()=>Q.map(w=>({n:w.q.name,op:{...w.op},two:{...w.two},parts:M.reduce((n,q)=>n+q.g.length,0)}));
  const shut=(w,id,i)=>w.op[id]<.6||off(w,id,i);                                                // 2100形では、まん中の扉は開かない(まん中にはドアがない)
  L.gate=(s,o)=>{for(const w of Q){if(s<w.pd.main.c[0]-3||s>w.pd.main.c[23]+20&&s>w.pd['1'].c[23]+3)continue;for(const id of['main','1']){const e=w.pd[id],d=(o-edge(id,s,e))*e.sg;if(d<-.4||d>w.pd.d[1]+.2)continue;const n=e.c.length;for(let i=0;i<n;i++)if(Math.abs(s-e.c[i])<w.pd.w+.01)return shut(w,id,mid(id,i));}}return false;};
  // 扉の番号を、電車の先頭から数えた番号にそろえる(上り線は S の大きい側が先頭)
  const mid=(id,i)=>id==='main'?23-i:i;
  const t0=L.tick;L.tick=(E,Y)=>{t0(E,Y);if(L.fresh||!M.length)scan();for(const w of Q)for(const id of['main','1']){const v=now(w,id);w.op[id]=v;if(Math.abs(v-w.was[id])<1e-4)continue;const cl=v<.6&&w.was[id]>=.6;w.was[id]=v;
      for(const q of M){let n=0;for(const g of q.g){if(g.w!==w||g.id!==id)continue;const k=off(w,id,mid(id,g.i))?0:v*(w.pd.w-.02);n=1;for(const j of[0,1]){const x=g.t[0]*(j?k:-k),y=g.t[1]*(j?k:-k);for(const u of g.v[j]){q.a.array[u*3]=q.V[u*3]+x;q.a.array[u*3+2]=q.V[u*3+2]-y;}}}if(n)q.a.needsUpdate=true;}
      // 閉まるときに、扉のところに立っていたら、ホームの内側へ押しもどす
      if(cl&&S.at&&/^m/.test(S.at.w||'')){const[s,o]=L.so(S.x,-S.z),e=w.pd[id],b=edge(id,s,e),d=(o-b)*e.sg;if(d>-.4&&d<w.pd.d[1]+.21&&s>e.c[0]-9&&s<e.c[e.c.length-1]+9){const p=L.pt(s,b+e.sg*(w.pd.d[1]+.24));S.x=p[0];S.z=-p[1];}}}};
  return{Q,M:()=>M};};
})();
