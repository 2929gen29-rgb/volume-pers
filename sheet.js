/* BimGen sheet.js — 検討シート（A4横）。1枚目＝要点、2枚目＝詳細。別タブで開き、HTMLファイルも保存する */
(function(){
"use strict";
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const LV={ng:"要検討",warn:"注意",ok:"OK",na:"—"},ORD={ng:0,warn:1,ok:2,na:3};
const PHN={demo:"解体",retain:"山留め・掘削",pile:"杭",steel:"鉄骨建て方",build:"躯体",plan:"完成"};
const PLAN_W=112,PLAN_H=92; // 1枚目の配置図の大きさ（mm）

/* 画面とは別のカメラで撮る：画面の大きさ・向き・パネルに左右されず、いつも同じ構図になる */
function shoot(cam,w,h){
 const pr=renderer.getPixelRatio(),sz=renderer.getSize(new THREE.Vector2());
 const fog=scene.fog;scene.fog=null;scene.traverse(o=>{if(o.material&&fog)[].concat(o.material).forEach(m=>m.needsUpdate=true);});
 renderer.setPixelRatio(1);renderer.setSize(w,h,false);renderer.render(scene,cam);
 const url=renderer.domElement.toDataURL("image/jpeg",.9);
 scene.fog=fog;scene.traverse(o=>{if(o.material&&fog)[].concat(o.material).forEach(m=>m.needsUpdate=true);});
 renderer.setPixelRatio(pr);renderer.setSize(sz.x,sz.y,false);
 return url;
}
function shots(){
 const cx=numv(U.site.dx,0),cz=numv(U.site.dz,0),H=posv(U.p.height,30),sw=posv(U.site.w,20),sd=posv(U.site.d,20);
 let sx=sw,sy=sd;if(Array.isArray(U.site.poly)&&U.site.poly.length>2){const X=U.site.poly.map(p=>p.x),Z=U.site.poly.map(p=>p.z);sx=Math.max(...X)-Math.min(...X);sy=Math.max(...Z)-Math.min(...Z);}
 // 鳥瞰：敷地と建物が入る球を画面いっぱいに
 const R=Math.hypot(Math.max(sx,sy)*.75+6,(H+(U.tw.crane&&U.tw.mode!=="plan"?14:0))*.56),a=1.5,cam=new THREE.PerspectiveCamera(32,a,1,4000),r=R/Math.sin(16*Math.PI/180)*.98,th=flowTheta(),ph=1.05;
 cam.position.set(cx+r*Math.sin(ph)*Math.cos(th),H*.48+r*Math.cos(ph),cz+r*Math.sin(ph)*Math.sin(th));cam.lookAt(cx,H*.48,cz);
 const bird=shoot(cam,1500,1000);
 // 配置図：平行投影なので縮尺どおり（図の上＝地図の北）
 const spanH=Math.max(sy+26,(sx+26)*PLAN_H/PLAN_W),spanW=spanH*PLAN_W/PLAN_H;
 const oc=new THREE.OrthographicCamera(-spanW/2,spanW/2,spanH/2,-spanH/2,1,2000);oc.up.set(0,0,-1);oc.position.set(cx,900,cz);oc.lookAt(cx,0,cz);
 const plan=shoot(oc,1344,1104);
 return {bird,plan,mmPerM:PLAN_W/spanW};
}
function machine(c){
 const t=COBJ_TYPES[c.type]||{},sz=cobjSize(c.type,c.size)||{},sp=c.type==="towercrane"&&typeof craneSpec==="function"?craneSpec(c.size):null;
 const rc=typeof cobjReach==="function"?cobjReach(c):null,name=((sp&&sp.label)||sz.label||c.size||"").replace(/（ジブ.*$/,"");
 let spec=[];
 if(sp)spec.push(`ジブ ${sp.jib}m・定格 ${sp.cap}t`);else if(sz.cap)spec.push("最大 "+sz.cap);
 if(c.type==="asagao")spec.push(`高さ ${numv(c.elev,0).toFixed(1)}m・出幅 ${numv(c.d,2).toFixed(1)}m・${numv(c.ang,20).toFixed(0)}°`);
 else if(c.type==="temp"&&c.size==="asagao")spec.push(`高さ ${numv(c.mountH,4).toFixed(1)}m`);
 else if(!sp)spec.push(`${posv(c.w,sz.w||0)}×${posv(c.d,sz.d||0)}m`);
 return {type:t.label||c.type,name,spec:spec.join("／"),reach:rc?`${rc.reach.toFixed(1)}m（最大 ${rc.max!=null?(+rc.max).toFixed(1):"—"}m）`:"—",src:(sp&&sp.src)||sz.src||"",warn:!!c._warn,rc:!!rc};
}
function build(img){
 const p=U.p,checks=collectChecks().slice().sort((a,b)=>ORD[a.lv]-ORD[b.lv]),n=l=>checks.filter(c=>c.lv===l).length,todo=checks.filter(c=>c.lv==="ng"||c.lv==="warn");
 const site=posv(p.siteArea,0)||siteArea(),tF=posv(p.tArea,0)||((U._stats||{}).floorArea||0),farA=posv(p.farArea,0)||tF;
 let bA=posv(p.bldgArea,0);if(!bA)(U.blocks||[]).forEach(b=>{if(Math.round(posv(b.f1,1))===1)bA+=b.shape==="poly"&&b.poly?Math.abs(b.poly.reduce((s,q,i)=>{const r=b.poly[(i+1)%b.poly.length];return s+q.x*r.z-r.x*q.z;},0))/2:posv(b.w,10)*posv(b.d,10);});
 const pct=(a,l)=>site>0&&a>0?`${(a/site*100).toFixed(1)}%${posv(l,0)?`<i>限度 ${posv(l,0)}%</i>`:""}`:"—";
 const objs=(U.cobj||[]).filter(c=>cobjVisibleInPhase(c,U.tw.mode)),ms=objs.map(machine);
 if(U.tw.crane&&U.tw.mode!=="plan"){const s=craneSpec(U.tw.craneModel)||{};ms.unshift({type:"タワークレーン",name:(s.label||U.tw.craneModel||"").replace(/（ジブ.*$/,""),spec:`ジブ ${s.jib}m・定格 ${s.cap}t`,reach:`最大 ${s.work}m`,src:s.src||"",rc:true});}
 const grp=[];ms.forEach(m=>{const g=grp.find(x=>x.type===m.type&&x.name===m.name&&x.spec===m.spec&&x.reach===m.reach);if(g){g.n++;g.warn=g.warn||m.warn;}else grp.push(Object.assign({n:1},m));});
 const main=grp.filter(m=>m.rc).slice(0,5),d=new Date(),ymd=`${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日`;
 const cond=[["用途",p.use],["構造・規模",`${p.struct}造 地上${Math.round(posv(p.floors,0))}階`],["高さ",posv(p.height,0)+" m"],["戸数・室数",p.units?p.units+" 戸":""],["発注者",p.client],["工期",p.period]].filter(r=>r[1]);
 const bar=[5,10,20,50].find(m=>m*img.mmPerM>=16)||50,hasMap=!!(U.photo&&U.photo.tex)||(U.geo&&U.geo.lat!=null);
 const kv=rows=>`<table class="kv">${rows.filter(Boolean).map(([k,v])=>`<tr><th>${k}</th><td>${v}</td></tr>`).join("")}</table>`;
 const block=(t,b,c)=>b?`<section class="${c||""}"><h2>${t}</h2>${b}</section>`:"";
 let rc=null,si=null;try{rc=roadworkCalc();}catch(e){}try{si=slopeInfo();}catch(e){}
 const rw=U.roadwork||{},memo=[["所轄警察署",rw.permitPolice],["道路管理者",rw.permitRoad],["建設事務所ほか",rw.permitOffice]].filter(r=>r[1]);
 const roads=(U.roads||[]).map((r,i)=>{const c=(U._roadClear||[]).find(x=>x.ri===i);return `<tr><td>道路${i+1}</td><td>${numv(r.w,6)} m</td><td>${numv(r.walkL,0)}／${numv(r.walkR,0)} m</td><td>${c&&c.n?`${c.n}台・残り ${c.remain} m`:"車両なし"}</td></tr>`;}).join("");
 const subs=(U.subsurface||[]).map(s=>`<li>${E((SUBSURFACE_TYPES[s.kind]||{}).label||s.kind)}：幅 ${posv(s.w,3)} m・長さ ${posv(s.d,14)} m</li>`).join("");
 const notes=(U.annot||[]).filter(a=>a.type==="text"&&a.text).map(a=>`<li>${E(a.text)}</li>`).join("");
 const ojt=Object.values(OJT_CHECKS).flat(),done=ojt.filter(i=>U.ojt&&U.ojt[i.k]);
 const tag=lv=>`<em class="${lv}">${LV[lv]}</em>`;
 const head=(no,sub)=>`<header><div><small>検討シート ${no}　${sub}</small><h1>${E(p.name||"（案件名未入力）")}</h1></div><p>${p.addr?E(p.addr)+"<br>":""}${PHN[U.tw.mode]||""}の状態で作成　${ymd}</p></header>`;
 const foot=`<footer>BimGenによる初期検討の目安です。法規適合・許認可・施工の可否を保証するものではありません。${hasMap?"地図の出典：国土地理院。":""}</footer>`;
 return `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=1123"><title>検討シート ${E(p.name)}</title><style>
@page{size:A4 landscape;margin:0}
*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;background:#DfE4EB;color:#16243D;font:9.5pt/1.5 "Hiragino Sans","Yu Gothic UI","Noto Sans JP",Meiryo,sans-serif}
.page{width:297mm;min-height:209.5mm;padding:9mm 11mm 7mm;background:#fff;margin:6mm auto;display:flex;flex-direction:column;gap:4mm}
.page.one{height:209.5mm;overflow:hidden}
header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:.6mm solid #16243D;padding-bottom:2mm}
header small{font-size:8.5pt;color:#1F5FD6;font-weight:700}h1{font-size:17pt;line-height:1.25;margin:0}header p{margin:0;text-align:right;font-size:8.5pt;color:#56647A}
.figs{display:grid;grid-template-columns:1fr ${PLAN_W}mm;gap:4mm;height:${PLAN_H}mm}
figure{margin:0;position:relative;overflow:hidden;background:#E3E3E3}figure img{width:100%;height:100%;object-fit:cover;display:block}
figcaption{position:absolute;left:0;top:0;background:rgba(255,255,255,.92);font-size:8.5pt;font-weight:700;padding:.6mm 2mm}
.north{position:absolute;right:2mm;top:2mm;width:11mm;height:14mm;background:rgba(255,255,255,.92);text-align:center;font-size:8.5pt;font-weight:700;line-height:1;padding-top:1mm}
.scale{position:absolute;left:3mm;bottom:3mm;background:rgba(255,255,255,.92);padding:1mm 2mm;font-size:8.5pt}.scale i{display:block;height:1.4mm;border:.3mm solid #16243D;border-top:0;margin-top:.5mm}
.low{display:grid;grid-template-columns:62mm 1fr 82mm;gap:5mm;flex:1;min-height:0}
h2{font-size:10pt;margin:0 0 1.5mm;display:flex;align-items:baseline;gap:2mm}h2 span{font-size:8.5pt;font-weight:400;color:#56647A}
table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:top;padding:.9mm 1.5mm .9mm 0;border-bottom:.2mm solid #D5DBE4}th{font-weight:400;color:#56647A;white-space:nowrap}
.kv td{font-weight:600}.kv i{font-style:normal;font-weight:400;color:#56647A;margin-left:1.5mm;font-size:8.5pt}
em{font-style:normal;font-weight:700;font-size:8.5pt;padding:.2mm 1.6mm;border-radius:1mm;white-space:nowrap}em.ng{background:#FBE4E1;color:#A3362D}em.warn{background:#FFEFD3;color:#8F560E}em.ok{background:#E2F2E9;color:#24654A}em.na{color:#56647A}
.ck{display:flex;flex-direction:column}.ck div{display:grid;grid-template-columns:15mm 1fr;gap:1.5mm;padding:1mm 0;border-bottom:.2mm solid #D5DBE4}.ck b{font-size:9.5pt}.ck em{align-self:start;text-align:center}.ck span{color:#16243D;margin-left:1.5mm}.ck p{margin:0;font-size:8.5pt;color:#56647A;line-height:1.4}
.mc td{font-size:8.5pt;line-height:1.4}.mc b{font-size:9pt}
.cols{columns:3;column-gap:7mm}.cols section{break-inside:avoid;margin-bottom:3.5mm}.cols h2{break-after:avoid;margin-bottom:.8mm;font-size:9.5pt}.cols section.long{break-inside:auto}.cols tr{break-inside:avoid}
.cols td,.cols th,.cols li{font-size:7.9pt;line-height:1.35;padding-top:.6mm;padding-bottom:.6mm}.cols em{font-size:7.5pt}ul{margin:0;padding-left:4mm}.ojt{list-style:none;padding:0}.ojt li{break-inside:avoid;padding:0 0 .3mm 3.6mm;text-indent:-3.6mm;font-size:7.6pt;line-height:1.3;color:#56647A}.ojt li.d{color:#16243D}
.sign{display:grid;grid-template-columns:1fr 1fr 2fr;gap:3mm}.sign{margin-top:auto}.sign div{border:.2mm solid #B9C3D0;height:11mm;padding:1mm 2mm;font-size:8.5pt;color:#56647A}
footer{font-size:7.5pt;color:#56647A;border-top:.2mm solid #D5DBE4;padding-top:1.5mm}.one footer{margin-top:auto}
.pr{position:fixed;right:16px;top:16px;background:#1F5FD6;color:#fff;border:0;border-radius:8px;padding:11px 18px;font:700 14px sans-serif;cursor:pointer}
@media print{body{background:#fff}.page{margin:0;break-after:page}.page:last-of-type{break-after:auto}.pr{display:none}}
</style></head><body><button class="pr" onclick="print()">印刷・PDFに保存</button>
<div class="page one">${head("1／2","要点")}
 <div class="figs"><figure><img src="${img.bird}" alt="鳥瞰"><figcaption>鳥瞰</figcaption></figure>
  <figure><img src="${img.plan}" alt="配置図"><figcaption>配置図</figcaption>${hasMap?'<div class="north">北<svg width="20" height="28" viewBox="0 0 20 28"><path d="M10 1l6 24-6-5-6 5z" fill="#16243D"/></svg></div>':""}<div class="scale">${bar} m<i style="width:${(bar*img.mmPerM).toFixed(2)}mm"></i></div></figure></div>
 <div class="low"><div>${block("計画の概要",kv([...cond.map(r=>[r[0],E(r[1])]),["敷地面積",site.toFixed(1)+" ㎡"],["建蔽率",pct(bA,p.bcrLimit)],["容積率",pct(farA,p.farLimit)]]))}</div>
  <div><h2>先に検討すること<span>要検討 ${n("ng")}・注意 ${n("warn")}・OK ${n("ok")}</span></h2><div class="ck">${todo.length?todo.slice(0,5).map(c=>`<div>${tag(c.lv)}<p><b>${E(c.label)}</b><span>${E(c.val)}</span><br>${E(c.note)}</p></div>`).join(""):"<p>要検討・注意の項目はありません。</p>"}</div>${todo.length>5?`<p style="margin:1mm 0 0;font-size:8.5pt;color:#56647A">ほか ${todo.length-5} 件は2枚目に記載</p>`:""}</div>
  <div>${block("主な重機・揚重",main.length?`<table class="mc">${main.map(m=>`<tr><td><b>${E(m.type)}${m.n>1?" ×"+m.n:""}</b><br>${E(m.name)}<br>${E(m.spec)}</td><td>作業半径<br>${m.reach}</td></tr>`).join("")}</table>`:"<p>この工程には置いていません。</p>")}</div></div>
 ${foot}</div>
<div class="page">${head("2／2","詳細")}<div class="cols">
 ${block("判定の一覧",`<table>${checks.map(c=>`<tr><td>${tag(c.lv)}</td><td><b>${E(c.label)}</b></td><td>${E(c.val)}</td></tr>`).join("")}</table>`,"long")}
 ${block("面積・敷地",kv([["建築面積",bA.toFixed(1)+" ㎡"],["延床面積",tF.toFixed(1)+" ㎡"],posv(p.farArea,0)?["容積対象面積",farA.toFixed(1)+" ㎡"]:null,si?["敷地の高低差",si.diff>=.05?`${si.diff.toFixed(2)} m（前後 ${si.gradeZ.toFixed(1)}%・左右 ${si.gradeX.toFixed(1)}%）`:"ほぼ平坦"]:null,U.geo&&U.geo.elev!=null?["標高",E(U.geo.elev)+" m（国土地理院）"]:null,p.bcrNote?["緩和など",E(p.bcrNote)]:null,p.note?["メモ",E(p.note)]:null]))}
 ${block("道路使用（生コン車＋ポンプ車）",rc?kv([["縦列に必要な長さ",`${rc.lineLen} m（敷地間口 ${rc.front} m）`],["残る車道の幅",`${rc.remain} m（幅員 ${rc.roadW} m）`],...memo.map(r=>[r[0],E(r[1])])]):"")}
 ${block("なぞった道路",roads?`<table><tr><th>道路</th><th>幅員</th><th>歩道 左／右</th><th>車両と残り幅</th></tr>${roads}</table>`:"")}
 ${block("置いた仮設・重機",kv([["仮囲い",U.tw.fence?`高さ ${numv(U.tw.fenceH,3)} m`:"なし"],["外部足場",U.tw.scaffold?"あり":"なし"]])+(grp.length?`<table>${grp.map(m=>`<tr><td><b>${E(m.type)}</b>${m.n>1?" ×"+m.n:""}</td><td>${E(m.name)}</td><td>${E(m.spec)}${m.warn?' <em class="ng">歩行帯と干渉</em>':""}</td></tr>`).join("")}</table>`:""),"long")}
 ${block("地下の支障物（参考）",subs?`<ul>${subs}</ul>`:"")}${block("申し送り",notes?`<ul>${notes}</ul>`:"")}
 ${block("寸法・仕様の出典",(l=>l.length?`<ul>${l.map(s=>`<li>${E(s)}</li>`).join("")}</ul>`:"")([...new Set(grp.map(m=>m.src).filter(Boolean))]))}
 ${block(`OJT検討項目<span>${done.length}／${ojt.length} 済み</span>`,`<ul class="ojt">${ojt.map(i=>`<li class="${U.ojt&&U.ojt[i.k]?"d":""}">${U.ojt&&U.ojt[i.k]?"☑":"☐"} ${E(i.t)}</li>`).join("")}</ul>`,"long")}
 </div><div class="sign"><div>作成</div><div>確認</div><div>備考</div></div>${foot}</div></body></html>`;
}
window.buildSheetHtml=()=>{
 const g=U.grid.show,sel=U.sel;U._exporting=true;U.grid.show=false;U.sel=null;rebuild();
 let img;try{img=shots();}finally{U._exporting=false;U.grid.show=g;U.sel=sel;rebuild();}
 return build(img);
};
window.exportSheet=()=>{
 let pop=null;try{pop=window.open("","_blank");}catch(e){}   // ポップアップ制限を避けるため、押した直後に開く
 try{if(pop)pop.document.write("<title>検討シート</title><p style='font-family:sans-serif;padding:24px'>検討シートを作成しています…</p>");}catch(e){}
 const html=buildSheetHtml(),url=URL.createObjectURL(new Blob([html],{type:"text/html;charset=utf-8"}));
 const a=document.createElement("a");a.href=url;a.download=`${(U.p.name||"BimGen").replace(/[\\/:*?"<>|]/g,"_")}_検討シート.html`;a.click();
 if(pop){try{pop.document.open();pop.document.write(html);pop.document.close();}catch(e){try{pop.location=url;}catch(e2){}}toast("検討シートを別タブで開きました（ファイルも保存）","ok");}
 else toast("検討シートをファイルに保存しました。開いて印刷できます","ok");
};
})();
