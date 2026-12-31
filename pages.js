/* BimGen v71 pages.js — 従来タブの中身を新しい画面（flow）のサブページとして作り直す
 * 各ステップの上部タブ（例：なぞる｜建物｜敷地・地形｜道路｜近隣）から開く。
 * 値の変更は従来と同じ関数（S / SB / SN / SH / setSlope / addB …）を呼ぶので、保存形式・3D表示は従来どおり。
 * window.flowPage(stepKey, subKey) → {t, l, html} を返す（無ければ null）。
 */
(function(){
"use strict";
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nv=(v,d)=>{v=parseFloat(v);return isFinite(v)?v:d;};
const dig=st=>st>=1?0:st>=.1?1:st>=.01?2:4;
window.pgFmt=(v,st)=>(+v).toFixed(dig(+st));
const RF="renderFlow(true)";
// ── 部品 ──
const sl=(label,val,min,max,step,unit,set)=>{val=nv(val,min);return `<label class="fp-sl pg-sl"><span>${label}<output class="mono">${pgFmt(val,step)}${unit||""}</output></span><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" oninput="(${set})(parseFloat(this.value));this.parentElement.querySelector('output').textContent=pgFmt(this.value,${step})+'${unit||""}'"></label>`;};
const ck=(label,val,set,sub)=>`<label class="pg-ck"><input type="checkbox" ${val?"checked":""} onchange="(${set})(this.checked)"><i aria-hidden="true"></i><span>${label}${sub?`<small>${sub}</small>`:""}</span></label>`;
const num=(label,val,set,ph,unit,attr)=>`<label class="pg-num"><span>${label}${unit?`<em>${unit}</em>`:""}</span><input class="mono" inputmode="decimal" value="${E(val==null?"":val)}" placeholder="${E(ph||"")}" oninput="(${set})(this.value)" ${attr||""}></label>`;
const txt=(label,val,set,ph,rows)=>rows?`<label class="pg-num"><span>${label}</span><textarea rows="${rows}" placeholder="${E(ph||"")}" oninput="(${set})(this.value)">${E(val||"")}</textarea></label>`:`<label class="pg-num"><span>${label}</span><input value="${E(val||"")}" placeholder="${E(ph||"")}" oninput="(${set})(this.value)"></label>`;
const sel=(label,opts,cur,set)=>`<label class="pg-num"><span>${label}</span><select onchange="(${set})(this.value)">${opts.map(([v,l])=>`<option value="${E(v)}" ${String(cur)===String(v)?"selected":""}>${E(l)}</option>`).join("")}</select></label>`;
const seg=(label,opts,cur,set)=>`<div class="fp-field"><span>${label}</span><div class="pg-seg" style="--n:${opts.length}">${opts.map(([v,l])=>`<button class="${String(cur)===String(v)?"on":""}" onclick="(${set})('${v}')">${l}</button>`).join("")}</div></div>`;
const g2=(...a)=>`<div class="pg-2">${a.join("")}</div>`;
const g3=(...a)=>`<div class="pg-3">${a.join("")}</div>`;
const note=(t,kind)=>`<p class="pg-note${kind?" "+kind:""}">${t}</p>`;
const btn=(label,on,kind)=>`<button class="pg-btn${kind?" "+kind:""}" onclick="${on}">${label}</button>`;
const file=(label,accept,on,cap)=>`<label class="pg-file"><input type="file" accept="${accept}" ${cap?'capture="environment"':""} onchange="${on}"><b>${label}</b></label>`;
function sec(key,title,inner,open,badge){
 const st=(window.FLOW&&FLOW._pg)||{};const o=(key in st)?st[key]:open;
 return `<details class="pg-sec" ${o?"open":""} ontoggle="(FLOW._pg=FLOW._pg||{})['${key}']=this.open"><summary><span>${title}</span>${badge!=null?`<b>${badge}</b>`:""}</summary><div class="pg-body">${inner}</div></details>`;
}
const card=(title,inner,o)=>`<div class="pg-card${o&&o.on?" on":""}" ${o&&o.click?`onclick="${o.click}"`:""}><div class="pg-ct"><b>${title}</b>${o&&o.del?`<button class="pg-del" onclick="event.stopPropagation();${o.del}" aria-label="削除">削除</button>`:""}</div>${inner}</div>`;
const stop=`onclick="event.stopPropagation()"`;
// 再描画つき setter
window.pgS=(path,v,refresh)=>{S(path,v);if(refresh)renderFlow(true);};
window.pgNum=(path,v,refresh)=>{const n=parseFloat(v);S(path,isFinite(n)?n:"",true);if(refresh)renderFlow(true);};
window.pgCase=(k,v)=>{U.p[k]=v;if(typeof renderTitle==="function")renderTitle();rebuildThrottled();pgAutoRefresh();};
window.pgAutoRefresh=()=>{const el=document.getElementById("pg-auto");if(el)el.innerHTML=autoChips();};

/* ───────── 1 案件：面積・法規 ───────── */
function autoChips(){
 const siteA=posv(U.p.siteArea,0)||siteArea(),tA=posv(U.p.tArea,0),bA=posv(U.p.bldgArea,0),prA=posv(U.p.privArea,0),un=Math.round(posv(U.p.units,0));
 const far=siteA>0&&farBase()>0?farBase()/siteA*100:null,bcr=siteA>0&&bA>0?bA/siteA*100:null,eff=tA>0&&prA>0?prA/tA*100:null,per=un>0&&prA>0?prA/un:null;
 const bl=posv(U.p.bcrLimit,0),fl=posv(U.p.farLimit,0);
 const chip=(l,v,u,bad)=>`<div class="pg-chip${bad?" ng":""}"><small>${l}</small><b class="mono">${v==null?"—":v.toFixed(u==="%"&&v<100?1:0)}<em>${v==null?"":u}</em></b></div>`;
 return chip("容積率",far,"%",fl>0&&far>fl)+chip("建蔽率",bcr,"%",bl>0&&bcr>bl)+chip("専有率",eff,"%")+chip("戸あたり",per,"㎡");
}
function pageCaseArea(){
 const siteAuto=siteArea();
 return {t:"面積・法規",l:"実測値・設計値があれば入れてください。空欄の敷地面積は、なぞった敷地の形から自動計算します。",html:
  `<div class="pg-chips" id="pg-auto">${autoChips()}</div>`+
  sec("ca-area","面積",
   g2(num("敷地面積",U.p.siteArea,"v=>pgCase('siteArea',v)",siteAuto>0?`自動 ${siteAuto.toFixed(1)}`:"","㎡"),num("建築面積",U.p.bldgArea,"v=>pgCase('bldgArea',v)","空欄＝1階相当","㎡"))+
   g2(num("延床面積",U.p.tArea,"v=>pgCase('tArea',v)","","㎡"),num("容積対象面積",U.p.farArea,"v=>pgCase('farArea',v)","空欄＝延床で計算","㎡"))+
   g2(num("施工床面積",U.p.consArea,"v=>pgCase('consArea',v)","容積対象外を含む","㎡"),num("専有面積",U.p.privArea,"v=>pgCase('privArea',v)","","㎡"))+
   g2(num("戸数・室数",U.p.units,"v=>pgCase('units',v)","","戸"))
  ,true)+
  sec("ca-law","高さ・建蔽率・容積率の限度",
   g2(num("建物高さ",U.p.height,"v=>{U.p.height=v;rebuildThrottled();}","","m"),num("階数",U.p.floors,"v=>{U.p.floors=v;rebuildThrottled();}","","階"))+
   g2(num("建蔽率 限度",U.p.bcrLimit||"","v=>pgCase('bcrLimit',parseFloat(v)||0)","例 60→80（緩和）","%"),num("容積率 限度",U.p.farLimit||"","v=>pgCase('farLimit',parseFloat(v)||0)","例 600","%"))+
   txt("緩和の内容",U.p.bcrNote,"v=>{U.p.bcrNote=v;}","例：耐火建築物＋角地 +20%")+
   note("限度を入れると、検討の判定が「限度との比較」になります（空欄のときは一般的な目安で判定）。")
  ,true)+
  sec("ca-ai","AIプロンプト",ck("AIプロンプトに住所を含める",!!U.p.aiIncludeAddr,"v=>{U.p.aiIncludeAddr=v;}","外部のAIに住所が送られる可能性があります。機密案件はオフのままにしてください。"),false)};
}

/* ───────── 2 地図：周辺・公開情報 ───────── */
function pageMapInfo(){
 const addr=U.p.addr||"",city=typeof cityFromAddr==="function"?cityFromAddr(addr):"",q=s=>"https://www.google.com/search?q="+encodeURIComponent(s);
 const link=(href,l,s2)=>`<a class="pg-link" href="${href}" target="_blank" rel="noopener"><b>${l}</b><small>${s2||""}</small></a>`;
 const kinds=typeof GSI_TILES==="object"?Object.keys(GSI_TILES).map(k=>[k,GSI_TILES[k].label]):[];
 return {t:"周辺・公開情報",l:"標高、地図の種類と濃さ、周辺の航空写真、公開されている都市計画・ハザード情報をまとめています。",html:
  sec("mi-geo","計画地・標高",
   `<div class="pg-kv"><small>住所</small><b>${E(addr||"未入力")}</b></div>`+
   (U.geo&&U.geo.status?`<div class="pg-status">${E((U.geo.name?"📍 "+U.geo.name+"\n":"")+U.geo.status)}</div>`:"")+
   (addr?g2(btn("標高を取り直す","fetchGeo().then(()=>renderFlow(true))"),btn("地図を取り直す","flowFindMap()","pri")):btn("← 案件で住所を入れる","flowGo(0)"))
  ,true)+
  sec("mi-layer","地図の表示",
   (kinds.length?seg("地図の種類",kinds,U.under.gsiKind||"std","k=>{U.under.gsiKind=k;"+RF+";}"):"")+
   seg("詳しさ",[["15","広い"],["16","やや広い"],["17","標準"],["18","詳しい"]],String(U.under.gsiZoom||17),"z=>{U.under.gsiZoom=+z;"+RF+";}")+
   btn("この設定で地図を取り直す","loadGsiMap().then(()=>renderFlow(true))")+
   (U.photo&&U.photo.tex?ck("地図を表示",U.photo.show!==false,"v=>pgS('photo.show',v)")+sl("地図の濃さ",nv(U.photo.opacity,1),.1,1,.05,"","v=>S('photo.opacity',v)")+
     ck("地図を固定する",!!U.photo.lock,"v=>{if(!!U.photo.lock!==v)toggleLayerLock('photo');"+RF+";}","固定すると3Dでドラッグしても地図は動きません"):note("地図はまだ取得していません。","warn"))
  ,true)+
  sec("mi-photo","周辺の航空写真（スクリーンショット）",
   note("Googleマップなどの航空写真を、スケールバーが写るようにスクショして読み込みます。読み込むと<b>国土地理院の地図と入れ替わります</b>。社内検討用（出典を明記）。")+
   file("写真を選ぶ","image/*","loadPhotoFile(this.files[0]);setTimeout(()=>renderFlow(true),600)")+
   (U.photo&&U.photo.tex?sl("写真の幅 ＝ 実寸",nv(U.photo.width,200),30,1200,5," m","v=>S('photo.width',v)")+sl("回転",nv(U.photo.rot,0),-180,180,1,"°","v=>S('photo.rot',v)"):"")
  ,false)+
  (addr?sec("mi-links",`${E(city||"計画地")}の公開情報（別タブ）`,
   `<div class="pg-links">${link(q(city+" 都市計画情報 用途地域"),"都市計画・用途地域","自治体の都市計画図")}${link(q(city+" ハザードマップ"),"ハザードマップ","自治体")}${link("https://disaportal.gsi.go.jp/","重ねるハザードマップ","国土交通省")}${link(q(city+" 地盤 ボーリング 柱状図"),"周辺の地盤・ボーリング","柱状図")}${link("https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(addr),"Googleマップで開く","周辺・ストリートビュー")}${link("https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(addr),"搬入ルートを調べる","Googleマップ経路")}</div>`
  ,false):"")+
  note('地図の出典：国土地理院（<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>）。地図を含む資料には出典を明記してください。')};
}

/* ───────── 3 図面：DXF・自動読取 ───────── */
function pageDrawCad(){
 const d=U.dxf||{};
 return {t:"CAD図面・自動読取",l:"DXFの線画を重ねたり、PDFの設計概要から面積などを読み取って案件情報に入れます。",html:
  sec("dc-dxf","CAD図面（DXF）",
   note("LINE・POLYLINE・CIRCLE・ARCを線画として重ねます。配置図・平面図のなぞり下地に使えます。")+
   file("DXFファイルを選ぶ",".dxf","loadDXF(this.files[0]);setTimeout(()=>renderFlow(true),800)")+
   (d.ents?sl("縮尺（DXFの単位→m）",nv(d.scale,.001),.0005,.01,.0005,"","v=>S('dxf.scale',v)")+note("mmで作図した図面は 0.001 が目安です。")+
    `<div class="pg-list">${Object.keys(d.layers||{}).map(k=>ck(E(k),d.layers[k].show!==false,`v=>toggleDxfLayer(decodeURIComponent('${encodeURIComponent(k)}'),v)`)).join("")}</div>`+
    btn("DXFを消す","clearDXF();"+RF,"danger"):"")
  ,true)+
  sec("dc-pdf","PDFの設計概要を読み取る（β）",
   U.under&&U.under.raw?btn("設計概要を自動で読み取って案件情報へ入れる","parsePdfSummary();setTimeout(()=>renderFlow(true),1200)","pri")+note("読み取れた値は「案件」に入ります。必ず図面と見比べて確認してください。"):note("PDFを読み込むと使えます。","warn")
  ,true)+
  (U.under&&U.under.tex?sec("dc-show","図面の表示",ck("図面を表示",U.under.show!==false,"v=>pgS('under.show',v)"),false):"")};
}

/* ───────── 4 重ねる：手で調整 ───────── */
function pageAlignAdj(){
 if(!(U.under&&U.under.tex))return {t:"手で調整",l:"",html:note("図面がまだありません。先に「図面」で読み込んでください。","warn")+btn("← 図面へ","flowGo(2)")};
 return {t:"図面を手で調整",l:"2点合わせのあとの微調整に使います。図面は3Dでドラッグしても動かせます。",html:
  sec("aa-size","大きさ・向き・濃さ",
   sl("図面の幅 ＝ 実寸",nv(U.under.width,60),5,200,.5," m","v=>S('under.width',v)")+
   sl("回転",nv(U.under.rot,0),0,360,.5,"°","v=>S('under.rot',v)")+
   sl("濃さ",nv(U.under.opacity,.7),.1,1,.05,"","v=>S('under.opacity',v)")
  ,true)+
  sec("aa-lock","動かし方",
   ck("図面を動かすと、敷地・建物・仮設も一緒に動く",U.under.linkSite!==false,"v=>pgS('under.linkSite',v)","なぞった後に図面の位置を直すときはオンのまま")+
   ck("図面を固定する",!!U.under.lock,"v=>{if(!!U.under.lock!==v)toggleLayerLock('under');"+RF+";}","固定すると3Dでドラッグしても動きません")+
   ck("図面を表示",U.under.show!==false,"v=>pgS('under.show',v)")
  ,true)+
  note("縮尺を数字で合わせ直すときは「図面」ステップの「寸法を合わせる」を使ってください。")};
}

/* ───────── 5 なぞる：建物 ───────── */
function pageBldg(){
 const bs=U.blocks||[];
 const cards=bs.map((b,bi)=>{
  const poly=b.shape==="poly"&&Array.isArray(b.poly);let area=0;
  if(poly){for(let i=0;i<b.poly.length;i++){const p=b.poly[i],q=b.poly[(i+1)%b.poly.length];area+=p.x*q.z-q.x*p.z;}area=Math.abs(area)/2;}else area=posv(b.w,10)*posv(b.d,10);
  const on=U.sel==="blk:"+bi;
  return card(`<input class="pg-title" value="${E(b.label||"ブロック")}" ${stop} oninput="SB(${b.id},'label',this.value)"><small>${poly?`多角形 ${b.poly.length}点`:"矩形"}・1層 ${area.toFixed(1)}㎡</small>`,
   `<div ${stop}>`+g2(num("開始階",b.f1,`v=>SB(${b.id},'f1',v)`,"","階"),num("終了階",b.f2,`v=>SB(${b.id},'f2',v)`,"","階"))+
   (poly?"":g2(num("間口",b.w,`v=>SB(${b.id},'w',v)`,"","m"),num("奥行",b.d,`v=>SB(${b.id},'d',v)`,"","m")))+
   (on?faceHtml(b,bi)+sl("位置 左右",nv(b.dx,0),-30,30,.5," m",`v=>SB(${b.id},'dx',v)`)+sl("位置 前後",nv(b.dz,0),-30,30,.5," m",`v=>SB(${b.id},'dz',v)`)+sl("回転",nv(b.ry,0),0,359,1,"°",`v=>SB(${b.id},'ry',v)`):`<button class="pg-more" onclick="pgSelBlk(${bi})">外壁の面・位置・回転 ▾</button>`)+`</div>`,
   {on,click:`pgSelBlk(${bi})`,del:`delB(${b.id});${RF}`});}).join("");
 return {t:"建物（ブロック）",l:"階ごとに形が変わる建物は、ブロックを分けて「開始階〜終了階」を入れます。3Dで建物をドラッグして移動もできます。",html:
  (bs.length?`<div class="pg-list">${cards}</div>`:note("建物がまだありません。","warn"))+
  g2(btn("＋ 四角いブロックを追加","addB();"+RF),btn("形をなぞって追加","flowSub('main');flowTrace('block')"))+
  note("3Dで建物をダブルクリックしても、その面の設定が開きます。")};
}
// 外壁の面ごとの種類。最初は用途から自動、1面でも変えると block.faces に保存する
const DIR=f=>["東","南東","南","南西","西","北西","北","北東"][Math.round(Math.atan2(f.nz,f.nx)/(Math.PI/4)+8)%8];
function faceHtml(b,bi){
 const F=blockFaces(b),cur=Array.isArray(b.faces)?b.faces:defaultFaces(b,F);
 return `<div class="pg-faces"><div class="pg-sub">外壁の面</div>${F.map((f,i)=>`<label class="${FLOW.face===i?"on":""}"><span>${DIR(f)}面${f.nz>.6?"（手前）":""}<small>${f.L.toFixed(1)}m</small></span><select onchange="pgFace(${bi},${i},this.value)">${FACE_KINDS.map(([k,l])=>`<option value="${k}" ${(Array.isArray(b.faces)?cur[f.i]:cur[i])===k?"selected":""}>${l}</option>`).join("")}</select></label>`).join("")}${b.faces?btn("用途に合わせた初期設定に戻す",`pgFace(${bi},-1)`):""}</div>`;
}
window.pgFace=(bi,i,v)=>{const b=U.blocks[bi],F=blockFaces(b);snapshot();if(i<0)delete b.faces;else{const n=b.shape==="poly"?b.poly.length:4,a=Array.from({length:n},(_,k)=>"window"),df=defaultFaces(b,F);F.forEach((f,k)=>{a[f.i]=Array.isArray(b.faces)?b.faces[f.i]||"window":df[k];});a[F[i].i]=v;b.faces=a;}rebuild();renderFlow(true);};
window.pgSelBlk=(bi)=>{U.sel="blk:"+bi;rebuild();renderFlow(true);};

/* ───────── 5 なぞる：敷地・地形 ───────── */
function pageSite(){
 const s=U.site,poly=Array.isArray(s.poly)&&s.poly.length>=3;
 let si=null;try{si=slopeInfo();}catch(e){}
 const slopeBox=si&&si.diff>=.05?(()=>{const w=si.gradeZ>10||si.gradeX>10,c=si.gradeZ>5||si.gradeX>5;
   return `<div class="pg-judge ${w?"ng":c?"warn":"ok"}"><b>高低差 ${si.diff.toFixed(2)} m</b><span>前後（道路→奥） ${si.gradeZ.toFixed(1)}% ${E(si.dirZ||"")}</span><span>左右 ${si.gradeX.toFixed(1)}% ${E(si.dirX||"")}</span>${w?"<em>勾配10%超：造成計画・重機の据付面の確保を要検討（目安）</em>":c?"<em>土工事・擁壁の検討が必要な勾配です（目安）</em>":""}</div>`;})():note(`ほぼ平坦（高低差 ${si?si.diff.toFixed(2):"0"} m）`);
 const dirs=[["flat","平坦"],["north","奥(北)が高い"],["south","道路側(南)が高い"],["east","右(東)が高い"],["west","左(西)が高い"],["ne","北東が高い"],["nw","北西が高い"]];
 return {t:"敷地・地形",l:"敷地の大きさと位置、地盤の高さ（GL）と傾斜を設定します。",html:
  (s.active===false?note("敷地がありません。建物・図面・仮設はそのまま残っています。","warn")+btn("＋ 四角い敷地を作る","restoreSite();"+RF,"pri"):
  sec("si-dim","敷地の形と大きさ",
   (poly?`<div class="pg-kv"><small>形</small><b>多角形（${s.poly.length}点）・${siteArea().toFixed(1)}㎡</b></div>`+g2(btn("なぞり直す","flowSub('main');flowTrace('site')"),btn("四角に戻す","snapshot();U.site.poly=null;rebuild();"+RF)):
    g2(num("間口",s.w,"v=>pgNum('site.w',v)","","m"),num("奥行",s.d,"v=>pgNum('site.d',v)","","m"))+btn("図面をなぞって形を入れる","flowSub('main');flowTrace('site')"))+
   btn("敷地を削除","clearSite();"+RF,"danger")
  ,true)+
  sec("si-pos","位置",sl("左右",nv(s.dx,0),-80,80,.5," m","v=>S('site.dx',v)")+sl("前後",nv(s.dz,0),-80,80,.5," m","v=>S('site.dz',v)")+note("図面と一緒に動かすときは「重ねる」の手で調整から。"),false)+
  sec("si-gl","地盤（GL）と傾斜",
   sl("建物のGL（設計地盤）",nv(s.gl,0),-3,4,.1," m","v=>S('site.gl',v)")+
   g2(sel("高い方向",dirs,s.slopeDir||"flat",`v=>{setSlope(v,${nv(s.slopeDiff,0)||1});${RF};}`),num("高低差",nv(s.slopeDiff,0),`v=>{setSlope('${s.slopeDir||"north"}',v);pgSlopeRefresh();}`,"","m"))+
   `<div id="pg-slope">${slopeBox}</div>`+
   (!poly&&Array.isArray(s.h)?`<div class="pg-sub">四隅の地盤高で微調整</div>`+g2(sl("前面・左",nv(s.h[0],0),-4,4,.1," m","v=>SH(0,v)"),sl("前面・右",nv(s.h[1],0),-4,4,.1," m","v=>SH(1,v)"))+g2(sl("奥・左",nv(s.h[2],0),-4,4,.1," m","v=>SH(2,v)"),sl("奥・右",nv(s.h[3],0),-4,4,.1," m","v=>SH(3,v)")):"")+
   note("傾斜地でも建物は水平に建ち、GLが基準の高さになります。仮囲い・重機・車両は地形に沿って置かれます。")
  ,true))};
}
window.pgSlopeRefresh=()=>{setTimeout(()=>renderFlow(true),400);};

/* ───────── 5 なぞる：道路 ───────── */
function pageRoad(){
 const r=U.road||{},rs=U.roads||[];
 const traced=rs.map((x,i)=>{let len=0;for(let k=0;k<(x.pts||[]).length-1;k++)len+=Math.hypot(x.pts[k+1].x-x.pts[k].x,x.pts[k+1].z-x.pts[k].z);
  const on=U.sel==="rd:"+i||String(U.sel||"").startsWith("rpt:"+i+":");
  return card(`道路 ${i+1}<small>${len.toFixed(0)} m・${(x.pts||[]).length}点</small>`,`<div ${stop}>${sl("幅員",nv(x.w,6),3,20,.5," m",`v=>{U.roads[${i}].w=v;rebuildThrottled();}`)}${g2(sl("歩道 左",nv(x.walkL,0),0,6,.5," m",`v=>{U.roads[${i}].walkL=v;rebuildThrottled();}`),sl("歩道 右",nv(x.walkR,0),0,6,.5," m",`v=>{U.roads[${i}].walkR=v;rebuildThrottled();}`))}</div>`,
   {on,click:`U.sel='rd:${i}';rebuild();${RF}`,del:`snapshot();U.roads.splice(${i},1);U.sel=null;rebuild();${RF}`});}).join("");
 const grade=(()=>{const s2=nv(r.slope,0);if(Math.abs(s2)<.05)return "";const g=Math.abs(s2)/(posv(U.site.w,25)+10)*100;return note(`道路勾配 約${g.toFixed(1)}%（${s2>0?"右":"左"}が高い）${g>8?"：生コン車・重機の据付に注意（目安）":""}`,g>8?"warn":"");})();
 return {t:"道路",l:"なぞった道路と、敷地の前に自動で置く前面道路の設定です。道路使用の判定は「前面道路の幅員」で計算します。",html:
  sec("rd-traced","なぞった道路",(rs.length?`<div class="pg-list">${traced}</div>`:note("まだありません。"))+btn("＋ 道路の中心線をなぞる","flowSub('main');flowTrace('road')"),true,rs.length)+
  sec("rd-auto","自動の前面道路",
   ck("前面道路を表示",r.show!==false,"v=>pgS('road.show',v,true)","地図や図面に道路が写っているときはオフにすると重なりません")+
   (r.show!==false?ck("歩道も表示",!!r.walkShow,"v=>pgS('road.walkShow',v)"):"")+
   sl("前面道路の幅員",nv(r.w,8),4,20,.5," m","v=>{S('road.w',v);U.roadcond&&(U.roadcond.lane=v);}")+
   sl("道路の傾斜（左→右の高低差）",nv(r.slope,0),-3,3,.1," m","v=>S('road.slope',v)")+grade+
   seg("側道",[["none","なし"],["left","左側"],["right","右側"]],r.side||"none","v=>pgS('road.side',v,true)")
  ,true)+
  sec("rd-fine","位置の微調整",
   sl("前後",nv(r.dz,0),-30,30,.5," m","v=>S('road.dz',v)")+sl("左右",nv(r.dx,0),-30,30,.5," m","v=>S('road.dx',v)")+sl("回転",nv(r.ry,0),0,360,5,"°","v=>S('road.ry',v)")+
   sl("歩道 前後",nv(r.walkDz,0),-10,10,.5," m","v=>S('road.walkDz',v)")+sl("歩道の幅",nv(r.walkW,2),.5,6,.5," m","v=>S('road.walkW',v)")+
   (r.side&&r.side!=="none"?sl("側道 前後",nv(r.sideDz,0),-20,20,.5," m","v=>S('road.sideDz',v)")+sl("側道 左右",nv(r.sideDx,0),-20,20,.5," m","v=>S('road.sideDx',v)"):"")+
   note("3Dで車道・歩道・側道を直接ドラッグしても動かせます。")
  ,false)+
  sec("rd-walk","歩行帯（干渉判定）",
   sl("歩道の幅員",nv((U.roadcond||{}).walk,2),0,6,.5," m","v=>S('roadcond.walk',v)")+
   ck("歩行帯を緑の帯で表示",!!(U.roadcond||{}).showWalk,"v=>pgS('roadcond.showWalk',v)","非表示でも重機との干渉判定は働きます")
  ,false)+
  sec("rd-pole","電柱",sl("本数",nv((U.poles||{}).n,0),0,8,1," 本","v=>S('poles.n',v)")+sl("間隔",nv((U.poles||{}).pitch,25),8,40,1," m","v=>S('poles.pitch',v)")+ck("道路の向こう側に立てる",!!(U.poles||{}).far,"v=>pgS('poles.far',v)")+ck("電柱・架線を表示",!!U.tw.poles,"v=>pgS('tw.poles',v)"),false)};
}

/* ───────── 5 なぞる：近隣 ───────── */
function pageNb(){
 const ns=U.nbs||[];
 return {t:"近隣建物",l:"まわりの建物の大きさを入れておくと、日影・見え方・揚重範囲の説明に使えます。3Dでドラッグして移動、Ctrl＋ドラッグで回転。",html:
  (ns.length?`<div class="pg-list">${ns.map((n,i)=>card(`近隣 ${i+1}`,`<div ${stop}>`+g3(num("間口",n.w,`v=>SN(${i},'w',v)`,"","m"),num("奥行",n.d,`v=>SN(${i},'d',v)`,"","m"),num("高さ",n.h,`v=>SN(${i},'h',v)`,"","m"))+`</div>`,{on:U.sel==="nb:"+i,click:`U.sel='nb:${i}';rebuild();${RF}`,del:`delN(${i});${RF}`})).join("")}</div>`:note("まだありません。"))+
  btn("＋ 近隣建物を追加","addN();"+RF,"pri")};
}

/* ───────── 6 仮設：工程の設定 ───────── */
function fenceHtml(){
 const t=U.tw,poly=t.fenceShape==="poly",n=(t.fencePts||[]).length;
 let h=ck("仮囲いを表示",!!t.fence,"v=>{S('tw.fence',v);if(v&&!(U.tw.fencePts||[]).length&&U.tw.fenceShape==='poly')fenceFromSite(1);"+RF+";}","パネル幅500mm（カタログ値）で描きます");
 if(!t.fence)return h;
 h+=seg("形",[["rect","四角"],["poly","敷地に沿う・なぞる"]],poly?"poly":"rect","v=>{snapshot();U.tw.fenceShape=v;if(v==='poly'&&!(U.tw.fencePts||[]).length)fenceFromSite(1);rebuild();"+RF+";}")+
  sl("パネルの高さ",nv(t.fenceH,3),2,8,.5," m","v=>S('tw.fenceH',v)");
 if(poly){
  h+=`<div class="pg-kv"><small>頂点・外周</small><b>${n}点・${typeof fencePerimeter==="function"?fencePerimeter().toFixed(1):"-"} m</b></div>`+
   g2(btn("敷地の外周から作る","snapshot();fenceFromSite(1);rebuild();"+RF),btn("敷地より1m内側","snapshot();fenceFromSite(-1)||fenceFromSite(1);rebuild();"+RF))+
   g2(btn("＋ 頂点を追加","snapshot();fenceAddVertex();rebuild();"+RF),btn("－ 最後の頂点を削除","snapshot();fenceRemoveVertex();rebuild();"+RF))+
   (n?sel("ゲート（出入口）を置く辺",[["-1","開口なし"]].concat(Array.from({length:n},(_,i)=>[String(i),`辺 ${i+1}（${typeof fenceSegLen==="function"?fenceSegLen(i).toFixed(1):"-"}m）`])),t.fenceGate==="none"?"-1":String(Math.round(nv(t.fenceGateSeg,0))),"v=>{S('tw.fenceGateSeg',+v);}"):"")+
   note("橙の球（頂点）を3Dでドラッグして形を直せます。");
 }else{
  h+=seg("ゲート（出入口）",[["front","前面"],["left","左"],["right","右"],["none","なし"]],t.fenceGate||"front","v=>pgS('tw.fenceGate',v,true)")+
   g2(sl("間口（0＝敷地）",nv(t.fenceW,0),0,60,.5," m","v=>S('tw.fenceW',v)"),sl("奥行（0＝敷地）",nv(t.fenceD,0),0,60,.5," m","v=>S('tw.fenceD',v)"))+
   g2(sl("位置 左右",nv(t.fenceDx,0),-30,30,.5," m","v=>S('tw.fenceDx',v)"),sl("位置 前後",nv(t.fenceDz,0),-30,30,.5," m","v=>S('tw.fenceDz',v)"))+
   sl("回転",nv(t.fenceRy,0),0,359,1,"°","v=>S('tw.fenceRy',v)")+
   btn("位置と寸法を敷地に戻す","snapshot();U.tw.fenceW=0;U.tw.fenceD=0;U.tw.fenceDx=0;U.tw.fenceDz=0;U.tw.fenceRy=0;rebuild();"+RF);
 }
 return h;
}
function craneHtml(){
 const t=U.tw,keys=typeof CRANE_SPECS==="object"?Object.keys(CRANE_SPECS):[];
 return ck("メインのタワークレーン",!!t.crane,"v=>{setPrimaryCrane(v);"+RF+";}","3Dでドラッグして位置を決めます")+
  (t.crane&&keys.length?sel("機種（カタログ仕様）",keys.map(k=>[k,CRANE_SPECS[k].label||k]),t.craneModel,"v=>pgS('tw.craneModel',v,true)"):"")+
  note("道具箱の「タワークレーン」で置く自立ポール型は、ジブの起伏まで動かせます。");
}
function pagePhase(){
 const t=U.tw,m=t.mode,fl=Math.max(1,Math.round(posv(U.p.floors,14))),pc=U._pileCount||{n:0,old:0};
 let body="";
 if(m==="demo")body=sec("ph-demo","既存建物（解体予定）",g3(num("間口",U.demo.w,"v=>pgNum('demo.w',v)","","m"),num("奥行",U.demo.d,"v=>pgNum('demo.d',v)","","m"),num("高さ",U.demo.h,"v=>pgNum('demo.h',v)","","m"))+note("赤い×印の既存建物を表示します。新しい建物は隠れます。"),true)+sec("ph-fence","仮囲い",fenceHtml(),true);
 else if(m==="retain")body=sec("ph-retain","山留め・掘削",sl("掘削の深さ（根切り底 GL−）",nv(t.pitDepth,4),1,12,.5," m","v=>S('tw.pitDepth',v)")+sl("山留め壁の余裕（建物の外周から）",nv(t.retainMargin,1),.3,3,.1," m","v=>S('tw.retainMargin',v)")+note("掘削2.5m以上で腹起し・切梁を1段表示します。観点：近隣建物との離隔、地下埋設物、残土搬出の車両動線（OJT 3-3〜3-11）"),true)+sec("ph-fence","仮囲い",fenceHtml(),true);
 else if(m==="pile")body=sec("ph-pile","杭",g3(sl("ピッチ",nv(t.pilePitch,6),2,10,.5," m","v=>S('tw.pilePitch',v)"),sl("杭径",nv(t.pileDia,1),.3,2.5,.1," m","v=>S('tw.pileDia',v)"),sl("杭長",nv(t.pileLen,20),3,60,1," m","v=>S('tw.pileLen',v)"))+
   `<div class="pg-kv"><small>本数</small><b>新設 ${pc.n} 本${t.oldPiles?`／既存 ${pc.old} 本`:""}</b></div>`+(U._pileNote?note(E(U._pileNote),"warn"):"")+
   ck("既存杭を重ねて表示（赤）",!!t.oldPiles,"v=>pgS('tw.oldPiles',v,true)","干渉・撤去の要否を立体で確認")+
   (t.oldPiles?g2(sl("既存杭ピッチ",nv(t.oldPitch,5),2,10,.5," m","v=>S('tw.oldPitch',v)"),sl("角度のずれ",nv(t.oldRot,0),0,90,1,"°","v=>S('tw.oldRot',v)"))+g3(sl("範囲の拡がり",nv(t.oldExtend,0),0,10,.5," m","v=>S('tw.oldExtend',v)"),sl("ずれ 左右",nv(t.oldDx,0),-10,10,.5," m","v=>S('tw.oldDx',v)"),sl("ずれ 前後",nv(t.oldDz,0),-10,10,.5," m","v=>S('tw.oldDz',v)")):"")+
   note("杭位置は当たりを見るための概算表示です。正確な位置は杭伏図で（OJT 3-16・7-3）。"),true)+sec("ph-fence","仮囲い",fenceHtml(),false);
 else if(m==="steel")body=sec("ph-steel","鉄骨建て方",sl("建て方の進み（〜階）",nv(t.step,fl),1,fl,1," 階","v=>S('tw.step',v)")+sl("柱スパン（目安）",nv(t.steelPitch,7),3,12,.5," m","v=>S('tw.steelPitch',v)"),true)+sec("ph-crane","揚重・クレーン",craneHtml(),true)+sec("ph-fence","仮囲い",fenceHtml(),false);
 else if(m==="build")body=sec("ph-build","躯体",sl("躯体の進み（〜階）",nv(t.step,fl),1,fl,1," 階","v=>S('tw.step',v)"),true)+sec("ph-crane","揚重・クレーン",craneHtml(),true)+sec("ph-fence","仮囲い・足場",fenceHtml()+ck("外部足場＋養生シート",!!t.scaffold,"v=>pgS('tw.scaffold',v)"),true);
 else body=note("完成の工程では、仮囲い・足場・クレーン・重機などの仮設物は自動で隠れます。","ok");
 return {t:"工程の設定",l:"工程ごとの細かい設定です。重機や車両は「置く」タブの道具箱から置きます。",html:
  phaseHtml("工程")+body+
  sec("ph-aux","その他の表示",ck("電柱・架線（前面道路）",!!t.poles,"v=>pgS('tw.poles',v)")+ck("大きさの目安に人を置く",!!t.person,"v=>pgS('tw.person',v)"),false)};
}

/* ───────── 6 仮設：地下・注記 ───────── */
function pageUnder(){
 const ST=typeof SUBSURFACE_TYPES==="object"?SUBSURFACE_TYPES:{},hex=c=>"#"+Number(c).toString(16).padStart(6,"0");
 const subs=(U.subsurface||[]).map((s,i)=>{const st=ST[s.kind]||{label:s.kind,color:0x888888};
  return card(`<span class="pg-dot" style="background:${hex(st.color)}"></span>${E(st.label)}`,`<div ${stop}>`+g2(num("幅",posv(s.w,3),`v=>{U.subsurface[${i}].w=parseFloat(v)||1;rebuild();}`,"","m"),num("長さ",posv(s.d,14),`v=>{U.subsurface[${i}].d=parseFloat(v)||1;rebuild();}`,"","m"))+`</div>`,{on:U.sel==="sub:"+i,click:`U.sel='sub:${i}';rebuild();${RF}`,del:`delSub(${i});${RF}`});}).join("");
 const AC=typeof ANNOT_COLORS==="object"?ANNOT_COLORS:[];
 const ans=(U.annot||[]).map((a,i)=>card(`<span class="pg-dot" style="background:${hex(annotColor(a.color))}"></span>${a.type==="zone"?"範囲":"文字「"+E((a.text||"").slice(0,12))+"」"}`,
  `<div ${stop}>`+(AC.length?`<div class="pg-colors">${AC.map(c=>`<button class="${a.color===c.key?"on":""}" style="--c:${hex(annotColor(c.key))}" title="${E(c.label)}" onclick="U.annot[${i}].color='${c.key}';rebuild();${RF}"></button>`).join("")}</div>`:"")+
  (a.type==="zone"?g2(num("幅",posv(a.w,6),`v=>{U.annot[${i}].w=parseFloat(v)||1;rebuild();}`,"","m"),num("奥行",posv(a.d,6),`v=>{U.annot[${i}].d=parseFloat(v)||1;rebuild();}`,"","m")):
   btn("文字を編集",`editAnnotText(${i});setTimeout(()=>renderFlow(true),50)`)+num("文字の大きさ",posv(a.fsize,2.5),`v=>{U.annot[${i}].fsize=parseFloat(v)||2.5;rebuild();}`,"","m"))+`</div>`,
  {on:U.sel==="an:"+i,click:`U.sel='an:${i}';rebuild();${RF}`,del:`delAnnot(${i});${RF}`})).join("");
 return {t:"地下の支障物・注記",l:"現地調査で分かった埋設物の経路や、注意点の書き込みを3Dの地面に置きます。3Dでドラッグして移動、Ctrl＋ドラッグで回転。",html:
  sec("un-sub","地下の支障物（経路・範囲）",`<div class="pg-addrow">${Object.keys(ST).map(k=>`<button style="--c:${hex(ST[k].color)}" onclick="addSub('${k}');${RF}">＋ ${E(ST[k].label)}</button>`).join("")}</div>`+(subs?`<div class="pg-list">${subs}</div>`:"")+note("おおよその経路・範囲の参考表示です。正確な位置は試掘・台帳で確認してください。"),true,(U.subsurface||[]).length)+
  sec("un-annot","注記（申し送り・OJT）",g2(btn("＋ 範囲で囲う","addAnnotZone();"+RF),btn("＋ 文字を置く","addAnnotText();setTimeout(()=>renderFlow(true),50)"))+(ans?`<div class="pg-list">${ans}</div>`:""),true,(U.annot||[]).length)};
}

/* ───────── 6 仮設：補助ツール ───────── */
function pageTools(){
 const base=(U.dim||{}).base||"free";
 return {t:"補助ツール",l:"寸法を測る、グリッドを出す、置くときの吸着などの設定です。",html:
  sec("tl-dim","寸法を測る",
   ck("寸法を測るモード",!!(U.dim||{}).on,"v=>{S('dim.on',v,false);if(!v){U.dim.a=null;U.dim.b=null;}rebuild();renderBar();"+RF+";}","3Dで1点目→2点目の順にクリック")+
   seg("どこから測るか",[["free","自由な2点"],["site","敷地の中心"],["bldg","建物の角"]],base,"k=>{setDimBase(k);"+RF+";}")+
   (U._dimDist!=null?`<div class="pg-big"><small>測った距離</small><b class="mono">${U._dimDist.toFixed(2)}<em> m</em></b></div>`:"")
  ,true)+
  sec("tl-grid","グリッド・吸着",
   ck("グリッドを表示",!!(U.grid||{}).show,"v=>pgS('grid.show',v,true)")+((U.grid||{}).show?sl("グリッドの間隔",nv(U.grid.size,1),.5,10,.5," m","v=>S('grid.size',v)"):"")+
   ck("吸着（道路・敷鉄板に吸着、15°刻みで回転）",!!U.snap,"v=>{S('snap',v,false);}")
  ,true)+
  sec("tl-layer","表示する物",`<div class="pg-list">${LAYER_DEF.map(d=>ck(d[1],(U.layers||{})[d[0]]!==false,`v=>toggleLayer('${d[0]}',v)`)).join("")}</div>`,false)};
}

/* ───────── 7 検討：道路使用 ───────── */
function pageRoadUse(){
 let r={};try{r=roadworkCalc();}catch(e){}
 const mt=COBJ_TYPES.mixer,pt=COBJ_TYPES.pump,rw=U.roadwork||{};
 const row=(l,v,good)=>`<div class="pg-row"><span>${l}</span><b class="mono">${v}${good==null?"":good?' <i class="ok">○</i>':' <i class="ng">×</i>'}</b></div>`;
 return {t:"道路使用（前面道路での施工）",l:"生コン車とポンプ車を前面道路に並べたときの収まりを概算します。実際の可否は道路管理者・所轄警察の判断によります。",html:
  sec("ru-car","車両",g2(sel("生コン車",mt.sizes.map(s=>[s.key,`${s.label}（${s.w}×${s.d}m）`]),rw.mixerSize,"v=>{S('roadwork.mixerSize',v,false);"+RF+";}"),sel("ポンプ車",pt.sizes.map(s=>[s.key,`${s.label}（${s.w}×${s.d}m）`]),rw.pumpSize,"v=>{S('roadwork.pumpSize',v,false);"+RF+";}")),true)+
  sec("ru-line","縦列（前後に2台）",row("必要な縦列の長さ",(r.lineLen!=null?r.lineLen:"—")+" m")+row(`敷地の間口 ${r.front!=null?r.front:"—"}m に`,r.fitFront==null?"—":(r.fitFront?"収まる":"はみ出す"),r.fitFront),true)+
  sec("ru-remain","歩道に乗り上げたときの残り車道",
   sl("歩道へ乗り上げる幅",nv(rw.mountUp,0),0,3,.5," m","v=>{S('roadwork.mountUp',v,false);clearTimeout(window._pgRu);window._pgRu=setTimeout(()=>renderFlow(true),250);}")+
   row(`幅員 ${r.roadW!=null?r.roadW:"—"}m のうち車両が使う幅`,(r.occupy!=null?r.occupy:"—")+" m")+row("残る車道の幅",(r.remain!=null?r.remain:"—")+" m")+row("緊急車両（4m）",r.emgOK?"通れる":"不足",r.emgOK)+row("一般車のすれ違い（3m）",r.passOK?"できる":"難しい",r.passOK)+
   note("車間2m・横の間隔0.5mで計算した目安です。")
  ,true)+
  sec("ru-memo","道路使用の条件メモ",
   txt("所轄警察署（道路使用許可）",rw.permitPolice,"v=>{U.roadwork.permitPolice=v;}","例：作業時間9-17時、ガードマン2名、片側交互通行…",2)+
   txt("道路管理者（道路占用許可）",rw.permitRoad,"v=>{U.roadwork.permitRoad=v;}","例：占用範囲、復旧条件、歩道養生…",2)+
   txt("建設事務所・その他",rw.permitOffice,"v=>{U.roadwork.permitOffice=v;}","例：協議事項、近隣条件、搬入経路の指定…",2)
  ,false)};
}

/* ───────── 7 検討：斜線・日影 ───────── */
function pageLaw(){
 const g=U.guide||{},s=U.sun||{};
 return {t:"斜線・日影",l:"道路斜線・隣地斜線の目安面と、太陽の向きによる影を3Dで確かめます（簡易表示）。",html:
  sec("lw-slant","斜線制限の目安",ck("道路斜線・隣地斜線の面を表示",!!g.show,"v=>pgS('guide.show',v,true)","橙の半透明の面を建物が突き抜けていないかを見ます")+
   (g.show?sl("道路斜線の勾配",nv(g.road,1.25),1,2,.05,"","v=>S('guide.road',v)")+sl("隣地斜線の勾配",nv(g.nbor,1.25),1,2.5,.05,"","v=>S('guide.nbor',v)"):""),true)+
  sec("lw-sun","日当たり・日影",
   sl("太陽の方位（0=北・90=東・180=南）",nv(s.az,180),0,360,5,"°","v=>S('sun.az',v)")+sl("太陽の高さ",nv(s.alt,35),8,85,1,"°","v=>S('sun.alt',v)")+
   `<div class="pg-addrow">${[["冬至 9時",135,13],["冬至 12時",180,31],["冬至 15時",225,13],["夏至 12時",180,78]].map(([l,az,alt])=>`<button onclick="S('sun.az',${az});S('sun.alt',${alt});${RF}">${l}</button>`).join("")}</div>`+
   note("時刻のボタンは東京付近のおおよその値です（目安）。")
  ,true)};
}

const PAGES={
 case:{area:pageCaseArea},
 map:{info:pageMapInfo},
 draw:{cad:pageDrawCad},
 align:{adj:pageAlignAdj},
 trace:{bldg:pageBldg,site:pageSite,road:pageRoad,nb:pageNb},
 temp:{phase:pagePhase,under:pageUnder,tools:pageTools},
 check:{road:pageRoadUse,law:pageLaw}
};
window.flowPage=(k,sub)=>{const f=PAGES[k]&&PAGES[k][sub];if(!f)return null;try{return f();}catch(e){console.warn("[pages]",k,sub,e);return {t:"表示できませんでした",l:"",html:note(E(e.message),"warn")};}};
})();
