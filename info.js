// 行先表示と、車内の液晶・運転台の画面を、走る向きと次の駅に合わせて変える。このファイルを消せば、前のまま(いつも「泉岳寺」「三浦海岸」)で動く
// 絵はすべて自作。上りの行先は「品川方面泉岳寺」、下りは「三崎口」。駅番号・読み・ローマ字は駅名標(src/line_textures*.py)と同じ
// 推定・作り物: 液晶の文の切り替わり(つぎは → まもなく → ただいま)、下りの幕の文字の間、下りの駅の並びの向き
(()=>{const T=THREE,K=KQR,Z=1.5,W=1024,H=372;
const ST=[['三崎口','みさきぐち','Misakiguchi',72],['三浦海岸','みうらかいがん','Miurakaigan',71],['津久井浜','つくいはま','Tsukuihama',70],['京急長沢','けいきゅうながさわ','Keikyu Nagasawa',69],['YRP野比','わいあーるぴーのび','YRP Nobi',68],['京急久里浜','けいきゅうくりはま','Keikyu Kurihama',67],['北久里浜','きたくりはま','Kitakurihama',66],['新大津','しんおおつ','Shin-otsu',65],['堀ノ内','ほりのうち','Horinouchi',61],['県立大学','けんりつだいがく','Kenritsudaigaku',60],['横須賀中央','よこすかちゅうおう','Yokosuka-chuo',59],['汐入','しおいり','Shioiri',58],['逸見','へみ','Hemi',57],['安針塚','あんじんづか','Anjinzuka',56],['京急田浦','けいきゅうたうら','Keikyu Taura',55],['追浜','おっぱま','Oppama',54],['金沢八景','かなざわはっけい','Kanazawa-hakkei',50],['金沢文庫','かなざわぶんこ','Kanazawa-bunko',49],['能見台','のうけんだい','Nokendai',48],['京急富岡','けいきゅうとみおか','Keikyu Tomioka',47],['杉田','すぎた','Sugita',46],['屏風浦','びょうぶがうら','Byobugaura',45],['上大岡','かみおおおか','Kamiooka',44],['弘明寺','ぐみょうじ','Gumyoji',43],['井土ヶ谷','いどがや','Idogaya',42],['南太田','みなみおおた','Minami-Ota',41],['黄金町','こがねちょう','Koganecho',40],['日ノ出町','ひのでちょう','Hinodecho',39],['戸部','とべ','Tobe',38],['横浜','よこはま','Yokohama',37],['神奈川','かながわ','Kanagawa',36],['京急東神奈川','けいきゅうひがしかながわ','Keikyu Higashi-kanagawa',35],['神奈川新町','かながわしんまち','Kanagawa-shimmachi',34],['子安','こやす','Koyasu',33],['京急新子安','けいきゅうしんこやす','Keikyu Shin-koyasu',32],['生麦','なまむぎ','Namamugi',31],['花月総持寺','かげつそうじじ','Kagetsu-sojiji',30],['京急鶴見','けいきゅうつるみ','Keikyu Tsurumi',29],['鶴見市場','つるみいちば','Tsurumi-ichiba',28],['八丁畷','はっちょうなわて','Hatchonawate',27],['京急川崎','けいきゅうかわさき','Keikyu Kawasaki',20],['六郷土手','ろくごうどて','Rokugodote',19],['雑色','ぞうしき','Zoshiki',18],['京急蒲田','けいきゅうかまた','Keikyu Kamata',11],['梅屋敷','うめやしき','Umeyashiki',10],['大森町','おおもりまち','Omorimachi',9],['平和島','へいわじま','Heiwajima',8],['大森海岸','おおもりかいがん','Omorikaigan',7],['立会川','たちあいがわ','Tachiaigawa',6],['鮫洲','さめず','Samezu',5],['青物横丁','あおものよこちょう','Aomono-yokocho',4],['新馬場','しんばんば','Shimbamba',3],['北品川','きたしながわ','Kita-shinagawa',2],['品川','しながわ','Shinagawa',1]];
// 元の絵の中の場所 [x, y, 幅, 高さ] と、この絵の中の左上。t: 2100形(2048角)、k: 新1000形(1024角)
const RG={t:[[0,1640,480,270,512,0],[0,1040,320,27,340,290],[1466,1320,213,35,340,330]],k:[[0,0,500,282,0,0],[512,470,330,50,0,290]]};
const cv=document.createElement('canvas');cv.width=W*Z;cv.height=H*Z;const g=cv.getContext('2d'),tx=new T.CanvasTexture(cv);tx.flipY=false;tx.encoding=T.sRGBEncoding;tx.anisotropy=8;const U={tInfo:{value:tx}};
const FN='"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP",sans-serif',tt=(x,y,s,n,c,a='center',b=700)=>{g.font=`${b} ${n}px ${FN}`;g.textAlign=a;g.textBaseline='middle';g.fillStyle=c;g.fillText(s,x,y+n*.04);},bx=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);},ci=(x,y,r,c,o,w)=>{g.beginPath();g.arc(x,y,r,0,7);if(c){g.fillStyle=c;g.fill();}if(o){g.strokeStyle=o;g.lineWidth=w;g.stroke();}};
const HD=['つぎは','まもなく','ただいま'],EN=['Next','Arriving at','Now at'],reg=(v,i,f)=>{const[, ,w,h,x,y]=RG[v][i];g.save();g.setTransform(Z,0,0,Z,x*Z,y*Z);g.beginPath();g.rect(0,0,w,h);g.clip();f(w,h);g.restore();};
// 種別(types.js)。なければ、前と同じ「快特」と全駅の並び。lst: 路線図に並べる駅(停まる駅だけ)と、いまの駅の番号
const TY=()=>K.types,tyn=s=>TY()?TY().T[s.ty||0]:{n:'快特',en:'Limited Express'},dest=(d,s)=>d>0?['泉岳寺','Sengakuji']:TY()&&tyn(s).dn||['三崎口','Misakiguchi'],lst=s=>{const L=TY()&&s.ty!==undefined?ST.filter((q,k)=>k===s.i||TY().ok(q[0],s.ty)):ST;return[L,L.indexOf(ST[s.i])];};
// 新1000形: 扉の上の液晶(配色は intsign.py と同じ)と、運転台のモニターの上の2段
const drawK=s=>{const[dn,de]=dest(s.dir,s),q=ST[s.i],ty=tyn(s),[SL,si]=lst(s);reg('k',0,(w,h)=>{bx(0,0,w,h,'#fafbfc');bx(0,0,w,74,'#1c346e');tt(16,22,ty.n,24,'#fff','left');tt(90,22,dn+' ゆき',24,'#fff','left');tt(16,54,ty.en+'  for '+de,14,'#cddcfa','left');tt(20,104,HD[s.st],20,'#5a5f69','left');const n=q[0].length>4?64:72;tt(250,152,q[0],n,'#141822');tt(250,206,q[2],26,'#3c424e');
    let a=s.st===2?si:si-s.dir;if(a<0||a>=SL.length)a=si;a=s.dir>0?Math.min(a,SL.length-5):Math.max(a,4);bx(40,242.5,420,7,'#cd192d');for(let j=0;j<5;j++){const k=a+j*s.dir,x=40+j*105;ci(x,246,8,k===si?'#f0a000':'#fff','#1e222c',2.4);tt(j===0?Math.max(x+14,SL[k][0].length*6+4):j===4?Math.min(x-14,496-SL[k][0].length*6):x,268,SL[k][0],12,'#282c36');}});
  const nx=s.st===2&&SL[si+s.dir]?SL[si+s.dir]:q;reg('k',1,(w,h)=>{bx(0,0,w,h,'#090a0c');for(const[x,y,a,b]of[[6,0,318,1.2],[6,14,318,1.2],[44,33,280,1.2],[6,48,318,1.2],[44,14,1.2,34],[196,33,1.2,15],[323,0,1.2,49]])bx(x,y,a,b,'#4aa060');const W='#f4f4f0';tt(12,7.4,'1145',10,W,'left');tt(100,7.4,'8両',10,W,'left');g.fillStyle='#46dc3c';g.beginPath();g.arc(199,7.7,5.2,1.57,4.71);g.arc(227,7.7,5.2,-1.57,1.57);g.fill();tt(50,24.5,'種別',8,W,'left');tt(72,24.5,ty.n,15,W,'left');tt(134,24.5,'行先',8,W,'left');tt(158,24.5,dn,15,W,'left');tt(50,41.5,'次駅',8,W,'left');tt(72,41.5,nx[0],11,W,'left');});};
// 2100形: 扉の上の液晶(配色と並びは写真R。signs.py と同じ)と、運転台の画面の行先
const drawT=s=>{const[dn]=dest(s.dir,s),q=ST[s.i],ty=tyn(s),[SL,si]=lst(s),N=SL.length-1;reg('t',0,(w,h)=>{const I='#343642';bx(0,0,w,h,'#dee1f6');bx(0,0,w,66,'#cdd1e8');bx(0,66,w,18,'#bec3de');bx(0,84,w,2.5,'#1c5c9c');tt(196,13,HD[s.st],14,I);tt(332,13,q[1],13,I);tt(332,42,q[0],36,I);ci(198,42,20,'#fafbff','#6096dc',3);tt(198,32,'KK',9,I);tt(198,47,String(q[3]),20,I);tt(240,75,EN[s.st]+'  '+q[2],13,I,'center',400);
    // 上りは左へ、下りは右へ進む向きに並べる。p: 並びの場所 0〜8 → 駅
    const up=s.dir>0,b=up?Math.min(si+7,N):Math.max(si-7,0),st=p=>up?b-p:b+8-p,pn=up?b-si:b+8-si,X=p=>40+p*51;bx(14,164,466,20,'#8c90a4');const ax=up?X(pn)+27:X(pn)-27;bx(up?14:ax,164,up?ax-14:480-ax,20,'#1e7ac4');
    for(let p=0;p<9;p++){const k=st(p);if(k<0||k>N)continue;const x=X(p),n=SL[k][0],now=k===si,ah=up?p<=pn:p>=pn,h=n.length>4?13:15.5;[...n].forEach((c,j)=>tt(x,156-(n.length-1-j)*h,c,h,now?'#181a22':'#606476'));ci(x,174,9,ah?'#f4f6ff':'#b0b4c6');tt(x,174,String(SL[k][3]),10,ah?'#1e508c':'#6e7282');}
    g.fillStyle='#d61630';g.beginPath();for(const[x,y]of[[-2,162],[-14,174],[-2,186],[6,186],[-6,174],[6,162]])g.lineTo(ax+(up?x+5:-x-5),y);g.closePath();g.fill();});
  reg('t',1,(w,h)=>{bx(0,0,w,h,'#0a321e');tt(160,14,ty.n+'  1A  '+dn,17,'#beffc8');});
  reg('t',2,(w,h)=>{bx(0,0,w,h,'#070a14');bx(0,27,204,2,'#3bdc56');tt(10,14,q[0],q[0].length>4?13:16,'#e6f0f0','left');tt(204,14,dn,17,'#e6f0f0','right');});};
const S0={k:{dir:1,st:2,i:0},t:{dir:1,st:0,i:1}},cur={},key={},draw={k:drawK,t:drawT};
// 前面と側面の表示。もとの絵と同じ大きさの、下りの絵に差し替える
const IM={},ld=n=>{const i=new Image();i.onload=()=>{IM[n]=i;for(const v in cur)face(v);};i.src='tex/'+n;};for(const n of['led_d.png','led1k_d.png','film_d.webp',...(K.types?['led_ty.png','film_ty.webp']:[])])ld(n);
// 種別の重ね方。[差し替える絵, 元の x, y, 幅, 高さ, 先の x, y]。y の * は種別の段(特急 0・急行 1・普通 2)。2つ目の並びは「逗子・葉山」
const OV={'led_d.png':['led_ty.png',[[0,40,0,0,48,32,130,0]],[[0,120,112,32,0,0]]],'led1k_d.png':['led_ty.png',[[0,40,48,0,52,40,50,0],[0,40,100,0,50,26,0,44]],[[112,120,115,40,102,0],[0,160,100,26,50,44]]],'film_d.webp':['film_ty.webp',[[384,0,0,0,384,260,0,0]],[[0,260,1136,260,384,0]]]};
const mix=(t,n,d,ty)=>{const b=d<0?IM[n]:t.im0;if(!ty)return b;const[o,A,B]=OV[n],m=IM[o],i=ty-1,c=t.cv||(t.cv=document.createElement('canvas')),g=(c.width=b.width,c.height=b.height,c.getContext('2d'));g.imageSmoothingEnabled=false;g.drawImage(b,0,0);for(const[dx,dy,x,y,w,h,X,Y]of A)g.drawImage(m,x+dx*i,y+dy*i,w,h,X,Y,w,h);if(d<0&&TY().T[ty].dn)for(const[x,y,w,h,X,Y]of B){g.fillStyle='#000';g.fillRect(X,Y,w,h);g.drawImage(m,x,y,w,h,X,Y,w,h);}return c;};
const fk={},face=v=>{const d=cur[v].dir,ty=TY()&&cur[v].ty||0,k=d+'/'+ty,L=K.faceT&&K.faceT[v];if(!L||(fk[v]||'1/0')===k)return;if(L.some(([t,n])=>!t||!t.image||!t.image.width||!IM[n]||ty&&!IM[OV[n][0]]))return;for(const[t,n]of L){if(!t.im0)t.im0=t.image;t.image=mix(t,n,d,ty);t.needsUpdate=true;}fk[v]=k;};
const set=(v,s)=>{const q=`${s.dir}/${s.st}/${s.i}/${s.ty===undefined?'':s.ty}`;if(key[v]!==q){key[v]=q;cur[v]={...s};draw[v](s);tx.needsUpdate=true;}face(v);};
for(const v of['k','t'])set(v,S0[v]);
K.info={set,reset:v=>set(v,S0[v]),ST,cur,index:n=>Math.max(0,ST.findIndex(q=>q[0]===n)),cv};
// 車内の材質に、この絵を重ねる。v: 't' 2100形の画面、'k' 新1000形の表示
K.infoFx=(s,v)=>{const A=v==='t'?2048:1024;Object.assign(s.uniforms,U);s.fragmentShader='uniform sampler2D tInfo;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
vec3 inC;float inK=0.;{vec2 u=vUv*${A}.,a=vec2(0.),o=vec2(0.);${RG[v].map(([x,y,w,h,X,Y])=>`if(u.x>${x}.&&u.x<${x+w}.&&u.y>${y}.&&u.y<${y+h}.){a=vec2(${x}.,${y}.);o=vec2(${X}.,${Y}.);inK=1.;}`).join('')}vec2 inD=vec2(${W}.,${H}.);inC=
#if __VERSION__>=300
textureGrad(tInfo,(o+u-a)/inD,dFdx(u)/inD,dFdy(u)/inD).rgb;
#else
texture2D(tInfo,(o+u-a)/inD).rgb;
#endif
if(inK>0.)diffuseColor.rgb=diffuse*inC;}`)
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n#ifdef USE_EMISSIVEMAP\nif(inK>0.)totalEmissiveRadiance=emissive*inC;\n#endif');};
})();
