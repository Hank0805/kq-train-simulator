// 種別(快特・特急・急行・普通)を選んで運転・乗車する(2026-12-29)。このファイルを消せば、前と同じように全部の駅に停まる
// 停車駅は京急公式の「路線図」(2023年11月25日現在)で確かめた。急行は、2021年ごろは「エアポート急行」という名前だった
// ゲーム用・推定: 最高速度の目安(快特の品川〜横浜 120 km/h は資料あり、ほかは推定)、急行・普通を泉岳寺〜三崎口の線路だけで走らせること、普通でもホームが8両より短い駅は通過すること
(()=>{const K=KQR,F='泉岳寺 品川 京急蒲田 京急川崎 横浜 上大岡 金沢文庫 金沢八景 横須賀中央 堀ノ内 新大津 北久里浜 京急久里浜 YRP野比 京急長沢 津久井浜 三浦海岸 三崎口'.split(' ');
const T=[{n:'快特',en:'Limited Express',s:F,c:'#0b7a4b'},{n:'特急',en:'Limited Express',s:[...F,'青物横丁','平和島','神奈川新町','追浜','汐入'],c:'#c8202c'},
  {n:'急行',en:'Express',s:'泉岳寺 品川 青物横丁 立会川 平和島 京急蒲田 京急川崎 京急鶴見 神奈川新町 京急東神奈川 横浜 日ノ出町 井土ヶ谷 弘明寺 上大岡 杉田 能見台 金沢文庫 金沢八景'.split(' '),c:'#1a78b4',ter:'金沢八景',dn:['逗子・葉山','Zushi-Hayama']},{n:'普通',en:'Local',s:null,c:'#4a5058'}];
const U={T,sel:3,ty:3};try{const v=localStorage.getItem('kq_ty');if(v!==null&&T[+v])U.sel=+v;}catch(e){}
U.ok=(n,i=U.ty)=>!T[i].s||T[i].s.includes(n);
// 下りの終点(急行だけ。ここから先、実際の電車は逗子線へ入る)
U.ter=(i=U.ty)=>T[i].ter||'';U.can=(n,dir,i=U.sel)=>U.ok(n,i)&&!(dir<0&&n===T[i].ter);
// 出発する駅で、選んだ種別が使えるかを見て決める。使えなければ普通にする。返す値: 知らせる文
U.use=(n,dir)=>{U.ty=U.can(n,dir)?U.sel:3;return U.ty===U.sel?'':T[U.sel].ter&&!U.ok(n,U.sel)&&F.indexOf(n)>F.indexOf(T[U.sel].ter)||n===T[U.sel].ter?`${T[U.sel].n}が走るのは${T[U.sel].ter}〜泉岳寺なので、普通で出発します`:`${n}には${T[U.sel].n}が停まらないので、普通で出発します`;};
// 速さの上限の目安(m/s)。S: 三崎口からの道のり(m)
U.top=S=>(U.ty===3?95:U.ty===0&&S>43650?120:110)/3.6;
U.dest=dir=>dir<0&&T[U.ty].dn||null;
U.pick=(X,L,re,N=8)=>{const{el}=X,n=L.filter(q=>U.ok(q.name,U.sel)).length+(U.ok('三崎口',U.sel)?1:0);const g=X.pick(T.map(t=>t.n),U.sel,k=>{U.sel=k;try{localStorage.setItem('kq_ty',k);}catch(e){}re();});g.classList.add('p4');return[el('h2','種別'),g,el('p',U.sel===3?N+'両が停まれる駅の全部に停まります。':U.sel===2?`${n}駅に停まります。走るのは金沢八景〜品川です(実際は、金沢八景から逗子線へ、京急蒲田から羽田空港へ行く電車が多くあります)。2021年ごろの名前は「エアポート急行」です。`:`${n}駅に停まり、ほかの駅は通過します。最高速度の目安は${U.sel?' 110 km/h':'、横浜〜品川が 120 km/h、ほかは 110 km/h'}です。`)];};
// 運転中、駅の名前の前に出す印
const b=document.createElement('i');b.id='tyb';b.hidden=true;document.head.append(Object.assign(document.createElement('style'),{textContent:'#tyb{font-style:normal;font-weight:700;font-size:12px;line-height:1;color:#fff;border-radius:3px;padding:3px 5px;margin-right:6px;float:left;margin-top:3px}#tyb[hidden]{display:none}.drv #pn.ln{font-size:15px;line-height:21.25px}.pk.p4{grid-template-columns:repeat(4,minmax(0,1fr))}.pk.p4 button{text-align:center;padding-left:2px;padding-right:2px}'}));document.getElementById('place').prepend(b);
U.badge=on=>{if(b.hidden===!!on)b.hidden=!on;if(on&&b.textContent!==T[U.ty].n){b.textContent=T[U.ty].n;b.style.background=T[U.ty].c;}};
K.types=U;})();
