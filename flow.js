/* BimGen v66 — 新しい案件スタートの流れ（PC）
   案件 → 地図 → 図面 → 重ねる → なぞる →（仮設・検討は従来画面へ）
   既存の関数（fetchGeo / loadGsiMap / loadUnderFile / startUnderCrop / startDraw など）を順番に呼ぶ「案内役」。
   U の既存キーは変えない。フローの進行状態は保存しない（FLOW 変数のみ）。 */
(function(){
"use strict";
const STEPS=[
 {key:"case", label:"案件"},
 {key:"map",  label:"地図"},
 {key:"draw", label:"図面"},
 {key:"align",label:"重ねる"},
 {key:"trace",label:"なぞる"},
 {key:"temp", label:"仮設"},
 {key:"check",label:"検討"},
];
const FLOW={on:false,step:0,busy:false,err:"",align:{pts:[]},trace:"site",sig:""};
window.FLOW=FLOW;
const $=(s)=>document.querySelector(s);
const esc=(s)=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const isSimple=()=>document.body.classList.contains("simple");

/* ───────── 入口・出口 ───────── */
function flowStart(step){
 if(isSimple())return false;
 FLOW.on=true;FLOW.step=step||0;FLOW.err="";FLOW.align={pts:[]};FLOW.trace="site";
 document.body.classList.add("flow");
 if(typeof setLeftPanelCollapsed==="function")setLeftPanelCollapsed(true);
 enterStep(FLOW.step);
 return true;
}
function flowExit(toTab){
 FLOW.on=false;clearMarkers();clearPin();
 document.body.classList.remove("flow");
 if(U.polyInput&&U.polyInput.on){U.polyInput.on=false;U.polyInput.pts=[];U.polyInput.target=null;}
 if(U.under&&U.under._crop)U.under._crop=null;
 if(U.photo)U.photo.show=true;
 if(toTab==="仮設"){U.tabGroup="3";U.tab="仮設";}
 if(typeof setLeftPanelCollapsed==="function")setLeftPanelCollapsed(false);
 rebuild();renderPanel();renderBar();
 if(typeof view==="function")view("bird",{duration:600});
 const fb=$("#flowbar"),fp=$("#flowpanel"),fh=$("#flowhint");[fb,fp,fh].forEach(e=>e&&e.remove());
}
window.flowStart=flowStart;
window.flowExit=flowExit;

/* スタート画面「自分の案件を3Dで立ち上げる」→ PCはこの流れで始める（スマホは従来どおり） */
const _v4New=window.v4NewProject;
window.v4NewProject=()=>{
 if(isSimple()){return _v4New&&_v4New();}
 if(typeof closeStart==="function")closeStart();
 if(typeof newBlank==="function")newBlank();
 U.p.name="";U.p.addr="";
 flowStart(0);
};

/* ───────── ステップ切替 ───────── */
function goStep(i){
 if(!FLOW.on)return;
 i=Math.max(0,Math.min(STEPS.length-1,i));
 if(i>=5){flowExit("仮設");return;}
 leaveStep(FLOW.step);
 FLOW.step=i;FLOW.err="";
 enterStep(i);
}
window.flowGo=goStep;
function leaveStep(i){
 const k=STEPS[i].key;
 if(k==="draw"&&U.under&&U.under._crop){U.under._crop=null;}
 if(k==="align"){FLOW.align={pts:[]};clearMarkers();}
 if(k==="map")clearPin();
 if(k==="trace"&&U.polyInput&&U.polyInput.on){U.polyInput.on=false;U.polyInput.pts=[];U.polyInput.target=null;}
}
function enterStep(i){
 const k=STEPS[i].key;
 U.moveLayers=false;U.sel=null;U.auto=false;
 if(k==="case"){}
 if(k==="map"){if(U.photo)U.photo.show=true;topView(U.photo&&U.photo.tex?{x:0,z:0,w:180}:null);drawPin();}
 if(k==="draw"){
  // 切り取り中は地図を隠して図面だけを平らに見る
  if(U.photo)U.photo.show=false;
  if(U.under&&U.under.tex){U.under.show=true;U.under.opacity=1;fitUnder();}
 }
 if(k==="align"){
  if(U.photo)U.photo.show=true;
  if(U.under&&U.under.tex){U.under.show=true;U.under.opacity=.7;U.under.lock=false;}
  FLOW.align={pts:[]};clearMarkers();fitUnder(1.6);
 }
 if(k==="trace"){
  if(U.photo)U.photo.show=true;
  if(U.under&&U.under.tex){U.under.lock=true;U.under.opacity=Math.min(numv(U.under.opacity,.7),.75);}
  if(!Array.isArray(U.site.poly)||U.site.poly.length<3){FLOW.trace="site";startTrace("site");}
  else if(!(U.blocks||[]).length){FLOW.trace="block";startTrace("block");}
  else FLOW.trace="road";
  fitUnder(1.3);
 }
 rebuild();renderFlow(true);
}
function topView(c){
 if(typeof view==="function")view("top",{instant:true});
 if(c){
  ctrl.r=Math.max(40,c.w*1.15);
  // 左パネル（400px）と上バー（60px）を除いた範囲の中央に来るよう、カメラの中心を西・北へずらす（北が上の真上視点）
  const H=renderer.domElement.clientHeight||innerHeight,W=renderer.domElement.clientWidth||innerWidth;
  const mpp=2*ctrl.r*Math.tan(camera.fov*Math.PI/360)/H;
  ctrl.cx=c.x-(W>820?200:0)*mpp;ctrl.cz=c.z-30*mpp;
 }
 // 図面・地図を扱う間は「北が上・ほぼ真上から」に固定（斜め45°だと図面が傾いて見え、画面下に地面の切れ目が出る）
 ctrl.phi=0.02;ctrl.theta=northUpTheta();
}
// カメラは (cx + r·sinφ·cosθ, …, cz + r·sinφ·sinθ) から中心を見る：θ=π/2 で画面の上が北（−z）、右が東（+x）
function northUpTheta(){return Math.PI/2;}
function fitUnder(k){
 const u=U.under;if(!u||!u.tex)return topView(null);
 topView({x:numv(u.dx,0),z:numv(u.dz,0),w:posv(u.width,40)*(k||1.25)});
}

/* ───────── 3D画面のクリック（app.js の pointerdown から最初に呼ばれる） ───────── */
window.flowPointer=(e)=>{
 if(!FLOW.on)return false;
 const k=STEPS[FLOW.step].key;
 if(k==="align"&&FLOW.align.pts.length<4){
  const gp=groundPoint(e);
  FLOW.align.pts.push({x:gp.x,z:gp.z});
  drawMarkers();
  if(FLOW.align.pts.length===4)applyAlign();
  renderFlow(true);
  return true;
 }
 // なぞり中：最初の点の近くをクリックしたら閉じる（14px以内）
 if(k==="trace"&&U.polyInput&&U.polyInput.on&&U.polyInput.target!=="road"&&U.polyInput.pts.length>=3){
  const p0=U.polyInput.pts[0];
  const v=new THREE.Vector3(p0.x+numv(U.site.dx,0),0,p0.z+numv(U.site.dz,0)).project(camera);
  const r=renderer.domElement.getBoundingClientRect();
  const sx=r.left+(v.x+1)/2*r.width,sy=r.top+(1-v.y)/2*r.height;
  if(Math.hypot(sx-e.clientX,sy-e.clientY)<=14){finishTrace();return true;}
 }
 return false;
};

/* ───────── 2点合わせ（図面の角A・B → 地図の同じ角A・B） ───────── */
function applyAlign(){
 const [da,ma,db,mb]=FLOW.align.pts;
 const dv={x:db.x-da.x,z:db.z-da.z},mv={x:mb.x-ma.x,z:mb.z-ma.z};
 const dl=Math.hypot(dv.x,dv.z),ml=Math.hypot(mv.x,mv.z);
 if(dl<0.5||ml<0.5){FLOW.err="A と B が近すぎます。なるべく離れた2つの角を選んでください。";FLOW.align={pts:[]};clearMarkers();return;}
 const s=ml/dl;
 const phi=Math.atan2(mv.z,mv.x)-Math.atan2(dv.z,dv.x);       // 地面(x,z)での回転量
 const cs=Math.cos(phi),sn=Math.sin(phi);
 const u=U.under;
 if(typeof snapshot==="function")snapshot("flow.align");
 const cx=numv(u.dx,0)-da.x,cz=numv(u.dz,0)-da.z;
 const nx=ma.x+s*(cx*cs-cz*sn),nz=ma.z+s*(cx*sn+cz*cs);
 u.width=+(posv(u.width,40)*s).toFixed(3);
 let rot=numv(u.rot,0)-phi*180/Math.PI;rot=((rot%360)+360)%360;
 u.rot=+rot.toFixed(2);u.dx=+nx.toFixed(3);u.dz=+nz.toFixed(3);
 FLOW.align.result={s,deg:-phi*180/Math.PI};
 rebuild();
}
let _pin=null;
function clearPin(){if(_pin){scene.remove(_pin);_pin.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});_pin=null;}}
function drawPin(){   // 住所の位置（原点）を示す青い円
 clearPin();_pin=new THREE.Group();
 const m=(geo,op)=>{const x=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x1F5FD6,transparent:true,opacity:op,depthTest:false}));x.rotation.x=-Math.PI/2;x.position.y=.5;x.renderOrder=22;_pin.add(x);};
 m(new THREE.CircleGeometry(9,48),.14);m(new THREE.RingGeometry(7.6,9,48),.9);m(new THREE.CircleGeometry(1.4,24),1);
 scene.add(_pin);
}
let _mk=null;
function clearMarkers(){if(_mk){scene.remove(_mk);_mk.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});_mk=null;}}
function drawMarkers(){
 clearMarkers();_mk=new THREE.Group();_mk.renderOrder=20;
 FLOW.align.pts.forEach((p,i)=>{
  const isMap=i%2===1,col=isMap?0x1F5FD6:0xD9641E;
  const ring=new THREE.Mesh(new THREE.RingGeometry(.55,.85,32),new THREE.MeshBasicMaterial({color:col,depthTest:false,transparent:true}));
  ring.rotation.x=-Math.PI/2;ring.position.set(p.x,.4,p.z);ring.renderOrder=20;_mk.add(ring);
  const dot=new THREE.Mesh(new THREE.CircleGeometry(.25,20),new THREE.MeshBasicMaterial({color:col,depthTest:false,transparent:true}));
  dot.rotation.x=-Math.PI/2;dot.position.set(p.x,.42,p.z);dot.renderOrder=21;_mk.add(dot);
 });
 scene.add(_mk);
}

/* ───────── なぞる ───────── */
function startTrace(target){
 FLOW.trace=target;
 if(U.polyInput&&U.polyInput.on&&U.polyInput.target===(target==="block"?null:target))return;
 if(U.polyInput&&U.polyInput.on){U.polyInput.on=false;U.polyInput.pts=[];U.polyInput.target=null;}
 startDraw(target);
 if(typeof setLeftPanelCollapsed==="function")setLeftPanelCollapsed(true);
}
function finishTrace(){renderer.domElement.dispatchEvent(new MouseEvent("dblclick",{bubbles:true}));}
window.flowTrace=startTrace;window.flowFinishTrace=finishTrace;
window.flowRestartTrace=()=>{if(U.polyInput&&U.polyInput.on){U.polyInput.pts=[];rebuild();renderFlow(true);}};
window.flowUndoPoint=()=>{if(U.polyInput&&U.polyInput.on&&U.polyInput.pts.length){U.polyInput.pts.pop();rebuild();renderFlow(true);}};
window.flowRedoTrace=(t)=>{
 if(t==="site"){U.site.poly=null;}
 if(t==="block"&&(U.blocks||[]).length){U.blocks.pop();}
 if(t==="road"&&(U.roads||[]).length){U.roads.pop();}
 rebuild();startTrace(t);renderFlow(true);
};
function polyArea(pts){let a=0;for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];a+=p.x*q.z-q.x*p.z;}return Math.abs(a)/2;}

/* ───────── 各ステップの操作 ───────── */
window.flowSetCase=(k,v)=>{U.p[k]=v;if(k==="floors"){const n=Math.max(1,Math.round(+v||1));U.p.floors=n;}};
window.flowFindMap=async()=>{
 if(!(U.p.addr||"").trim()){FLOW.err="建物の住所を入れてください。分からなければ「住所なしで図面から始める」で進めます。";renderFlow(true);return;}
 FLOW.busy=true;FLOW.err="";renderFlow(true);
 try{
  const ok=await fetchGeo();
  if(!ok){FLOW.err=(U.geo&&U.geo.status)||"住所が見つかりませんでした。市区町村から入れ直してください。";return;}
  await loadGsiMap();
  if(!(U.photo&&U.photo.tex)){FLOW.err=(U.under&&U.under.gsiStatus)||"地図を取得できませんでした。";return;}
  FLOW.busy=false;goStep(1);
 }catch(err){FLOW.err="地図の取得に失敗しました（"+(err&&err.message||err)+"）";}
 finally{FLOW.busy=false;renderFlow(true);}
};
window.flowMapKind=async(k)=>{if(typeof setGsiKind==="function")setGsiKind(k);FLOW.busy=true;renderFlow(true);try{await loadGsiMap();}finally{FLOW.busy=false;enterStep(1);}};
window.flowMapOK=()=>{if(U.photo){U.photo.lock=true;U.photo.show=true;}goStep(2);};
window.flowMapAdjust=()=>{if(U.photo){U.photo.lock=false;}U.moveLayers=true;U.sel="photo";rebuild();renderFlow(true);};
window.flowDrawFile=async(file)=>{
 if(!file)return;FLOW.busy=true;FLOW.err="";renderFlow(true);
 try{
  U.under.page=1;U.under.dx=0;U.under.dz=0;U.under.rot=0;U.under.width=60;
  await loadUnderFile(file);
  // 画像は読込が非同期なので少し待つ
  for(let t=0;t<30&&!U.under.tex;t++)await new Promise(r=>setTimeout(r,100));
  U.moveLayers=false;U.sel=null;if(typeof renderSelCard==="function")renderSelCard(true);
  U.under.show=true;U.under.opacity=1;if(U.photo)U.photo.show=false;
  fitUnder();rebuild();
  if(U.under.pages<=1)startCrop();
 }catch(err){FLOW.err="図面を読み込めませんでした（"+(err&&err.message||err)+"）";}
 finally{FLOW.busy=false;renderFlow(true);}
};
window.flowPage=async(n)=>{FLOW.busy=true;renderFlow(true);try{await setPage(n);U.moveLayers=false;U.sel=null;if(typeof renderSelCard==="function")renderSelCard(true);fitUnder();rebuild();}finally{FLOW.busy=false;renderFlow(true);}};
function startCrop(){if(typeof startUnderCrop==="function"){startUnderCrop();U.moveLayers=false;}renderFlow(true);}
window.flowCrop=startCrop;
window.flowRecrop=()=>{if(typeof restoreUnder==="function")restoreUnder();startCrop();fitUnder();};
window.flowAlignReset=()=>{
 if(FLOW.align.result&&typeof undo==="function"&&FLOW.align.pts.length===4){undo();}
 FLOW.align={pts:[]};clearMarkers();FLOW.err="";renderFlow(true);
};
window.flowAlignManual=()=>{U.under.lock=false;U.moveLayers=true;U.sel="under";rebuild();renderFlow(true);};
window.flowAlignDone=()=>{U.under.lock=true;U.moveLayers=false;U.sel=null;goStep(4);};
window.flowOpacity=(v)=>{U.under.opacity=+v;rebuild();const o=$("#flow-op");if(o)o.textContent=Math.round(v*100)+"%";};
window.flowRoadW=(v)=>{U.road.w=+v;const last=(U.roads||[])[U.roads.length-1];if(last&&FLOW.trace==="road"&&!U.polyInput.on){last.w=+v;rebuild();}};

/* ───────── 描画 ───────── */
function stepper(){
 return STEPS.map((s,i)=>{
  const st=i<FLOW.step?"done":i===FLOW.step?"now":"next";
  const dot=st==="done"?'<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2l2.2 2.2 4.8-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>':(i+1);
  return `<button class="fs ${st}" onclick="flowGo(${i})" ${i>FLOW.step+1&&i<5?"disabled":""}><i>${dot}</i><span>${s.label}</span></button>`+(i<STEPS.length-1?'<b class="fs-line"></b>':"");
 }).join("");
}
function hintText(){
 const k=STEPS[FLOW.step].key;
 if(FLOW.busy)return "読み込み中…";
 if(k==="case")return "左の欄に案件名と住所を入れてください";
 if(k==="map")return U.moveLayers?"地図をドラッグして、計画地をピンに合わせてください":"青い円が住所の位置です。合っていれば左の「合っている」を";
 if(k==="draw"){
  if(!U.under.tex)return "左で図面（PDF・画像）を選んでください";
  if(U.under._crop&&U.under._crop.on)return U.under._crop.a?"対角のもう1点をクリック":"使う範囲の角を1点クリック（対角の2点で囲みます）";
  return "この範囲でよければ左の「この範囲で使う」を";
 }
 if(k==="align"){
  if(U.moveLayers)return "図面をドラッグで移動、Ctrl＋ドラッグで回転";
  return ["図面の角 A をクリック","地図の同じ角 A をクリック","図面の角 B をクリック","地図の同じ角 B をクリック"][FLOW.align.pts.length]||"重なりを確認して、合っていれば左の「固定して次へ」を";
 }
 if(k==="trace"){
  const t=FLOW.trace,on=U.polyInput&&U.polyInput.on,n=on?U.polyInput.pts.length:0;
  if(t==="road")return on?(n<2?"道路の中心線をクリック（2点以上）":"続けてクリック、ダブルクリックで確定"):"道路を追加するか、左の「仮設を置く」へ";
  const nm=t==="site"?"敷地":"建物";
  if(!on)return nm+"をなぞり終えました";
  return n<3?`${nm}の角を順にクリック（${n}点）`:"最初の点（光っている点）をクリックすると閉じます";
 }
 return "";
}
function panelHtml(){
 const k=STEPS[FLOW.step].key,n=FLOW.step+1;
 const head=(t,l)=>`<div class="fp-head"><small>STEP ${n} / 7</small><h1>${t}</h1><p>${l}</p></div>`;
 const err=FLOW.err?`<div class="fp-err" role="alert">${esc(FLOW.err)}</div>`:"";
 const busy=FLOW.busy?" disabled":"";
 if(k==="case"){
  const uses=["事務所","共同住宅","ホテル","店舗","倉庫","病院","学校","工場"];
  return head("案件の情報を入れる","住所が分かれば、次のステップで国土地理院の地図を自動で敷きます。分からない項目は空欄で進めて大丈夫です。")+
  `<form class="fp-form" onsubmit="event.preventDefault();flowFindMap()">
   <label><span>案件名</span><input value="${esc(U.p.name)}" placeholder="例：白山1丁目計画" oninput="flowSetCase('name',this.value)"></label>
   <label><span>建物の住所</span><input value="${esc(U.p.addr)}" placeholder="例：東京都文京区白山1丁目" oninput="flowSetCase('addr',this.value)" autocomplete="off"><em>番地まで入れると地図の位置が正確になります</em></label>
   <div class="fp-2">
    <label><span>用途</span><select onchange="flowSetCase('use',this.value)">${uses.map(u=>`<option ${U.p.use===u?"selected":""}>${u}</option>`).join("")}</select></label>
    <label><span>階数</span><input type="number" min="1" max="60" value="${esc(U.p.floors||"")}" oninput="flowSetCase('floors',this.value)" class="mono"></label>
   </div>
  </form>${err}
  <div class="fp-grow"></div>
  <div class="fp-actions"><button class="fp-primary" onclick="flowFindMap()"${busy}>${FLOW.busy?"地図を探しています…":"この住所の地図を探す →"}<small>次：地図の位置を確認</small></button>
  <button class="fp-link" onclick="flowGo(2)">住所なしで図面から始める</button></div>`;
 }
 if(k==="map"){
  const kinds=[["std","標準"],["pale","淡色"],["photo","航空写真"]];
  const cur=(U.under&&U.under.gsiKind)||"std";
  return head("地図の位置は合っていますか？","青い円が住所の位置です。合っていれば、この地図を位置の基準として固定します。")+
  `<dl class="fp-kv"><div><dt>住所</dt><dd>${esc(U.p.addr||"—")}</dd></div>
   <div><dt>標高（地理院）</dt><dd class="mono">${U.geo&&U.geo.elev!=null?esc(U.geo.elev)+" m":"—"}</dd></div>
   <div><dt>地図の範囲</dt><dd class="mono">約 ${Math.round(posv(U.photo&&U.photo.width,0))} m 四方</dd></div></dl>
   <div class="fp-seg" role="group" aria-label="地図の種類">${kinds.map(([v,l])=>`<button class="${cur===v?"on":""}" onclick="flowMapKind('${v}')"${busy}>${l}</button>`).join("")}</div>${err}
  <div class="fp-grow"></div>
  <div class="fp-actions"><button class="fp-primary" onclick="flowMapOK()"${busy}>合っている。図面へ →<small>地図は固定されます（あとで解除できます）</small></button>
  <button class="fp-secondary" onclick="flowMapAdjust()">${U.moveLayers?"ドラッグ中… 終わったら上の「合っている」":"地図をずらして位置を直す"}</button></div>`;
 }
 if(k==="draw"){
  const has=!!(U.under&&U.under.tex),pages=(U.under&&U.under.pages)||1,cropping=!!(U.under&&U.under._crop&&U.under._crop.on);
  const pageBtns=pages>1?`<div class="fp-field"><span>使うページ（全${pages}ページ）</span><div class="fp-pages">${Array.from({length:Math.min(pages,24)},(_,i)=>`<button class="${+U.under.page===i+1?"on":""}" onclick="flowPage(${i+1})"${busy}>${i+1}</button>`).join("")}</div><em>配置図のページを選んでから、範囲を囲みます</em></div>`:"";
  return head("図面を読み込んで、使う範囲を囲む","配置図のページを選び、敷地と建物が入る範囲だけを囲みます。表題欄や凡例は外して構いません。")+
  `<label class="fp-drop ${has?"has":""}"><input type="file" accept="application/pdf,image/*" onchange="flowDrawFile(this.files[0])">
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M7 3h10l5 5v17H7z" fill="#fff" stroke="currentColor" stroke-width="1.6"/><path d="M17 3v5h5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
    <span><b>${has?"図面を読み込みました":"PDF・画像を選ぶ"}</b><small>${has?"クリックで選び直す":"配置図・設計概要書など"}</small></span></label>
   ${pageBtns}
   ${has?`<div class="fp-tip"><b>${cropping?"囲み中":"範囲"}</b>${cropping?(U.under._crop.a?"対角のもう1点をクリックしてください。":"使う範囲の角を1点クリックし、対角の2点で囲みます。"):(_cropped()?"囲んだ範囲だけが次に進みます。":"まだ囲んでいません。ページ全体のまま使うこともできます。")}</div>`:""}
   ${err}<div class="fp-grow"></div>
  <div class="fp-actions">
   ${has?`<button class="fp-primary" onclick="flowGo(3)"${busy||cropping?" disabled":""}>この範囲で使う →<small>次：地図に重ねる</small></button>
   <div class="fp-2">${cropping?`<button class="fp-secondary" onclick="U.under._crop=null;renderFlow(true)">囲むのをやめる</button>`:`<button class="fp-secondary" onclick="${_cropped()?"flowRecrop()":"flowCrop()"}">${_cropped()?"囲み直す":"範囲を囲む"}</button>`}<button class="fp-secondary" onclick="flowGo(3)">全体のまま使う</button></div>`
   :`<button class="fp-link" onclick="flowGo(4)">図面なしで地図をなぞる</button>`}
  </div>`;
 }
 if(k==="align"){
  const n4=FLOW.align.pts.length,row=(i,t)=>{const st=i<n4?"done":i===n4?"now":"next";return `<li class="${st}"><i>${st==="done"?"✓":i+1}</i><span>${t}</span></li>`;};
  const D='<b class="c-d">図面</b>',M='<b class="c-m">地図</b>';
  const res=FLOW.align.result&&n4===4?`<div class="fp-tip ok"><b>合わせました</b>縮尺 ×${FLOW.align.result.s.toFixed(3)}、回転 ${FLOW.align.result.deg.toFixed(1)}°。ずれていれば「点を選び直す」。</div>`:"";
  const noMap=!(U.photo&&U.photo.tex);
  return head("図面を地図に重ねる","図面と地図で「同じ角」を2か所ずつクリックすると、縮尺・回転・位置がまとめて合います。")+
  (noMap?`<div class="fp-tip">地図がないので、この手順は飛ばせます。</div>`:"")+
  `<ol class="fp-steps">${row(0,D+"の角 A をクリック")}${row(1,M+"の同じ角 A をクリック")}${row(2,D+"の角 B をクリック")}${row(3,M+"の同じ角 B をクリック")}</ol>
   <p class="fp-note">A と B はなるべく離れた2点（敷地の対角など）を選ぶと正確です。</p>${res}
   <label class="fp-field"><span>図面の濃さ <output id="flow-op" class="mono">${Math.round(numv(U.under.opacity,.7)*100)}%</output></span><input type="range" min="0.15" max="1" step="0.05" value="${numv(U.under.opacity,.7)}" oninput="flowOpacity(this.value)"></label>
   ${err}<div class="fp-grow"></div>
  <div class="fp-actions"><button class="fp-primary" onclick="flowAlignDone()">${n4===4||noMap?"合った。固定して次へ →":"合わせずに次へ →"}<small>図面は地図と一緒に固定されます</small></button>
   <div class="fp-2"><button class="fp-secondary" onclick="flowAlignReset()">点を選び直す</button><button class="fp-secondary" onclick="flowAlignManual()">${U.moveLayers?"手で調整中…":"手で微調整する"}</button></div></div>`;
 }
 if(k==="trace"){
  const on=U.polyInput&&U.polyInput.on,t=FLOW.trace,pts=on?U.polyInput.pts:[];
  const siteDone=Array.isArray(U.site.poly)&&U.site.poly.length>=3,blkDone=(U.blocks||[]).length>0,roadDone=(U.roads||[]).length>0;
  const area=on&&t!=="road"&&pts.length>=3?polyArea(pts):(t==="site"&&siteDone?polyArea(U.site.poly):null);
  const card=(id,title,done,sub)=>{const st=t===id&&on?"now":done?"done":"next";return `<div class="fp-task ${st}"><div><b>${title}</b><em>${st==="now"?"なぞり中":st==="done"?"完了":"未"}</em>${st!=="now"?`<button onclick="${done?`flowRedoTrace('${id}')`:`flowTrace('${id}')`}">${done?"直す":"なぞる"}</button>`:""}</div><span>${sub}</span></div>`;};
  const live=on?`<b class="mono">${pts.length}</b> 点・${t==="road"?"ダブルクリックで確定":"最初の点をクリックで閉じる"}`:"";
  return head("図面をなぞって形をつくる","角を順にクリックし、最初の点に戻ると形が閉じます。")+
  `<div class="fp-tasks">
   ${card("site","1. 敷地",siteDone,t==="site"&&on?live:siteDone?`<span class="mono">${polyArea(U.site.poly).toFixed(1)} ㎡</span>`:"敷地境界の角を順にクリック")}
   ${card("block","2. 建物",blkDone,t==="block"&&on?live:blkDone?`${(U.blocks||[]).length} 棟・${esc(U.p.floors||"")}階`:"敷地の内側をなぞると立ち上がります")}
   ${card("road","3. 前面道路",roadDone,t==="road"&&on?live:roadDone?`${U.roads.length} 本`:"道路の中心を2点以上クリック")}
  </div>
  ${t==="block"||blkDone?`<label class="fp-field fp-inline"><span>建物の階数</span><input type="number" min="1" max="60" class="mono" value="${esc(U.p.floors||3)}" onchange="flowSetCase('floors',this.value);(U.blocks||[]).forEach(b=>b.f2=U.p.floors);rebuild()"></label>`:""}
  ${t==="road"?`<label class="fp-field fp-inline"><span>道路の幅員 m</span><input type="number" min="3" max="40" step="0.5" class="mono" value="${numv(U.road.w,6)}" onchange="flowRoadW(this.value)"></label>`:""}
  ${area!=null?`<div class="fp-metric"><div><small>${t==="site"?"敷地面積":"建物の建築面積"}（いま）</small><b class="mono">${area.toFixed(1)} ㎡</b></div></div>`:""}
  ${err}<div class="fp-grow"></div>
  <div class="fp-actions">
   ${on?`<button class="fp-primary" onclick="flowFinishTrace()"${pts.length<(t==="road"?2:3)?" disabled":""}>${t==="road"?"道路を確定":"閉じて確定"} →<small>ダブルクリックでも確定できます</small></button>
   <div class="fp-2"><button class="fp-secondary" onclick="flowUndoPoint()">1点戻す</button><button class="fp-secondary" onclick="flowRestartTrace()">やり直す</button></div>`
   :`<button class="fp-primary" onclick="flowGo(5)"${siteDone?"":" disabled"}>仮設を置く →<small>従来の画面で仮設・重機・検討へ</small></button>
     ${!blkDone&&siteDone?`<button class="fp-secondary" onclick="flowTrace('block')">建物をなぞる</button>`:!roadDone&&siteDone?`<button class="fp-secondary" onclick="flowTrace('road')">前面道路をなぞる</button>`:""}`}
  </div>`;
 }
 return "";
}
function _cropped(){return typeof _underOrig!=="undefined"&&!!_underOrig;}
function renderFlow(force){
 if(!FLOW.on)return;
 // なぞり完了の自動進行：敷地→建物→道路
 if(STEPS[FLOW.step].key==="trace"&&!(U.polyInput&&U.polyInput.on)){
  if(FLOW.trace==="site"&&Array.isArray(U.site.poly)&&U.site.poly.length>=3&&!(U.blocks||[]).length&&FLOW._auto!=="block"){FLOW._auto="block";startTrace("block");}
  else if(FLOW.trace==="block"&&(U.blocks||[]).length&&FLOW._auto!=="road"){FLOW._auto="road";FLOW.trace="road";}
 }
 let bar=$("#flowbar");
 if(!bar){bar=document.createElement("div");bar.id="flowbar";bar.setAttribute("role","banner");document.body.appendChild(bar);}
 const stepHtml=`<div class="fb-brand"><svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 3l10 5.5v11L14 25 4 19.5v-11z M4 8.5L14 14l10-5.5M14 14v11" fill="none" stroke="#7FA6EA" stroke-width="1.6"/></svg><b>BimGen</b><i></i><span>${esc(U.p.name||"新しい案件")}</span></div>
  <nav class="fb-steps" aria-label="作業の手順">${stepper()}</nav>
  <div class="fb-right"><button onclick="saveProjectJSON()">保存</button><button onclick="flowExit()" title="これまでの全機能が使える画面に切り替えます">従来の画面</button></div>`;
 if(bar._h!==stepHtml){bar.innerHTML=stepHtml;bar._h=stepHtml;}
 let p=$("#flowpanel");
 if(!p){p=document.createElement("div");p.id="flowpanel";p.setAttribute("role","region");p.setAttribute("aria-label","今やること");document.body.appendChild(p);}
 const ph=panelHtml();
 // 入力中のフォーカスを奪わない：内容が変わった時だけ書き換え（入力欄の文字は除く）
 const sig=ph.replace(/value="[^"]*"/g,"");
 if(force||p._sig!==sig){
  const ae=document.activeElement,typing=ae&&p.contains(ae)&&/INPUT|TEXTAREA/.test(ae.tagName)&&ae.type!=="range"&&ae.type!=="file";
  if(force||!typing){p.innerHTML=ph;p._sig=sig;}
 }
 const cr=_cropped();if(FLOW._cr!==cr){if(FLOW._cr!==undefined&&STEPS[FLOW.step].key==="draw")fitUnder();FLOW._cr=cr;}
 let h=$("#flowhint");
 if(!h){h=document.createElement("div");h.id="flowhint";h.setAttribute("role","status");document.body.appendChild(h);}
 const ht=hintText();if(h.textContent!==ht)h.textContent=ht;h.style.display=ht?"":"none";
}
window.renderFlow=renderFlow;
// 3D操作・なぞり・切り取りの進み具合をパネルに反映（軽い監視）
setInterval(()=>{
 if(!FLOW.on)return;
 const pi=U.polyInput||{},c=U.under&&U.under._crop;
 const s=[FLOW.step,FLOW.trace,pi.on?1:0,(pi.pts||[]).length,(U.site.poly||[]).length,(U.blocks||[]).length,(U.roads||[]).length,c?(c.on?1:0)+(c.a?1:0):"-",!!(U.under&&U.under.tex),U.under&&U.under.page,U.moveLayers?1:0,_cropped()?1:0].join("|");
 if(s!==FLOW.sig){FLOW.sig=s;renderFlow(false);}
},250);
// Esc：なぞり・切り取り・2点選択の取り消し
addEventListener("keydown",(e)=>{
 if(!FLOW.on||e.key!=="Escape")return;
 const ae=document.activeElement;if(ae&&/INPUT|SELECT|TEXTAREA/.test(ae.tagName))return;
 if(STEPS[FLOW.step].key==="align"&&FLOW.align.pts.length){FLOW.align.pts.pop();drawMarkers();renderFlow(true);}
 if(U.under&&U.under._crop&&U.under._crop.on){U.under._crop=null;rebuild();renderFlow(true);}
});
})();
