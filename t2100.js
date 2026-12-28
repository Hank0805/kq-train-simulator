// 2番線の2100形(2101編成)を動かす部品。drive.js が使う。このファイルを消せば、2100形は停まったままで動く
// 出典: 起動加速度 3.5、常用減速度 4.0、非常減速度 4.5 km/h/s、T字形ワンハンドル、力行1〜5・常用ブレーキ1〜5・非常(Wikipedia「京急2100形電車」)
// ハンドルの軸と段ごとの角度は src/mascon.py(写真4枚と動画からの推定)。ブレーキは7段(2109号車の2022年の写真。2108号車の2013年の写真では5段)。推定: 車両が動いたときの外側の明るさ
(()=>{const T=THREE,K=KQR,V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),PI=Math.PI;
// 動くハンドルの点の明るさに下限を付ける。光は停めた向き(机の側へ倒した所)で計算してあるので、机に伏せた面が真っ黒のままになる。a: aL の配列、I: 点の番号
const lift=(a,I)=>{for(let k=0;k<4;k++){const v=I.map(i=>a[i*4+k]).sort((x,y)=>x-y),f=v[v.length*.85|0]*.72;for(const i of I)a[i*4+k]=Math.max(a[i*4+k],Math.round(f+(a[i*4+k]/(v[v.length-1]||1))*f*.3));}};
// ハンドルの部品だけを、車内のモデルから切り離す(1号車と8号車で同じ形)。範囲は先頭車の座標で、軸の棒と、握り
const PV=[17.3219,1.8764],PT=25.72*PI/180,PC=Math.cos(PT),PS=Math.sin(PT),inH=(x,y,z)=>{const a=x-PV[0],b=y-PV[1],u=a*PC-b*PS,r=a*PS+b*PC,w=Math.abs(z-.768);return r>.045&&r<.217&&Math.abs(u)<.027&&(w<.0165||r>.151&&w<.180);};      // 首と握り。停めてあるときの傾き(目盛り板から33度)で作ってある
K.t2100cut=scene=>{let n=0;const p=V3();scene.updateMatrixWorld(true);const L=[];scene.traverse(m=>{if(!m.isMesh||!m.geometry.index)return;let r=m;while(r.parent&&r.parent!==scene)r=r.parent;if((r.userData.name||r.name).startsWith('i1'))L.push(m);});
  for(const m of L){const g=m.geometry,P=g.attributes.position,I=g.index.array,c=new Int8Array(P.count);let any=0;const J=[];for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).applyMatrix4(m.matrixWorld);const y=-p.z;if(inH(p.x,p.y,y)){c[i]=1;any++;J.push(i);}}if(any<12)continue;if(g.attributes.aL)lift(g.attributes.aL.array,J);
    const A=[],B=[];for(let i=0;i<I.length;i+=3)(c[I[i]]&&c[I[i+1]]&&c[I[i+2]]?B:A).push(I[i],I[i+1],I[i+2]);if(!B.length)continue;const C=I.constructor,h=new T.BufferGeometry;for(const q in g.attributes)h.setAttribute(q,g.attributes[q]);h.setIndex(new T.BufferAttribute(new C(B),1));h.boundingSphere=null;g.setIndex(new T.BufferAttribute(new C(A),1));const o=new T.Mesh(h,m.material);o.name='mc_handle';o.userData.mc=1;o.position.copy(m.position);o.quaternion.copy(m.quaternion);o.scale.copy(m.scale);m.parent.add(o);n+=B.length/3;}
  return n;};
// X: {CARS, KCAR, TRAIN, TR, INTS}
K.t2100=X=>{const{CARS,KCAR,TRAIN,TR}=X,F0=TR.tracks[1].stop_front_s,HEAD=F0+144.34,xc=k=>8.985-18*(k-1),sX=x=>F0+17.97-x,off=k=>-xc(k)+(k===8?-108.4:-18*(k-1)),sOf=(k,x)=>k===8?F0+126.37+x:F0+17.97+18*(k-1)-x;
  const day=s=>s<66?.3:s<74?.3+(s-66)*.0125:s<88?.4+(s-74)*.6/14:1,DAY=[0,.3,.3,.3,.4,1,1,1,1],LS={value:Array.from({length:24},()=>V3(1,1,1))},q1=V3(),MZ=new T.Matrix4,MO=new T.Matrix4,MR=new T.Matrix4().makeRotationY(PI);
  const cars=KCAR.map((c,i)=>{const k=i+1,u=c.u;u.uLS=LS;return{k,M:c.M,u,g:TRAIN[i],mats:c.mats,car:c,c:V3(),b0:[u.bA.value.clone(),u.bB.value.clone()],env:null,sh:null,ao:null};});
  // 停まっているときに計算した外側の光から、2番線の場所ごとの明るさを求める(動いたときの補正に使う)
  let ok=0;const levels=()=>{ok=1;const A=LS.value.map(()=>[0,0,0]),N=LS.value.map(()=>[0,0,0]),I=new T.Matrix4,p=V3();for(const c of cars){const dr=c.k===8?1:-1;c.g.updateMatrixWorld(true);I.copy(c.M).invert();c.g.traverse(m=>{const L=m.isMesh&&m.geometry.attributes.aL;if(!L||!/film|body_side/.test(m.material.name)||/sticker/.test(m.material.name))return;const P=m.geometry.attributes.position;for(let i=0;i<P.count;i+=2){p.fromBufferAttribute(P,i).applyMatrix4(m.matrixWorld).applyMatrix4(I);const h=p.y>3.5?2:p.y<3.1&&p.y>1.4&&Math.abs(p.z)>1.3?(p.z*dr<0?0:1):-1;if(h<0)continue;const j=Math.round(sOf(c.k,p.x)/8);if(j<0||j>23)continue;A[j][h]+=(L.array[i*4]**2*.3+L.array[i*4+1]**2*.6+L.array[i*4+2]**2*.1)/65025*2;N[j][h]++;}});}
    for(let h=0;h<3;h++){const a=A.map((r,j)=>N[j][h]?r[h]/N[j][h]:-1);for(let j=1;j<24;j++)if(a[j]<0)a[j]=a[j-1];for(let j=22;j>=0;j--)if(a[j]<0)a[j]=a[j+1];const o=a.slice(12,18).reduce((x,y)=>x+y)/6;for(let j=0;j<24;j++)LS.value[j].setComponent(h,j>18?o:a[j]);}};
  // 駅の外では、電車の下の暗がりを、薄い黒い面で表す(n1k.js と同じ。駅の中は計算した光を使う)
  const under=c=>{const g=new T.BufferGeometry,V=[],A=[],I=[],X=[0,.75,17.2,17.95],Z=[-2.1,-1.25,1.25,2.1];for(let i=0;i<4;i++)for(let j=0;j<4;j++){V.push(X[i],-.13,Z[j]);A.push(0,0,0,j>0&&j<3?.78:0);if(i<3&&j<3){const n=i*4+j;I.push(n,n+1,n+5,n,n+5,n+4);}}g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.setAttribute('color',new T.Float32BufferAttribute(A,4));g.setIndex(I);const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));m.matrixAutoUpdate=false;m.renderOrder=2;m.visible=false;c.g.add(m);return m;};
  // 編成を、停止位置から品川方へ d m 動かす。at(S) は線路の中心[東, 北, 高さ]。車両は台車の中心2点で線路に乗せる
  const place=(d,at)=>{if(!ok)levels();const mv=Math.abs(d)>1e-4;for(const c of cars){const k=c.k,dr=k===8?1:-1,x=xc(k),p=at(sX(x-6)+d),q=at(sX(x+6)+d),u=c.u;
      c.M.makeTranslation((p[0]+q[0])/2,((p[2]||0)+(q[2]||0))/2,-(p[1]+q[1])/2).multiply(MZ.makeRotationY(Math.atan2(q[1]-p[1],q[0]-p[0]))).multiply(MZ.makeRotationZ(Math.atan2((q[2]||0)-(p[2]||0),Math.hypot(q[0]-p[0],q[1]-p[1])))).multiply(MO.makeTranslation(off(k),0,0));if(k===8)c.M.multiply(MR);
      u.cI.value.copy(c.M).invert();c.g.matrix.copy(c.M);c.g.updateMatrixWorld(true);c.c.set(8.985,2,0).applyMatrix4(c.M);const s=sOf(k,8.985)+d,out=s>84;u.uMv.value.set(sOf(k,0),dr,d,mv?at.dk?at.dk(s):1:0);u.uDay.value=mv?day(s):DAY[k];
      if(out&&mv){u.bA.value.set(-160,.35,-9.5);u.bB.value.set(160,60,9.5);}else{u.bA.value.copy(c.b0[0]);u.bB.value.copy(c.b0[1]);u.bA.value.x-=d*dr;u.bB.value.x-=d*dr;}
      const e=mv&&out&&k<5?KCAR[7].env:c.car.env;if(e&&c.env!==e){c.env=e;for(const m of c.mats)m.envMap=e;}
      for(const j of[0,1]){q1.setFromMatrixPosition(c.M);u.uSh.value[j].copy(c.sh?c.sh[j]:q1).sub(q1);}if(!c.ao)c.ao=under(c);c.ao.visible=mv&&s>HEAD+4;}
    };
  const shot=j=>{for(const c of cars){if(!c.sh)c.sh=[V3().setFromMatrixPosition(c.M),V3().setFromMatrixPosition(c.M)];c.sh[j].setFromMatrixPosition(c.M);c.u.uSh.value[j].set(0,0,0);}};
  // 前照灯と尾灯。停まっているときと同じく 8号車が先頭(1)。三崎口ゆきは 1号車が先頭(-1)
  const find=(k,re)=>{let r=null;TRAIN[k-1].traverse(m=>{if(m.isMesh&&re.test(m.material.name))r=r||m;});return r;},own=[find(8,/head_light/),find(1,/tail_on/)],L2=[[1,own[0]],[8,own[1]]].map(([k,s])=>{if(!s)return null;const c=KCAR[k-1],o=s.material,m=K.trainMat(o,false,c);m.emissive.copy(o.emissive);m.emissiveIntensity=o.emissiveIntensity;m.polygonOffset=true;m.polygonOffsetFactor=-1.5;m.polygonOffsetUnits=-3;if(c.env)m.envMap=c.env;c.mats.push(m);
      s.updateMatrixWorld(true);const q=new T.Mesh(s.geometry,m);q.matrixAutoUpdate=false;q.matrix.copy(s.matrixWorld).premultiply(new T.Matrix4().copy(KCAR[(k===1?8:1)-1].M).invert());q.visible=false;TRAIN[k-1].add(q);return q;}),own0=own.map(m=>m?m.material.emissiveIntensity:0);const tc=own[1]&&own[1].material.color.clone(),tr=new T.Color(.0176,.0052,.006);      // tr: 消えている尾灯の色(src/build_car.py の tail_red)
  
  const lead=dir=>{for(const m of L2)if(m)m.visible=dir<0;own.forEach((m,i)=>{if(m)m.material.emissiveIntensity=dir<0?own0[i]*.02:own0[i];});if(own[1])own[1].material.color.copy(dir<0?tr:tc);};
  // 運転台: ハンドルと、速度計の針。針の絵は消してある(walk/build/dial2100.py)。目盛りは 0〜140 km/h が 270度
  const HD=[],ND=[];for(const k of[1,8]){const g=TRAIN[k-1],I=KCAR[k-1].M.clone().invert();g.traverse(m=>{if(m.userData.mc&&m.isMesh){m.updateMatrixWorld(true);HD.push({m,k,B:I.clone().multiply(m.matrixWorld),P:m.parent,a:0});}});
    const G=new T.Group,b=new T.Matrix4().makeBasis(V3(0,0,1),V3(.552,.8338,0),V3(-.8338,.552,0)).setPosition(17.5095,2.0265,-.862);G.matrixAutoUpdate=false;G.matrix.copy(b);const s=new T.Shape([[-.0013,-.0085],[.0013,-.0085],[.0004,.0355],[-.0004,.0355]].map(p=>new T.Vector2(...p))),mt=c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide}),n=new T.Mesh(new T.ShapeGeometry(s),mt(0x9a9a94)),h=new T.Mesh(new T.CircleGeometry(.0064,20),mt(0x6a6a66));n.position.z=.0012;h.position.z=.0018;G.add(n,h);const it=X.INTS[k];(it||g).add(G);ND.push(n);}
  const needle=v=>{for(const n of ND)n.rotation.z=(135-270*Math.min(150,v)/140)*PI/180;};needle(0);
  const R1=new T.Matrix4,R2=new T.Matrix4,hset=()=>{for(const h of HD){R1.makeTranslation(PV[0],PV[1],0).multiply(R2.makeRotationZ(h.a)).multiply(R2.makeTranslation(-PV[0],-PV[1],0)).multiply(h.B);h.P.updateMatrixWorld(true);R2.copy(h.P.matrixWorld).invert().multiply(KCAR[h.k-1].M);h.m.matrixAutoUpdate=false;h.m.matrix.copy(R2).multiply(R1);h.m.updateMatrixWorld(true);}};
  const handle=(t,k)=>{let f=0;for(const h of HD){const a=h.k===k?(33-t)*PI/180:0;if(Math.abs(a-h.a)>1e-5){h.a=a;f=1;}}if(f)hset();};      // t: 目盛り板に垂直が0度、奥(車の前、+x)が+。運転していない側は、停めてあるときの33度
  return{cars,place,shot,lead,needle,handle,sOf,HEAD,F0,LS,HD,ND,AX:[2.985,14.985],AX8:[2.615,14.615]};};
})();
