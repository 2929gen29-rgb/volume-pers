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
const FLOW={on:false,step:0,busy:false,err:"",align:{pts:[]},trace:"site",sig:"",src:"",cal:{on:false,pts:[],done:false,unit:"mm"}};
window.FLOW=FLOW;FLOW.sub={};
const $=(s)=>document.querySelector(s);
const esc=(s)=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const isSimple=()=>document.body.classList.contains("simple");
const landPhone=()=>{try{return matchMedia("(pointer:coarse) and (orientation:landscape) and (max-height:520px)").matches;}catch(e){return false;}};
const isNarrow=()=>!landPhone()&&(isSimple()||innerWidth<=820); // スマホ横向きは左パネル（PCと同じ並び）
const SIDE=()=>isNarrow()?"下":"左";

/* ───────── 入口・出口 ───────── */
function flowStart(step){
 FLOW.on=true;FLOW.step=step||0;FLOW.err="";FLOW.allowOld=false;FLOW.allowOldTemp=false;FLOW.allowOldCheck=false;FLOW.sub=FLOW.sub||{};FLOW.align={pts:[]};FLOW.trace="site";FLOW.src="";FLOW.cal={on:false,pts:[],done:false,unit:"mm"};
 const target=scaleStep(FLOW.step);
 if(target!==FLOW.step)FLOW.sub[STEPS[target].key]="main";
 FLOW.step=target;FLOW._auto="";
 document.body.classList.add("flow");
 if(typeof setLeftPanelCollapsed==="function")setLeftPanelCollapsed(true);
 enterStep(FLOW.step);
 return true;
}
function flowExit(toTab){
 FLOW.allowOld=true; // 自分で「従来の画面」を選んだ：戻るボタンを押すまで従来の画面のまま
 if(FLOW.pending&&typeof window.flowPinOK==="function")window.flowPinOK();
 FLOW.on=false;$("#bg-dock")?.remove();clearMarkers();clearPin();endToolDrag();document.body.classList.remove("flow-touch");{const ch=$("#flowviewchip");if(ch)ch.remove();}
 document.body.classList.remove("flow");
 if(U.polyInput&&U.polyInput.on){U.polyInput.on=false;U.polyInput.pts=[];U.polyInput.target=null;}
 if(U.under&&U.under._crop)U.under._crop=null;
 if(U.photo)U.photo.show=true;
 if(toTab==="仮設"){U.tabGroup="3";U.tab="仮設";}
 if(toTab==="検討"){U.tabGroup="4";U.tab="検討";}
 clearCal();
 if(typeof setLeftPanelCollapsed==="function"&&isSimple()){}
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
 if(typeof closeStart==="function")closeStart();
 if(typeof newBlank==="function")newBlank();
 U.p.name="";U.p.addr="";
 FLOW.sub={};FLOW._auto="";
 flowStart(0);
};

/* ───────── ステップ切替 ───────── */
function goStep(i){
 if(!FLOW.on)return;
 if(FLOW.pending&&typeof window.flowPinOK==="function")window.flowPinOK();
 i=Math.max(0,Math.min(STEPS.length-1,i));
 if(FLOW.busy||i===FLOW.step||!canLeaveTrace())return;
 const target=scaleStep(i);
 if(target!==i){
  leaveStep(FLOW.step);FLOW.step=target;FLOW.sub[STEPS[target].key]="main";
  FLOW.err=target===2?"先に寸法合わせをしてください。":"図面と地図を２点で合わせてください。";
  enterStep(target);if(target===2)startCal();renderFlow(true);return;
 }
 leaveStep(FLOW.step);
 FLOW.step=i;FLOW.err="";
 enterStep(i);
}
window.flowGo=goStep;
function leaveStep(i){
 const k=STEPS[i].key;
 if(k==="draw"){if(U.under&&U.under._crop)U.under._crop=null;FLOW.cal.on=false;clearCal();}
 if(k==="temp"||k==="check"){U.sel=null;}
 if(k==="align"){FLOW.align={pts:[]};clearMarkers();}
 if(k==="map")clearPin();
 if(k==="trace"&&U.polyInput&&U.polyInput.on){U.polyInput.on=false;U.polyInput.pts=[];U.polyInput.target=null;}
}
function enterStep(i){
 const k=STEPS[i].key;
 FLOW.view=i>=5?"bird":"top";
 U.moveLayers=false;U.sel=null;U.auto=false;
 if(k==="case"){}
 if(k==="map"){if(U.photo)U.photo.show=true;topView(U.photo&&U.photo.tex?{x:0,z:0,w:180}:null);drawPin();}
 if(k==="draw"){
  FLOW.cal.on=false;
  // 切り取り中は地図を隠して図面だけを平らに見る
  if(U.photo)U.photo.show=false;
  if(U.under&&U.under.tex){U.under.show=true;U.under.opacity=1;fitUnder();}
 }
 if(k==="align"){
  if(U.photo)U.photo.show=true;
  if(U.under&&U.under.tex){U.under.show=true;U.under.opacity=.7;U.under.lock=false;}
  FLOW.align={pts:[]};clearMarkers();fitUnder(1.6);
 }
 if(k==="temp"){
  if(U.photo)U.photo.show=true;
  if(U.under&&U.under.tex)U.under.opacity=Math.min(numv(U.under.opacity,.5),.45);
  if(!U.tw.mode||U.tw.mode==="plan")U.tw.mode="build";   // 完成フェーズでは仮設を置けないため施工中へ
  if(touchUI())flowView("top");else if(typeof view==="function")view("bird",{duration:500});
 }
 if(k==="check"){
  if(U.photo)U.photo.show=true;
  if(U.under&&U.under.tex)U.under.opacity=Math.min(numv(U.under.opacity,.5),.45);
  FLOW.ckf=FLOW.ckf||"todo";
  if(typeof view==="function")view("bird",{duration:500});
 }
 if(k==="trace"){
  if(U.photo)U.photo.show=true;
  if(U.under&&U.under.tex){U.under.lock=true;U.under.opacity=Math.min(numv(U.under.opacity,.7),.75);}
  if(subOf("trace")!=="main"){FLOW.trace="site";}
  else if(U.site.active===false||!siteArea()){FLOW.trace="site";startTrace("site");}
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
  if(isNarrow()){const sh=($("#flowpanel")&&$("#flowpanel").getBoundingClientRect().height)||H*.5;ctrl.cx=c.x;ctrl.cz=c.z+(sh/2-26)*mpp;ctrl.r=Math.max(40,c.w*1.15*H/Math.max(200,H-sh-52));}
  else{const pw=($("#flowpanel")&&$("#flowpanel").getBoundingClientRect().width)||400;ctrl.cx=c.x-(W>500?pw/2:0)*mpp;ctrl.cz=c.z-30*mpp;}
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
 if(k==="draw"&&FLOW.cal.on&&FLOW.cal.pts.length<2){
  const gp=groundPoint(e);FLOW.cal.pts.push({x:gp.x,z:gp.z});drawCal();renderFlow(true);
  if(FLOW.cal.pts.length===2)setTimeout(()=>{const i=document.getElementById("flow-cal-len");if(i)i.focus();},60);
  return true;
 }
 if(k==="align"&&!U.moveLayers&&FLOW.align.pts.length<4){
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
  if(Math.hypot(sx-e.clientX,sy-e.clientY)<=(e.pointerType==="touch"?28:14)){finishTrace();return true;}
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
 u.scaleOK=true;u.referenceM=null;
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

/* ───────── 寸法合わせ（写真・地図なしの図面は必須） ───────── */
function needCal(){return !!U.under?.tex&&(!(U.under.raw||U.under.sourcePDF)||!U.photo?.tex);}
function scaleStep(i){
 if(i<3||!needsScale())return i;
 return needCal()?2:3;
}
function resetCalibration(){
 FLOW.align={pts:[]};FLOW.cal={on:false,pts:[],done:false,unit:FLOW.cal.unit||"mm"};
 clearCal();clearMarkers();
}
function startCal(){U.under.scaleOK=false;U.under.referenceM=null;FLOW.cal.on=true;FLOW.cal.pts=[];clearCal();if(U.under&&U.under._crop)U.under._crop=null;renderFlow(true);}
let _cal=null;
function clearCal(){if(_cal){scene.remove(_cal);_cal.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});_cal=null;}}
function drawCal(){
 clearCal();_cal=new THREE.Group();
 const mat=new THREE.MeshBasicMaterial({color:0xD9641E,depthTest:false,transparent:true});
 FLOW.cal.pts.forEach(p=>{const d=new THREE.Mesh(new THREE.CircleGeometry(.35,20),mat.clone());d.rotation.x=-Math.PI/2;d.position.set(p.x,.45,p.z);d.renderOrder=22;_cal.add(d);});
 if(FLOW.cal.pts.length===2){const [a,b]=FLOW.cal.pts;const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a.x,.45,a.z),new THREE.Vector3(b.x,.45,b.z)]);
  const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xD9641E,depthTest:false,transparent:true}));l.renderOrder=22;_cal.add(l);}
 scene.add(_cal);
}
window.flowCalStart=startCal;
window.flowCalUnit=(u)=>{FLOW.cal.unit=u;renderFlow(true);};
window.flowCalApply=()=>{
 const inp=document.getElementById("flow-cal-len");const raw=inp?+String(inp.value).replace(/[,，]/g,""):NaN;
 if(FLOW.cal.pts.length<2){FLOW.err="寸法線の両端を2点クリックしてください。";renderFlow(true);return;}
 if(!Number.isFinite(raw)||raw<=0){FLOW.err="図面に書かれている寸法の数値を入れてください。";renderFlow(true);return;}
 const real=FLOW.cal.unit==="mm"?raw/1000:raw;
 const [a,b]=FLOW.cal.pts,px=Math.hypot(b.x-a.x,b.z-a.z);
 if(px<0.05){FLOW.err="2点が近すぎます。寸法線の両端をクリックしてください。";FLOW.cal.pts=[];clearCal();renderFlow(true);return;}
 if(typeof snapshot==="function")snapshot("flow.cal");
 const k=real/px,u=U.under;
 const width=+(posv(u.width,40)*k).toFixed(3);
 if(!Number.isFinite(width)||width<=0){FLOW.err="寸法の数値と単位を確認してください。";renderFlow(true);return;}
 u.width=width;
 u.scaleOK=true;u.referenceM=real;
 FLOW.cal={on:false,pts:[],done:true,unit:FLOW.cal.unit,real,k};FLOW.err="";clearCal();
 rebuild();fitUnder();renderFlow(true);
};

/* ───────── 仮設：道具箱からミニカーを出すように置く ───────── */
const TOOLS=[
 {k:"fence",label:"仮囲い",sub:"敷地に沿って",c:"#8C98A8",ic:"M3 17V8l2-1 2 1v9M9 17V8l2-1 2 1v9M15 17V8l2-1 2 1v9M2 12h19"},
 {k:"asagao",label:"朝顔",sub:"防護棚・高さ指定",c:"#6E7C8C",ic:"M4 20V6M4 9l14-4v3L4 12M8 8v2.5M12 7v2.5M16 6v2.5"},
 {k:"towercrane",label:"タワークレーン",sub:"自立ポール",c:"#D9641E",ic:"M8 21V4M3 6h16M8 4l10 2M8 8l-3-2M12 6v3"},
 {k:"lsev",label:"ロングスパンEV",sub:"荷揚げ",c:"#4A7CC9",ic:"M7 3v18M15 3v18M7 8h8M7 13h8M7 18h8"},
 {k:"komalift",label:"コマリフト",sub:"小型荷揚げ",c:"#4A7CC9",ic:"M9 21V6M9 6h8l-2 3h-6M9 14h6"},
 {k:"rough",label:"ラフター",sub:"25t級",c:"#E8B820",ic:"M2 17h12l2-3h4v3M5 17v1.5M15 17v1.5M10 14L19 4"},
 {k:"mixer",label:"ミキサー車",sub:"8t",c:"#5A7FAE",ic:"M2 16h13V9h3l3 3v4M5 18a2 2 0 100-4 2 2 0 000 4zM17 18a2 2 0 100-4 2 2 0 000 4zM4 9l9-2v6l-9 1z"},
 {k:"pump",label:"ポンプ車",sub:"4t",c:"#7B8C9E",ic:"M2 16h12V10h4l3 3v3M5 18a2 2 0 100-4 2 2 0 000 4zM16 18a2 2 0 100-4 2 2 0 000 4zM6 10l6-6 6 2"},
 {k:"truck",label:"トラック",sub:"4t",c:"#9AA2AF",ic:"M2 16h12V8H2zM14 11h4l3 3v2h-7M5 18a2 2 0 100-4 2 2 0 000 4zM17 18a2 2 0 100-4 2 2 0 000 4z"},
 {k:"backhoe",label:"バックホウ",sub:"0.45㎥級",c:"#E0A23A",ic:"M3 17h10v-4H6l-1-3H3zM13 13l4-7 4 4-2 3M5 19h7"},
 {k:"stage",label:"乗入れ構台",sub:"",c:"#7E8A99",ic:"M3 10h18M3 14h18M6 10v9M18 10v9M12 10v9"},
 {k:"safepath",label:"安全通路",sub:"コーン＋バー",c:"#E06A3A",ic:"M5 19l2-9h2l2 9M15 19l2-9h2l2 9M4 13h18"},
 {k:"guard",label:"警備員",sub:"",c:"#3A5BA0",ic:"M12 7a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM8 21v-6l-2-1 2-5h8l2 5-2 1v6M10 21v-4h4v4"},
];
function placeTool(k,x,z){
 if(!FLOW.on)return;
 if(k==="fence"){
  if(typeof snapshot==="function")snapshot("flow.fence");
  U.tw.fence=true;
  if(Array.isArray(U.site.poly)&&U.site.poly.length>2&&typeof fenceFromSite==="function"){try{fenceFromSite();}catch(e){}}
  U.sel="fence";rebuild();renderFlow(true);return;
 }
 if(!U.tw.mode||U.tw.mode==="plan")U.tw.mode="build";
 const n=(U.cobj||[]).length;
 if(k==="towercrane"&&typeof addTowerCrane==="function")addTowerCrane("JCL015_H");else addCO(k);
 if((U.cobj||[]).length>n){
  const i=U.cobj.length-1,c=U.cobj[i];
  if(x!=null&&z!=null){c.x=+x.toFixed(2);c.z=+z.toFixed(2);}
  else{const gp=centerGround();if(gp){c.x=+gp.x.toFixed(2);c.z=+gp.z.toFixed(2);}else{c.x=+numv(ctrl.cx,c.x).toFixed(2);c.z=+numv(ctrl.cz,c.z).toFixed(2);}}
  if(c.type==="asagao"&&x!=null)snapAsagao(i);
  if(x==null&&touchUI()){U.sel="co:"+i;try{_camTween=null;}catch(e){}rebuild();startPending(i);return;}
  U.sel="co:"+i;
  try{_camTween=null;}catch(e){}
  rebuild();
 }
 renderFlow(true);
}
window.flowPlaceTool=placeTool;
/* ───────── v72 スマホ（タッチ）の置くモード ───────── */
function touchUI(){try{return isNarrow()||matchMedia("(pointer:coarse)").matches;}catch(e){return isNarrow();}}
window.flowTouchUI=touchUI;
// 3Dが見えている範囲（上のバー・パネルを除く）
function viewRect(){
 const cv=renderer.domElement.getBoundingClientRect();let top=cv.top,bottom=cv.bottom,left=cv.left,right=cv.right;
 const fb=$("#flowbar");if(fb&&getComputedStyle(fb).display!=="none")top=Math.max(top,fb.getBoundingClientRect().bottom);
 const p=$("#flowpanel");if(p&&getComputedStyle(p).display!=="none"){const r=p.getBoundingClientRect();
  if(r.width>=cv.width*.9)bottom=Math.min(bottom,r.top);else if(r.left<=cv.left+4)left=Math.max(left,r.right);else right=Math.min(right,r.left);}
 return {top,bottom,left,right,cx:(left+right)/2,cy:(top+bottom)/2};
}
function centerGround(){try{const v=viewRect();const gp=groundPoint({clientX:v.cx,clientY:v.cy});return gp&&isFinite(gp.x)?gp:null;}catch(e){return null;}}
window.flowCenterGround=centerGround;
function pinEl(){let p=$("#flowpin");if(!p){p=document.createElement("div");p.id="flowpin";p.setAttribute("aria-hidden","true");p.innerHTML="<i></i><b></b>";document.body.appendChild(p);}return p;}
function updPin(){
 const P=FLOW.pending;if(!P)return;const v=viewRect(),pin=pinEl();pin.style.left=v.cx+"px";pin.style.top=v.cy+"px";
 const c=U.cobj[P.i],gp=centerGround();if(!c||!gp)return;c.x=+gp.x.toFixed(2);c.z=+gp.z.toFixed(2);
 const g=(typeof dragMap==="object"&&dragMap)?dragMap["co:"+P.i]:null;
 if(g){g.position.x=c.x;g.position.z=c.z;delete dragMap["co:"+P.i];P.g=g;}else if(P.g){P.g.position.x=c.x;P.g.position.z=c.z;}
}
function pinLoop(){if(!FLOW.pending)return;updPin();requestAnimationFrame(pinLoop);}
function startPending(i){
 const p=$("#flowpanel");FLOW.pending={i,sh:p?p.style.getPropertyValue("--fsh"):""};
 document.body.classList.add("flow-pin");
 if(p&&isNarrow())p.style.setProperty("--fsh","214px");
 renderFlow(true);setTimeout(()=>{updPin();pinLoop();},40);
}
function endPending(){const P=FLOW.pending;FLOW.pending=null;document.body.classList.remove("flow-pin");const p=$("#flowpanel");if(p&&isNarrow())p.style.setProperty("--fsh",P&&P.sh?P.sh:"50vh");return P;}
window.flowPinOK=()=>{if(!FLOW.pending)return;updPin();const P=endPending();const c=U.cobj[P.i];if(c&&c.type==="asagao")snapAsagao(P.i);U.sel="co:"+P.i;rebuild();renderFlow(true);};
window.flowPinCancel=()=>{if(!FLOW.pending)return;const P=endPending();U.cobj.splice(P.i,1);U.sel=null;rebuild();renderFlow(true);};
window.flowPinRot=(d)=>{const P=FLOW.pending;if(!P)return;const c=U.cobj[P.i];c.ry=((numv(c.ry,0)+d)%360+360)%360;P.g=null;rebuild();updPin();};
// 真上（北が上）／立体 の切替
window.flowView=(m)=>{
 FLOW.view=m;
 if(m==="top"){
  const pts=[...(U.site.poly||[]),...U.blocks.flatMap(b=>BimProject.blockRing(b))];
  const x=numv(U.site.dx,0),z=numv(U.site.dz,0);
  if(FLOW.step<4&&U.under.tex)fitUnder(1.25);
  else if(pts.length){
   const xs=pts.map(p=>p.x),zs=pts.map(p=>p.z),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...zs),d=Math.max(...zs);
   const aspect=Math.max(.25,(innerWidth-(isNarrow()?0:480))/innerHeight);
   topView({x:x+(a+b)/2,z:z+(c+d)/2,w:Math.max((b-a)/aspect,d-c,15)*1.5});
  }else topView({x,z,w:Math.max(posv(U.site.w,25),posv(U.site.d,20))*1.9});
 }
 else if(typeof view==="function")view("bird",{duration:450});
 renderViewChip();renderDock();
};
function renderViewChip(){
 let el=$("#flowviewchip");const show=FLOW.on&&touchUI()&&["temp","check"].includes(STEPS[FLOW.step].key)&&!FLOW.pending;
 if(!show){if(el)el.remove();return;}
 if(!el){el=document.createElement("div");el.id="flowviewchip";el.setAttribute("role","group");el.setAttribute("aria-label","視点");document.body.appendChild(el);}
 const m=FLOW.view||"top";el.innerHTML=`<button class="${m==="top"?"on":""}" onclick="flowView('top')">真上</button><button class="${m!=="top"?"on":""}" onclick="flowView('bird')">立体</button>`;
}
/* ───────── 朝顔（防護棚）：いちばん近い外壁の面に付ける ───────── */
function bldgFaces(){
 const out=[],sdx=numv(U.site.dx,0),sdz=numv(U.site.dz,0);
 (U.blocks||[]).forEach(b=>{
  let pts;if(b.shape==="poly"&&Array.isArray(b.poly)&&b.poly.length>=3)pts=rotPts(b.poly,b.ry);
  else{const w=posv(b.w,10)/2,d=posv(b.d,10)/2;pts=rotPts([{x:-w,z:-d},{x:w,z:-d},{x:w,z:d},{x:-w,z:d}],b.ry);}
  const ox=sdx+numv(b.dx,0),oz=sdz+numv(b.dz,0),P=pts.map(p=>({x:p.x+ox,z:p.z+oz}));
  const cx=P.reduce((a,p)=>a+p.x,0)/P.length,cz=P.reduce((a,p)=>a+p.z,0)/P.length;
  for(let i=0;i<P.length;i++){const a=P[i],q=P[(i+1)%P.length],L=Math.hypot(q.x-a.x,q.z-a.z);if(L<.5)continue;
   let nx=(q.z-a.z)/L,nz=-(q.x-a.x)/L;const mx=(a.x+q.x)/2,mz=(a.z+q.z)/2;if((mx-cx)*nx+(mz-cz)*nz<0){nx=-nx;nz=-nz;}
   out.push({a,b:q,L,nx,nz,mx,mz});}
 });
 return out;
}
const SCAFF_OFF=1.2; // 外壁→足場の外面（目安）
window.snapAsagao=(i)=>{
 const c=U.cobj[i];if(!c)return false;const F=bldgFaces();if(!F.length)return false;
 const px=numv(c.x,0),pz=numv(c.z,0);let best=null,bd=Infinity;
 F.forEach(f=>{const vx=f.b.x-f.a.x,vz=f.b.z-f.a.z;let t=((px-f.a.x)*vx+(pz-f.a.z)*vz)/(f.L*f.L);t=Math.max(0,Math.min(1,t));const d=Math.hypot(f.a.x+vx*t-px,f.a.z+vz*t-pz);if(d<bd){bd=d;best=f;}});
 if(!best)return false;
 c.x=+(best.mx+best.nx*SCAFF_OFF).toFixed(2);c.z=+(best.mz+best.nz*SCAFF_OFF).toFixed(2);
 c.ry=+(Math.atan2(best.nx,best.nz)*180/Math.PI).toFixed(1);c.w=+(best.L+SCAFF_OFF*2).toFixed(1);
 return true;
};
window.cobjAfterDrag=(i)=>{const c=U.cobj&&U.cobj[i];if(c&&c.type==="asagao"){snapAsagao(i);rebuild();if(FLOW.on)renderFlow(true);}};
window.flowAsagaoNext=(i)=>{const c=U.cobj[i];if(!c)return;if(typeof snapshot==="function")snapshot();const n=JSON.parse(JSON.stringify(c));n.elev=+(numv(c.elev,5)+10).toFixed(1);U.cobj.push(n);U.sel="co:"+(U.cobj.length-1);rebuild();renderFlow(true);};
window.flowElevView=(i)=>{
 const c=U.cobj[i];if(!c)return;const ry=numv(c.ry,0)*Math.PI/180,nx=Math.sin(ry),nz=Math.cos(ry);
 const to={cx:numv(c.x,0),cz:numv(c.z,0),ty:numv(c.elev,5),r:Math.max(28,numv(c.w,12)*1.5),theta:Math.atan2(nz,nx),phi:1.4};
 FLOW.view="bird";renderViewChip();
 if(typeof cameraTween==="function")cameraTween(to,500);else Object.assign(ctrl,to);
};
/* 防護棚の判定（要綱 第28 の数値で目安判定） */
function asagaoChecks(){
 const out=[],m=U.tw.mode;if(!(m==="steel"||m==="build"))return out;
 const H=posv(U.p.height,0);if(!H)return out;
 const fl=Math.max(1,Math.round(posv(U.p.floors,10))),fh=H/fl,work=Math.min(H,Math.max(1,Math.round(numv(U.tw.step,fl)))*fh);
 const A=(U.cobj||[]).map((c,i)=>({c,i})).filter(({c})=>c&&c.type==="asagao"&&cobjVisibleInPhase(c,m));
 const need=work>=20?2:work>=10?1:0;
 if(need>0||A.length){
  const lv=A.length>=need?"ok":"warn";
  out.push({cat:"落下物",label:"防護棚（朝顔）の段数",val:`${A.length}段 / 必要 ${need}段（作業高さ 約${work.toFixed(0)}m）`,lv,note:lv==="ok"?"段数は目安を満たしています":"隣家・道路が水平5m以内（またはふ角75度超）なら、地上10m以上で1段以上・20m以上で2段以上（公衆災害防止対策要綱 第28）",ref:A[0]?"co:"+A[0].i:null});
  const below=A.map(({c})=>numv(c.elev,0)).filter(e=>e<=work);
  if(need>0&&A.length&&(!below.length||work-Math.max(...below)>10))out.push({cat:"落下物",label:"防護棚の位置",val:`作業高さ ${work.toFixed(0)}m・すぐ下の棚 ${below.length?Math.max(...below).toFixed(1)+"m":"なし"}`,lv:"warn",note:"最下段は作業箇所の下10m以内に（要綱 第28）→上にもう1段",ref:"co:"+A[0].i});
 }
 A.forEach(({c,i})=>{const d=numv(c.d,2),a=numv(c.ang,20);
  if(d<2-1e-6||a<20-1e-6)out.push({cat:"落下物",label:`朝顔 ${numv(c.elev,0).toFixed(1)}m`,val:`出幅 ${d.toFixed(1)}m・角度 ${a.toFixed(0)}°`,lv:"ng",note:"出幅2m以上・水平面との角度20度以上（要綱 第28）",ref:"co:"+i});});
 return out;
}
window.asagaoChecks=asagaoChecks;
// ドラッグ＆ドロップ（PCはマウス、スマホは指）：カードを3D画面へ持っていって離すと、その地面に置く
let _td=null;
function endToolDrag(){if(_td){if(_td.ghost)_td.ghost.remove();_td=null;}document.body.classList.remove("flow-dragging");}
document.addEventListener("click",(e)=>{
 if(!FLOW.on||!touchUI())return;const card=e.target.closest&&e.target.closest(".tb-item");if(!card)return;
 e.preventDefault();if(FLOW.pending)return;placeTool(card.dataset.k);
},true);
document.addEventListener("pointerdown",(e)=>{
 if(!FLOW.on||touchUI())return;const card=e.target.closest&&e.target.closest(".tb-item");if(!card)return;
 e.preventDefault();
 _td={k:card.dataset.k,x0:e.clientX,y0:e.clientY,drag:false,ghost:null,card,pid:e.pointerId};
 try{card.releasePointerCapture&&card.releasePointerCapture(e.pointerId);}catch(_){}
},true);
document.addEventListener("pointermove",(e)=>{
 if(!_td||e.pointerId!==_td.pid)return;
 if(!_td.drag&&Math.hypot(e.clientX-_td.x0,e.clientY-_td.y0)>8){
  _td.drag=true;document.body.classList.add("flow-dragging");
  const g=document.createElement("div");g.className="tb-ghost";g.innerHTML=_td.card.querySelector(".tb-pic").outerHTML+`<span>${esc(_td.card.dataset.label)}</span>`;document.body.appendChild(g);_td.ghost=g;
 }
 if(_td.drag){_td.ghost.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;
  const over=document.elementFromPoint(e.clientX,e.clientY);_td.ghost.classList.toggle("ok",over===renderer.domElement);}
},true);
document.addEventListener("pointerup",(e)=>{
 if(!_td||e.pointerId!==_td.pid)return;
 const t=_td;
 if(t.drag){
  const over=document.elementFromPoint(e.clientX,e.clientY);
  if(t.ghost)t.ghost.style.display="none";
  if(over===renderer.domElement){const gp=groundPoint(e);placeTool(t.k,gp.x,gp.z);}
 }else placeTool(t.k);   // タップ／クリック：いま見ている場所の中央に置く
 endToolDrag();
},true);
document.addEventListener("pointercancel",endToolDrag,true);
function reachLine(c,rc){
 const f=x=>(+x).toFixed(1);
 if(c.type==="backhoe")return `今の作業半径 <b>${f(rc.reach)} m</b>　最大 ${rc.max!=null?f(rc.max):"-"} m（目安）`;
 return `今の作業半径 <b>${f(rc.reach)} m</b>・先端高さ ${f(rc.height)} m　<span>最大半径 ${rc.max!=null?f(rc.max):"-"} m</span>`;
}
window.flowParam=(key,v,el)=>{
 const i=selCoIndex();if(i<0)return;
 if(key==="h"&&typeof setCOHeight==="function")setCOHeight(i,v);else if(typeof setCOParam==="function")setCOParam(i,key,v);
 const o=el&&el.parentElement&&el.parentElement.querySelector("output");if(o){const st=+el.step;o.textContent=(+v).toFixed(st<1?1:0)+(/^(h|elev|w|d)$/.test(key)?" m":/Ry|Ang|^ang$/.test(key)?"°":"%");}
 const c=U.cobj&&U.cobj[i];
 const rc=c&&typeof cobjReach==="function"?cobjReach(c):null,re=document.getElementById("fpReach");if(rc&&re)re.innerHTML=reachLine(c,rc);
 const le=document.getElementById("fpLen");if(le&&rc&&c.type==="rough")le.textContent=`（${rc.len.toFixed(1)}m）`;
};
window.flowPhase=(m)=>{
 if(m==="plan"&&(U.cobj||[]).length)FLOW.err="";
 if(typeof setMode==="function")setMode(m);else{U.tw.mode=m;rebuild();}
 setTimeout(()=>renderFlow(true),50);setTimeout(()=>renderFlow(true),420); // 工程の切替アニメ後にもう一度
};
window.flowOldTemp=()=>{FLOW.allowOldTemp=true;flowExit("仮設");};
window.flowNudge=(f,a)=>{if(typeof inspectorNudge==="function")inspectorNudge(f,a);renderFlow(true);};
window.flowSize=(key)=>{const i=selCoIndex();if(i>=0&&typeof setCOSize==="function")setCOSize(i,key);renderFlow(true);};
window.flowDup=()=>{if(typeof duplicateSel==="function")duplicateSel();renderFlow(true);};
window.flowDel=()=>{if(typeof deleteSel==="function")deleteSel();U.sel=null;rebuild();renderFlow(true);};
window.flowDeselect=()=>{U.sel=null;rebuild();renderFlow(true);};
function selCoIndex(){const k=U.sel||"";return k.startsWith("co:")?+k.slice(3):-1;}

/* ───────── なぞる ───────── */
function startTrace(target){
 FLOW.trace=target;
 if(U.polyInput&&U.polyInput.on&&U.polyInput.target===(target==="block"?null:target))return;
 if(U.polyInput?.on&&!canLeaveTrace()){FLOW.trace=U.polyInput.target||"block";return false;}
 if(U.polyInput?.on)U.polyInput.on=false;
 startDraw(target);
 FLOW.view="top";fitUnder(1.3);
 if(typeof setLeftPanelCollapsed==="function")setLeftPanelCollapsed(true);
}
function finishTrace(){renderer.domElement.dispatchEvent(new MouseEvent("dblclick",{bubbles:true}));renderFlow(true);}
window.flowTrace=t=>{startTrace(t);renderFlow(true);};window.flowFinishTrace=finishTrace;
window.flowRestartTrace=()=>{if(U.polyInput&&U.polyInput.on){U.polyInput.pts=[];rebuild();renderFlow(true);}};
window.flowUndoPoint=()=>{if(U.polyInput&&U.polyInput.on&&U.polyInput.pts.length){U.polyInput.pts.pop();rebuild();renderFlow(true);}};
window.flowRedoTrace=t=>{
 if(startTrace(t)===false)return;
 if(t==="block"||t==="road")U.polyInput.replaceIndex=(t==="block"?U.blocks:U.roads).length-1;
 renderFlow(true);
};
const polyArea=BimProject.polygonArea;

/* ───────── 各ステップの操作 ───────── */
window.flowSetCase=(k,v)=>{
 if(k==="floors"){
  const old=Number(U.p.floors),n=Math.max(1,Math.min(60,Math.round(+v||1)));
  if(n===old)return;
  snapshot("p.floors");U.p.floors=n;
  for(const b of U.blocks)if(+b.f2===old&&+b.f1<=n)b.f2=n;
  rebuild();renderFlow(true);return;
 }
 U.p[k]=v;scheduleDraft();
 const title=$("#flowbar .fb-brand span");if(k==="name"&&title)title.textContent=v||"新しい案件";
};
window.flowFindMap=async()=>{
 if(!(U.p.addr||"").trim()){FLOW.err="建物の住所を入れてください。分からなければ「PDF・画像から始める」で進めます。";renderFlow(true);return;}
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
 if(!file||FLOW.busy)return;
 FLOW.busy=true;FLOW.err="";renderFlow(true);
 try{
  if(!await loadUnderFile(file,true))return;
  FLOW.src=U.under.raw?"pdf":"photo";resetCalibration();
  U.moveLayers=false;U.sel=null;if(typeof renderSelCard==="function")renderSelCard(true);
  U.under.show=true;U.under.opacity=1;if(U.photo)U.photo.show=false;
  fitUnder();rebuild();
  if(U.under.pages<=1)startCrop();
 }catch(err){FLOW.err="図面を読み込めませんでした（"+(err&&err.message||err)+"）";}
 finally{FLOW.busy=false;renderFlow(true);}
};
window.flowSelectPdfPage=async(n)=>{
 if(FLOW.busy||Number(n)===U.under.page)return;
 FLOW.busy=true;FLOW.err="";renderFlow(true);
 try{
  if(!await setPage(n)){FLOW.err="ページを選択できません。ページ番号を確認してください。";return;}
  resetCalibration();U.moveLayers=false;U.sel=null;
  if(typeof renderSelCard==="function")renderSelCard(true);
  fitUnder();rebuild();
 }finally{FLOW.busy=false;renderFlow(true);}
};
function startCrop(){if(typeof startUnderCrop==="function"){startUnderCrop();U.moveLayers=false;}renderFlow(true);}
window.flowCrop=startCrop;
window.flowRecrop=()=>{if(typeof restoreUnder==="function")restoreUnder();startCrop();fitUnder();};
window.flowAlignReset=()=>{
 if(FLOW.align.result&&typeof undo==="function"&&FLOW.align.pts.length===4){undo();}
 FLOW.align={pts:[]};clearMarkers();FLOW.err="";renderFlow(true);
};
window.flowAlignManual=()=>{U.under.lock=false;U.moveLayers=true;U.sel="under";rebuild();renderFlow(true);};
window.flowAlignDone=()=>{if(needsScale()){FLOW.err="２点で合わせるか、寸法を指定してください。";renderFlow(true);return;}U.under.lock=true;U.moveLayers=false;U.sel=null;goStep(4);};
window.flowOpacity=(v)=>{U.under.opacity=+v;rebuild();const o=$("#flow-op");if(o)o.textContent=Math.round(v*100)+"%";};
window.flowRoadW=v=>{
 const w=BimProject.roadWidth(v);snapshot("road.width");
 U.road.w=w;const last=U.roads[U.roads.length-1];
 if(last&&FLOW.trace==="road"&&(!U.polyInput.on||U.polyInput.replaceIndex!=null))last.w=w;
 rebuild();renderFlow(true);
};

/* ───────── 描画 ───────── */
/* Workbench: status and tools stay outside the form so input focus is preserved. */
function areaCompare(){
 const m=projectMetrics();
 const value=n=>n>0?n.toLocaleString("ja-JP",{minimumFractionDigits:1,maximumFractionDigits:1}):"—";
 return `<section class="bg-areas" aria-label="面積の比較">
 <header><b>面積の確認</b><span>㎡</span></header>
 <table><thead><tr><th>項目</th><th>図形</th><th>入力</th><th>採用</th></tr></thead>
 <tbody>${m.metrics.map(r=>`<tr class="${Math.abs(r.delta)>=.1?"diff":""}"><th scope="row">${r.label}</th><td>${value(r.model)}</td><td>${value(r.input)}</td><td>${value(r.value)}</td></tr>`).join("")}</tbody></table>
 <footer><span>建蔽率 <b>${ratioValue(m.bcr)}</b></span><span>容積率 <b>${ratioValue(m.far)}</b></span></footer>
 ${m.geometry.overlap>.01?`<p>階ごとの重複 ${value(m.geometry.overlap)}㎡ を図形の延床から除外</p>`:""}
 <button type="button" onclick="flowGoSub(0,'area')">入力値を確認・変更する →</button></section>`;
}
window.flowAreaCompare=areaCompare;
window.refreshDraftLabel=()=>{
 const label=$("#bg-draft");if(!label||typeof drafts==="undefined")return;
 const {status,time}=drafts.state();
 label.dataset.status=status;
 label.textContent=({saved:"端末に退避 "+new Date(time).toLocaleTimeString("ja-JP",{hour:"2-digit",minute:"2-digit"}),error:"退避失敗・要保存",pending:"退避待ち",demo:"デモ",idle:"未編集",off:"退避オフ"})[status];
};
function traceMetrics(pts,road){
 const {length,last,area}=BimProject.traceStats(pts);
 const valid=road||pts.length<3||BimProject.validRing(pts);
 return `<div class="bg-live" aria-live="polite"><div>直前の辺<b>${pts.length<2?"—":last.toFixed(2)+" m"}</b></div><div>${road?"延長":"面積（仮）"}<b>${road?length.toFixed(2)+" m":!valid?"要修正":pts.length<3?"—":area.toFixed(1)+" ㎡"}</b></div></div>
 ${valid?"":'<div class="fp-err">辺の交差や点の重なりを確認してください。</div>'}`;
}
function stepDone(k){
 switch(k){
  case "case":return !!String(U.p.name||"").trim();
  case "map":return !!U.photo?.tex&&U.photo.lock;
  case "draw":return !!U.under?.tex&&!U.under._crop?.on;
  case "align":return !!U.under?.tex&&!needsScale();
  case "trace":return !!(siteArea()>0&&U.blocks.length&&(U.roads.length||U.road.show));
  case "temp":return !!(U.cobj?.length||U.tw.fence||U.tw.crane||U.tw.scaffold);
  default:return false;
 }
}
function canVisit(i){
 if(FLOW.busy)return false;
 if(i===1)return !!U.photo?.tex||i===FLOW.step;
 if(i===3)return !!(U.under?.tex&&U.photo?.tex);
 return true;
}
window.flowBackOne=()=>{
 if(FLOW.step===4&&U.polyInput?.on&&U.polyInput.pts.length){flowUndoPoint();return;}
 if(FLOW.step===2&&FLOW.cal.on&&FLOW.cal.pts.length){FLOW.cal.pts.pop();drawCal();renderFlow(true);return;}
 if(FLOW.step===3&&FLOW.align.pts.length){
  if(FLOW.align.result){flowAlignReset();return;}
  FLOW.align.pts.pop();drawMarkers();renderFlow(true);return;
 }
 if(typeof undo==="function"){FLOW._auto="block";undo();renderFlow(true);}
};
window.flowHome=()=>{
 if(FLOW.busy||!canLeaveTrace())return;
 saveDraft();flowExit();FLOW.allowOld=false;openStart();
};
window.flowStopTrace=()=>{
 if(!canLeaveTrace())return;
 FLOW._auto="block";U.polyInput={on:false,pts:[],target:null};rebuild();renderFlow(true);
};
function canLeaveTrace(){
 return !(U.polyInput?.on&&U.polyInput.pts.length)||confirm("確定していない点を破棄して移動しますか？");
}
function dockPosition(dock,pos){
 if(!pos){dock.style.left="";dock.style.top="";dock.style.right="";return;}
 const left=Math.max(8,Math.min(innerWidth-dock.offsetWidth-8,pos.x));
 const top=Math.max(64,Math.min(innerHeight-dock.offsetHeight-8,pos.y));
 dock.style.left=left+"px";dock.style.top=top+"px";dock.style.right="auto";
}
const dockKey="bimgen_flow_dock_76";
let dockPrefs={};
try{dockPrefs=JSON.parse(localStorage.getItem(dockKey)||"{}")||{};}catch{}
function saveDock(){try{localStorage.setItem(dockKey,JSON.stringify(dockPrefs));}catch{}}
function setupDock(d){
 let drag=null;
 d.addEventListener("pointerdown",e=>{
  if(!e.target.closest(".bg-grip")||e.button!==0)return;
  const r=d.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};
  e.preventDefault();d.setPointerCapture(e.pointerId);
 });
 d.addEventListener("pointermove",e=>{
  if(!drag||e.pointerId!==drag.id)return;
  dockPrefs.position={x:e.clientX-drag.x,y:e.clientY-drag.y};dockPosition(d,dockPrefs.position);
 });
 const end=()=>{if(drag){drag=null;saveDock();}};
 ["lostpointercapture","pointercancel","pointerup"].forEach(k=>d.addEventListener(k,end));
 d.addEventListener("dblclick",e=>{if(e.target.closest(".bg-grip"))flowDockReset();});
}
window.flowDockReset=()=>{delete dockPrefs.position;saveDock();renderDock();};
window.flowDockToggle=()=>{dockPrefs.mini=!dockPrefs.mini;saveDock();renderDock();};
function renderDock(){
 let d=$("#bg-dock");
 if(!FLOW.on||FLOW.step<2||touchUI()||FLOW.pending){d?.remove();return;}
 if(!d){d=document.createElement("aside");d.id="bg-dock";d.setAttribute("aria-label","視点と編集");document.body.appendChild(d);setupDock(d);}
 const mini=!!dockPrefs.mini,top=FLOW.view==="top";
 const item=(cmd,txt,path,on=false)=>`<button type="button" title="${txt}" class="${on?"on":""}" onclick="${cmd}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>${txt}</button>`;
 const drawing=U.polyInput?.on&&U.polyInput.pts.length;
 const html=`<div class="bg-grip" title="ドラッグで移動、ダブルクリックで右端に戻す"></div>
 <button class="bg-fold" aria-expanded="${!mini}" onclick="flowDockToggle()">${mini?"道具 ＋":"畳む −"}</button>`+
 (mini?"":item("flowBackOne()",drawing?"点戻し":"戻す","M9 5L3 11l6 6M3 11h12a6 6 0 0 1 6 6v2")+
 item("flowView('top')","真上","M4 4h16v16H4zM4 13h9V4M15 16h2",top)+
 (FLOW.step>=5?item("flowView('bird')","鳥瞰","M12 2l10 5v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10",!top):"")+
 item("flowFrame()","全体","M3 9V3h6M15 3h6v6M3 15v6h6M21 15v6h-6M9 9h6v6H9z")+
 (U.under?.tex?item("flowTogglePlan()",U.under.show?"図面隠す":"図面表示","M2 12q10-15 20 0-10 15-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",U.under.show):"")+
 (dockPrefs.position?'<button onclick="flowDockReset()">右端へ</button>':""));
 if(d._html!==html){d.innerHTML=html;d._html=html;}
 dockPosition(d,dockPrefs.position);
}
window.flowTogglePlan=()=>{
 if(FLOW.cal.on||U.under?._crop?.on||FLOW.step===3){toast("位置・寸法合わせの完了後に表示を切り替えてください","err");return;}
 U.under.show=!U.under.show;rebuild();renderDock();
};
window.flowFrame=()=>{
 if(FLOW.step<4&&U.under.tex){FLOW.view="top";fitUnder(1.3);}
 else flowView("top");
 renderDock();
};
addEventListener("resize",()=>{if(FLOW.on){renderDock();renderViewChip();}});

function stepper(){
 return STEPS.map((s,i)=>{
  const st=i===FLOW.step?"now":stepDone(s.key)?"done":"next";
  const dot=st==="done"?'<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2l2.2 2.2 4.8-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>':(i+1);
  return `<button class="fs ${st}" aria-label="${s.label}" ${i===FLOW.step?'aria-current="step"':""} onclick="flowGo(${i})" ${canVisit(i)?"":"disabled"}><i>${dot}</i><span>${s.label}</span></button>`+(i<STEPS.length-1?'<b class="fs-line"></b>':"");
 }).join("");
}
function hintText(){
 const k=STEPS[FLOW.step].key;
 if(FLOW.busy)return "読み込み中…";
 if(k==="case")return "";
 if(k==="map")return U.moveLayers?"地図をドラッグして、計画地をピンに合わせてください":"青い円が住所の位置です。合っていれば"+SIDE()+"の「合っている」を";
 if(k==="draw"){
  if(!U.under.tex)return isNarrow()?"下のシートで図面を撮影・選択してください":"左で図面（PDF・画像）を選んでください";
  if(FLOW.cal.on)return ["寸法線の片方の端をクリック","寸法線のもう片方の端をクリック","図面に書かれた寸法の数値を入力"][Math.min(FLOW.cal.pts.length,2)];
  if(U.under._crop&&U.under._crop.on)return U.under._crop.a?"対角のもう1点をクリック":"使う範囲の角を1点クリック（対角の2点で囲みます）";
  return "この範囲でよければ"+SIDE()+"の「次へ」ボタンを";
 }
 if(k==="align"){
  if(U.moveLayers)return "図面をドラッグで移動、Ctrl＋ドラッグで回転";
  return ["図面の角 A をクリック","地図の同じ角 A をクリック","図面の角 B をクリック","地図の同じ角 B をクリック"][FLOW.align.pts.length]||"重なりを確認して、合っていれば"+SIDE()+"の「固定して次へ」を";
 }
 if(k==="trace"){
  const t=FLOW.trace,on=U.polyInput&&U.polyInput.on,n=on?U.polyInput.pts.length:0;
  if(t==="road")return on?(n<2?"道路の中心線をクリック（2点以上）":"続けてクリック、ダブルクリックで確定"):"道路を追加するか、"+SIDE()+"の「仮設を置く」へ";
  const nm=t==="site"?"敷地":"建物";
  if(!on)return nm+"をなぞり終えました";
  return n<3?`${nm}の角を順にクリック（${n}点）`:"最初の点（光っている点）をクリックすると閉じます";
 }
 if(k==="check")return U.sel?"選んだ物のまわりに作業半径（青）と尾部旋回（赤）の円を表示中":"判定を確認して、気になる所は「3Dで見る」で確かめてください";
 if(k==="temp"){
  if(document.body.classList.contains("flow-dragging"))return "置きたい場所で指（ボタン）を離す";
  if(touchUI()){if(FLOW.pending)return "地図を指で動かして十字に合わせる";return U.sel?"選んだ物は指で動かせます。細かくは下の矢印で":"道具をタップすると十字の位置に出ます";}
  return U.sel?"ドラッグで移動・↺↻で回転。何もない所をクリックで選択解除":"道具箱から3Dへドラッグして置く";
 }
 return "";
}
function phaseHtml(label){
 const PH=[["demo","解体"],["retain","山留め"],["pile","杭"],["steel","鉄骨"],["build","躯体"],["plan","完成"]];
 return `<div class="fp-field"><span>${label}</span><div class="fp-phase" role="group" aria-label="工程">${PH.map(([k2,l])=>`<button class="${U.tw.mode===k2?"on":""}" onclick="flowPhase('${k2}')">${l}</button>`).join("")}</div></div>`;
}
/* ───────── 7 検討：判定を確かめる→3Dで見る→直す→出力 ───────── */
const LV={ng:{n:"要検討",o:0},warn:{n:"注意",o:1},ok:{n:"OK",o:2},na:{n:"—",o:3}};
const MECH={rough:1,towercrane:1,pump:1,backhoe:1};
function checkList(){
 let cs=[];try{cs=(collectChecks()||[]).filter(Boolean);}catch(e){}
 return cs.map((c,i)=>Object.assign({i},c)).sort((a,b)=>(LV[a.lv]||LV.na).o-(LV[b.lv]||LV.na).o);
}
// 判定ごとの「3Dで見る」「直す」の行き先
function checkActs(c){
 const ref=c.ref,lab=String(c.label||""),cat=c.cat;
 if(ref==="crane")return {see:`flowSee('crane')`,fix:`flowGoSub(5,'phase')`,fixL:"クレーンの設定"};
 if(ref&&/^co:/.test(ref))return {see:`flowSee('${ref}')`,fix:`flowFixObj('${ref}')`,fixL:"仮設の画面で動かす"};
 if(cat==="施工"){const i=(U.cobj||[]).findIndex(o=>o&&o._warn);return i>=0?{see:`flowSee('co:${i}')`,fix:`flowFixObj('co:${i}')`,fixL:"位置を直す"}:{};}
 if(cat==="道路使用"&&lab.startsWith("縦列"))return {see:"flowSee('top')",fix:"flowGoSub(6,'road')",fixL:"間口と車種を確認"};
 if(cat==="道路使用"){const i=(U.cobj||[]).findIndex(o=>o&&(o.type==="mixer"||o.type==="pump")&&cobjVisibleInPhase(o,U.tw.mode));
  return {see:i>=0?`flowSee('co:${i}')`:`flowSee('top')`,fix:i>=0?`flowFixObj('co:${i}')`:`flowGo(5)`,fixL:"車両の位置・車種を直す"};}
 if(cat==="形状")return {see:"flowSee('top')",fix:"flowGoSub(4,'bldg')",fixL:"形状を確認"};
 if(cat==="法規"||cat==="諸元")return {see:`flowSee('top')`,fix:`flowGoSub(0,'area')`,fixL:cat==="諸元"?"面積を確認":/限度/.test(lab)?"面積・限度を直す":"限度％を入れる"};
 if(cat==="地形")return {see:`flowSee('bird')`,fix:`flowGoSub(4,'site')`,fixL:"敷地・地形の設定"};
 return {};
}
function reachRows(){
 return (U.cobj||[]).map((c,i)=>({c,i})).filter(({c})=>c&&MECH[c.type]&&cobjVisibleInPhase(c,U.tw.mode)).map(({c,i})=>{
  const t=COBJ_TYPES[c.type]||{},sz=cobjSize(c.type,c.size)||{},rc=typeof cobjReach==="function"?cobjReach(c):null;
  const name=c.type==="towercrane"?((craneSpec(c.size)||{}).label||sz.label||"").replace(/（.*$/,""):(sz.label||"");
  const over=rc&&rc.max&&rc.reach>rc.max+.05;
  return `<button class="fr-row${U.sel==="co:"+i?" on":""}" onclick="flowSee('co:${i}')"><span><b>${esc(t.label||c.type)}</b><small>${esc(name)}</small></span>
   <span class="fr-num">${rc?`<b class="${over?"ng":""}">${rc.reach.toFixed(1)}</b><small>/ ${rc.max!=null?(+rc.max).toFixed(1):"-"} m</small>`:"—"}</span></button>`;}).join("");
}
function checkPanel(head,err){
 const cs=checkList(),f=FLOW.ckf||"todo";
 const n={ng:cs.filter(c=>c.lv==="ng").length,warn:cs.filter(c=>c.lv==="warn").length,ok:cs.filter(c=>c.lv==="ok").length};
 const show=cs.filter(c=>f==="all"?true:f==="todo"?(c.lv==="ng"||c.lv==="warn"):c.lv===f);
 const chip=(k,lab,num)=>`<button class="ck-chip ${k}${f===k||(f==="todo"&&k!=="ok"&&k!=="all")?" on":""}" onclick="flowCkFilter('${k}')"><b>${num}</b><span>${lab}</span></button>`;
 const cards=show.length?show.map(c=>{const a=checkActs(c);return `<div class="ck-card ${c.lv}">
   <div class="ck-top"><em>${(LV[c.lv]||LV.na).n}</em><b>${esc(c.label)}</b><span class="mono">${esc(c.val||"")}</span></div>
   ${c.note?`<p>${esc(c.note)}</p>`:""}
   ${(a.see||a.fix)?`<div class="ck-acts">${a.see?`<button onclick="${a.see}">3Dで見る</button>`:""}${a.fix?`<button class="fix" onclick="${a.fix}">${esc(a.fixL)} →</button>`:""}</div>`:""}
  </div>`;}).join(""):`<div class="ck-empty">${f==="todo"?"要検討・注意の項目はありません。":"該当する項目はありません。"}</div>`;
 const rr=reachRows();
 const OUT=[["exportSheet()","検討シート","A4・印刷/PDF","M6 3h9l3 3v15H6z M15 3v3h3 M9 11h6 M9 15h6"],["exportQuantities()","数量・検討 CSV","面積・坪数・道路・機材","M3 4h18v16H3zM3 10h18M3 15h18M10 4v16"],["savePNG()","画像","今の3D画面をPNG","M4 6h16v12H4z M4 15l5-4 4 3 3-2 4 3"],["exportIFC()","IFC","GLOOBE・Revitへ","M12 3l8 4.5v9L12 21l-8-4.5v-9z M4 7.5l8 4.5 8-4.5 M12 12v9"],["exportOBJ()","OBJ / JSON","3Dモデル・データ","M5 8l7-4 7 4v8l-7 4-7-4z M12 12l7-4 M12 12v8 M12 12L5 8"],["aiPromptMenu()","AIプロンプト","パース生成用の文章","M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"]];
 const outs=OUT.map(([fn,l,s2,ic],j)=>`<button class="out-item${j===0?" main":""}" onclick="${fn}"><span class="tb-pic" style="--tc:${j===0?"#2F6FE0":"#5B6B82"}"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="${ic}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span><b>${l}</b><small>${s2}</small></button>`).join("");
 let ojt="";
 try{const all=Object.entries(OJT_CHECKS).flatMap(([tab,arr])=>arr.map(i=>Object.assign({tab},i)));const done=all.filter(i=>U.ojt&&U.ojt[i.k]).length;
  ojt=`<details class="fp-ojt"${FLOW._ojtOpen?" open":""} ontoggle="FLOW._ojtOpen=this.open"><summary><span>OJT検討項目</span><b>${done} / ${all.length}</b><i style="--p:${all.length?done/all.length*100:0}%"></i></summary>
   ${all.map(i=>`<label class="ojt-r${U.ojt&&U.ojt[i.k]?" done":""}"><input type="checkbox" ${U.ojt&&U.ojt[i.k]?"checked":""} onchange="flowOjt('${i.k}',this.checked)"><span>${esc(i.t)}<small>${esc(i.how||"")}　OJT ${esc(i.src||"")}</small></span></label>`).join("")}</details>`;}catch(e){}
 return head("検討して出力する","判定は目安です。気になる項目は「3Dで見る」で確かめ、「直す」でその画面へ戻れます。終わったら検討シートや画像に出力します。")+
  areaCompare()+phaseHtml("工程（どの時点で判定するか）")+
  `<div class="ck-sum">${chip("ng","要検討",n.ng)}${chip("warn","注意",n.warn)}${chip("ok","OK",n.ok)}${chip("all","すべて",cs.length)}</div>
   <div class="ck-list">${cards}</div>
   ${rr?`<div class="fp-block"><div class="fp-bh"><span>重機の作業半径</span><small>今 / 最大（カタログ）</small></div><div class="fr-list">${rr}</div></div>`:""}
   <div class="fp-block"><div class="fp-bh"><span>出力</span></div><div class="out-grid">${outs}</div></div>
   ${ojt}${err}<div class="fp-grow"></div>
   <div class="fp-actions"><button class="fp-primary" onclick="exportSheet()">検討シートを出力<small>A4横の概要と明細を印刷・PDF保存</small></button>
    <button class="fp-link" onclick="flowOldCheck()">従来の検討画面（全項目の一覧）</button></div>`;
}
window.flowCkFilter=(k)=>{FLOW.ckf=(FLOW.ckf===k&&k!=="all")?"todo":k;renderFlow(true);};
window.flowSee=(ref)=>{
 if(ref==="top"||ref==="bird"){U.sel=null;rebuild();if(typeof view==="function")view(ref,{duration:500});renderFlow(true);return;}
 U.sel=ref;rebuild();if(typeof focusSelectionCamera==="function")focusSelectionCamera(ref,{duration:420});renderFlow(true);
};
window.flowFixObj=(ref)=>{goStep(5);setTimeout(()=>{U.sel=ref;rebuild();if(typeof focusSelectionCamera==="function")focusSelectionCamera(ref,{duration:420});renderFlow(true);},60);};
window.flowOjt=(k,v)=>{if(typeof toggleOjt==="function")toggleOjt(k,v);renderFlow(true);};
window.flowOldCheck=()=>{FLOW.allowOldCheck=true;flowExit("検討");};
window.flowGoSub=(i,sub)=>{
 if(i===FLOW.step){flowSub(sub);return;}
 const k=STEPS[i].key,prev=FLOW.sub[k];
 FLOW.sub[k]=sub;goStep(i);if(i!==FLOW.step)FLOW.sub[k]=prev;renderFlow(true);
};
window.flowOldTab=(tab)=>{flowExit();const g={"敷地・地形":"2","下敷き":"2","形状":"2","近隣":"2","諸元":"1"}[tab];if(g){U.tabGroup=g;U.tab=tab;renderPanel();renderBar();}};
/* 揚重の判定（モデルの実寸から計算）：カタログ最大半径の超過・旋回範囲の敷地外・TCと建物の離隔 */
function sitePolyW(){
 const dx=numv(U.site.dx,0),dz=numv(U.site.dz,0);
 if(Array.isArray(U.site.poly)&&U.site.poly.length>=3)return U.site.poly.map(p=>({x:dx+p.x,z:dz+p.z}));
 const w=posv(U.site.w,25)/2,d=posv(U.site.d,20)/2;return [{x:dx-w,z:dz-d},{x:dx+w,z:dz-d},{x:dx+w,z:dz+d},{x:dx-w,z:dz+d}];
}
function inPoly(P,x,z){let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)r=!r;}return r;}
function edgeDist(P,x,z){let m=Infinity;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],vx=b.x-a.x,vz=b.z-a.z,L2=vx*vx+vz*vz||1;let t=((x-a.x)*vx+(z-a.z)*vz)/L2;t=Math.max(0,Math.min(1,t));m=Math.min(m,Math.hypot(a.x+vx*t-x,a.z+vz*t-z));}return m;}
function liftChecks(){
 const out=[];if(U.site&&U.site.active===false)return out;
 const P=sitePolyW();
 // 従来画面で設定したメインのタワークレーン（U.tw.crane）
 if(U.tw&&U.tw.crane&&U.tw.mode!=="plan"&&typeof craneSpec==="function"){const sp=craneSpec(U.tw.craneModel)||{},R=sp.work||0,x=numv(U.tw.craneX,0),z=numv(U.tw.craneZ,0);
  if(R>0){const ins=inPoly(P,x,z),ed=edgeDist(P,x,z),over=ins?R-ed:R+ed;
   if(over>.3)out.push({cat:"揚重",label:"タワークレーン 旋回範囲",val:`半径${R.toFixed(1)}m・敷地外へ最大${over.toFixed(1)}m`,lv:"warn",note:"ジブが隣地・道路の上空を通過→隣地上空の承諾・旋回制限装置の検討",ref:"crane"});}}
 (U.cobj||[]).forEach((c,i)=>{
  if(!c||!MECH[c.type]||!cobjVisibleInPhase(c,U.tw.mode))return;
  const rc=typeof cobjReach==="function"?cobjReach(c):null;if(!rc)return;
  const t=COBJ_TYPES[c.type]||{},nm=t.label||c.type,ref="co:"+i;
  if(rc.max&&rc.reach>rc.max+.05)out.push({cat:"揚重",label:`${nm} 作業半径`,val:`${rc.reach.toFixed(1)}m（最大${(+rc.max).toFixed(1)}m）`,lv:"ng",note:"カタログの最大作業半径を超えています→起伏を上げる・機種を上げる・据付位置を近づける",ref});
  const x=numv(c.x,0),z=numv(c.z,0),R=c.type==="towercrane"?Math.max(rc.reach,(craneSpec(c.size)||{}).work||0):rc.reach;
  if(R>0){const ins=inPoly(P,x,z),ed=edgeDist(P,x,z),over=ins?R-ed:R+ed;
   if(over>.3)out.push({cat:"揚重",label:`${nm} 旋回範囲`,val:`半径${R.toFixed(1)}m・敷地外へ最大${over.toFixed(1)}m`,lv:"warn",note:c.type==="towercrane"?"ジブが隣地・道路の上空を通過→隣地上空の承諾・旋回制限装置の検討":"敷地外の上空を旋回→吊り荷の通過範囲・立入禁止範囲を確認",ref});}
  if(c.type==="towercrane"){const sp=craneSpec(c.size)||{},bh=posv(U.p.height,0),foot=posv(c.h,sp.selfH||20)+1.1;
   if(bh>0&&U.tw.mode!=="plan"){const gap=foot-bh;out.push({cat:"揚重",label:"タワークレーンと建物の高さ",val:`ジブ根元 ${foot.toFixed(1)}m / 建物 ${bh.toFixed(1)}m`,lv:gap<0?"ng":gap<3?"warn":"ok",note:gap<0?"建物の方が高い→設置高さを上げる（最大"+(sp.maxInstallH||"-")+"m）・クライミング計画":gap<3?"建物最上部との離隔が3m未満":"離隔あり",ref});}}
 });
 return out;
}
window.liftChecks=liftChecks;
if(typeof window.collectChecks==="function"&&!window.collectChecks._v70){
 const _cc=window.collectChecks;
 window.collectChecks=function(){const a=_cc.apply(this,arguments)||[];let b=[];try{b=b.concat(liftChecks());}catch(e){}try{b=b.concat(asagaoChecks());}catch(e){}return a.concat(b);};
 window.collectChecks._v70=true;
}
/* 各ステップの上部タブ（従来タブの中身をここへ移した） */
const SUBS={
 case:[["main","基本"],["area","面積・法規"]],
 map:[["main","地図"],["info","周辺・公開情報"]],
 draw:[["main","読み込み"],["cad","DXF・自動読取"]],
 align:[["main","2点で合わせる"],["adj","手で調整"]],
 trace:[["main","なぞる"],["bldg","建物"],["site","敷地・地形"],["road","道路"],["nb","近隣"]],
 temp:[["main","置く"],["phase","工程の設定"],["under","地下・注記"],["tools","補助"]],
 check:[["main","判定・出力"],["road","道路使用"],["law","斜線・日影"]]
};
function subOf(k){const v=(FLOW.sub||{})[k];return (SUBS[k]||[]).some(x=>x[0]===v)?v:"main";}
function subnav(k){const L=SUBS[k];if(!L)return "";const cur=subOf(k);
 return `<div class="fp-subnav" role="tablist">${L.map(([v,l])=>`<button role="tab" aria-selected="${v===cur}" class="${v===cur?"on":""}" onclick="flowSub('${v}')">${l}</button>`).join("")}</div>`;}
window.flowSub=(v)=>{
 const k=STEPS[FLOW.step].key;FLOW.sub=FLOW.sub||{};
 if(v!=="main"&&U.polyInput&&U.polyInput.on){if(!canLeaveTrace())return;U.polyInput.on=false;U.polyInput.pts=[];U.polyInput.target=null;rebuild();}
 if(v!=="main"&&FLOW.cal&&FLOW.cal.on){FLOW.cal.on=false;}
 FLOW.sub[k]=v;renderFlow(true);
 const p=$("#flowpanel");if(p)p.scrollTop=0;
};
window.phaseHtml=(l)=>phaseHtml(l);
function panelHtml(){
 const k=STEPS[FLOW.step].key,n=FLOW.step+1;
 const head=(t,l)=>`<div class="fp-head"><small>STEP ${n} / 7</small><h1>${t}</h1><p>${l}</p></div>`+subnav(k);
 const err=FLOW.err?`<div class="fp-err" role="alert">${esc(FLOW.err)}</div>`:"";
 const sub=subOf(k);
 if(sub!=="main"&&typeof window.flowPage==="function"){
  const pg=window.flowPage(k,sub);
  if(pg){const last=FLOW.step>=STEPS.length-1,mainL=(SUBS[k].find(x=>x[0]==="main")||[])[1];
   return head(pg.t,pg.l)+`<div class="pg">${pg.html}</div>`+err+`<div class="fp-grow"></div><div class="fp-actions">`+
    (last?`<button class="fp-primary" onclick="exportSheet()">検討シートを出力<small>A4横の概要と明細を印刷・PDF保存</small></button>`:`<button class="fp-primary" onclick="flowGo(${FLOW.step+1})">次へ：${STEPS[FLOW.step+1].label} →</button>`)+
    `<button class="fp-link" onclick="flowSub('main')">← ${mainL}に戻る</button></div>`;}
 }
 const busy=FLOW.busy?" disabled":"";
 if(k==="case"){
  const uses=["事務所","共同住宅","ホテル","店舗","倉庫","病院","学校","工場"];
  return head("案件の情報を入れる","住所が分かれば、次のステップで国土地理院の地図を自動で敷きます。分からない項目は空欄で進めて大丈夫です。")+
  `<form class="fp-form" onsubmit="event.preventDefault();flowFindMap()">
   <label><span>案件名</span><input value="${esc(U.p.name)}" placeholder="例：○○1丁目計画" oninput="flowSetCase('name',this.value)"></label>
   <label><span>建物の住所</span><input value="${esc(U.p.addr)}" placeholder="例：東京都○○区○○1丁目" oninput="flowSetCase('addr',this.value)" autocomplete="off"><em>番地まで入れると地図の位置が正確になります</em></label>
   <div class="fp-2">
    <label><span>用途</span><select onchange="flowSetCase('use',this.value)">${uses.map(u=>`<option ${U.p.use===u?"selected":""}>${u}</option>`).join("")}</select></label>
    <label><span>階数</span><input type="number" min="1" max="60" value="${esc(U.p.floors||"")}" onchange="flowSetCase('floors',this.value)" class="mono"></label>
   </div>
   <details class="fp-more" ${FLOW._more?"open":""} ontoggle="FLOW._more=this.open">
    <summary>詳しく入力（任意・あとでも可）</summary>
    <div class="fp-more-body">
     <label><span>発注者</span><input value="${esc(U.p.client||"")}" placeholder="例：〇〇不動産" oninput="flowSetCase('client',this.value)"></label>
     <div class="fp-2">
      <label><span>構造</span><select onchange="flowSetCase('struct',this.value)">${["RC","S","SRC","W","その他"].map(v=>`<option ${U.p.struct===v?"selected":""}>${v}</option>`).join("")}</select></label>
      <label><span>戸数・室数</span><input class="mono" value="${esc(U.p.units||"")}" oninput="flowSetCase('units',this.value)"></label>
     </div>
     <button type="button" class="fp-inlink" onclick="flowSub('area')">面積・高さ・建蔽率／容積率の限度は「面積・法規」タブへ →</button>
     <label><span>工期（予定）</span><input value="${esc(U.p.period||"")}" placeholder="例：2027年4月〜2028年9月" oninput="flowSetCase('period',this.value)"></label>
     <label><span>メモ</span><textarea rows="2" oninput="flowSetCase('note',this.value)">${esc(U.p.note||"")}</textarea></label>
    </div>
   </details>
  </form>${err}
  <div class="fp-grow"></div>
  <div class="fp-actions"><button class="fp-primary" onclick="flowFindMap()"${busy}>${FLOW.busy?"地図を探しています…":"この住所の地図を探す →"}<small>次：地図の位置を確認</small></button>
  <button class="fp-secondary" onclick="flowGoSub(2,'main')"${busy}>PDF・画像から始める</button>
  <button class="fp-link" onclick="flowGoSub(4,'site')"${busy}>図面なしで敷地寸法を入力する →</button></div>`;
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
  const nc=needCal(),cal={...FLOW.cal,done:!needsScale(),real:U.under?.referenceM},phone=isSimple()||matchMedia("(max-width:820px)").matches;
  const pageBtns=pages>1&&!cal.on?`<div class="fp-field"><span>使うページ（全${pages}ページ）</span><div class="fp-pages">${Array.from({length:Math.min(pages,24)},(_,i)=>`<button class="${+U.under.page===i+1?"on":""}" onclick="flowSelectPdfPage(${i+1})"${busy}>${i+1}</button>`).join("")}</div>${pages>24?`<input type="number" aria-label="ページ番号" min="1" max="${pages}" value="${U.under.page}" onchange="flowSelectPdfPage(this.value)"${busy}>`:""}<em>配置図のページを選んでから、範囲を囲みます</em></div>`:"";
  const shootTips=`<div class="fp-tip"><b>撮り方</b><span>①<b class="em">寸法（数字）が1か所以上</b>はっきり写るように　②真上から、紙をまっすぐ　③敷地と建物が全部入るように　④影や反射が入らない明るい場所で</span></div>`;
  if(!has)return head("図面を取り込む","配置図のPDF・画像を選ぶか、スマホなら紙の図面をその場で撮影できます。")+
   `${phone?`<label class="fp-drop cam"><input type="file" accept="image/*" capture="environment" onchange="flowDrawFile(this.files[0],'photo')">
     <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M4 9h5l2-3h6l2 3h5v13H4z" fill="#fff" stroke="currentColor" stroke-width="1.6"/><circle cx="14" cy="15" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
     <span><b>カメラで図面を撮る</b><small>撮影後に寸法合わせをします</small></span></label>${shootTips}`:""}
    <label class="fp-drop"><input type="file" accept="application/pdf,image/*" onchange="flowDrawFile(this.files[0])">
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M7 3h10l5 5v17H7z" fill="#fff" stroke="currentColor" stroke-width="1.6"/><path d="M17 3v5h5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
    <span><b>PDF・画像を選ぶ</b><small>配置図・設計概要書・撮影した写真など</small></span></label>
    ${!phone?shootTips.replace("撮り方","写真の場合"):""}${err}<div class="fp-grow"></div>
    <div class="fp-actions"><button class="fp-link" onclick="flowGo(4)">${U.photo?.tex?"図面なしで地図をなぞる":"下地なしで作図する"}</button></div>`;
  if(cal.on){
   const two=cal.pts.length>=2;
   return head("寸法を合わせる",FLOW.src==="photo"?"写真は縮尺が分からないため、図面に書かれた寸法を1か所使って実寸に合わせます。":"図面の寸法を1か所使って実寸に合わせます。")+
   `<ol class="fp-steps"><li class="${cal.pts.length>0?"done":"now"}"><i>${cal.pts.length>0?"✓":1}</i><span>寸法線の<b class="c-d">片方の端</b>をクリック</span></li>
     <li class="${cal.pts.length>1?"done":cal.pts.length===1?"now":"next"}"><i>${cal.pts.length>1?"✓":2}</i><span>もう片方の端をクリック</span></li>
     <li class="${two?"now":"next"}"><i>3</i><span>図面に書かれた寸法を入力</span></li></ol>
    <p class="fp-note">なるべく長い寸法（敷地の間口や奥行など）を選ぶと正確です。</p>
    <div class="fp-field"><span>この寸法の実寸</span><div class="fp-cal"><input id="flow-cal-len" class="mono" inputmode="decimal" placeholder="${cal.unit==="mm"?"例：15600":"例：15.6"}" ${two?"":"disabled"} onkeydown="if(event.key==='Enter')flowCalApply()">
     <div class="fp-seg sm" role="group" aria-label="単位"><button class="${cal.unit==="mm"?"on":""}" onclick="flowCalUnit('mm')">mm</button><button class="${cal.unit==="m"?"on":""}" onclick="flowCalUnit('m')">m</button></div></div></div>
    ${err}<div class="fp-grow"></div>
    <div class="fp-actions"><button class="fp-primary" onclick="flowCalApply()"${two?"":" disabled"}>この寸法で合わせる →<small>縮尺が決まります</small></button>
     <button class="fp-secondary" onclick="flowCalStart()">点を選び直す</button></div>`;
  }
  const calLine=nc?(cal.done?`<div class="fp-tip ok"><b>寸法済み</b>${cal.real?Number(cal.real).toFixed(2)+" m で合わせました。":"縮尺確認済み"}<button class="fp-inline-link" onclick="flowCalStart()">やり直す</button></div>`:`<div class="fp-tip warn"><b>必須</b>次に進む前に寸法合わせが必要です（${FLOW.src==="photo"?"写真":"地図なし"}のため）。</div>`):"";
  const nextLabel=nc&&!cal.done?"寸法合わせへ →":(U.photo&&U.photo.tex?"この範囲で使う →":"なぞる →");
  const nextAct=nc&&!cal.done?"flowCalStart()":(U.photo&&U.photo.tex?"flowGo(3)":"flowGo(4)");
  return head(FLOW.src==="photo"?"写真の使う範囲を囲む":"図面を読み込んで、使う範囲を囲む","敷地と建物が入る範囲だけを囲みます。表題欄や凡例は外して構いません。")+
  `<label class="fp-drop has"><input type="file" accept="application/pdf,image/*" onchange="flowDrawFile(this.files[0])">
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M7 3h10l5 5v17H7z" fill="#fff" stroke="currentColor" stroke-width="1.6"/><path d="M17 3v5h5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
    <span><b>${FLOW.src==="photo"?"写真を取り込みました":"図面を読み込みました"}</b><small>クリックで選び直す</small></span></label>
   ${pageBtns}
   <div class="fp-tip"><b>${cropping?"囲み中":"範囲"}</b>${cropping?(U.under._crop.a?"対角のもう1点をクリックしてください。":"使う範囲の角を1点クリックし、対角の2点で囲みます。"):(_cropped()?"囲んだ範囲だけが次に進みます。":"まだ囲んでいません。全体のまま使うこともできます。")}</div>
   ${calLine}${err}<div class="fp-grow"></div>
  <div class="fp-actions">
   <button class="fp-primary" onclick="${nextAct}"${busy||cropping?" disabled":""}>${nextLabel}<small>${nc&&!cal.done?"図面の寸法を1か所使います":"次へ進みます"}</small></button>
   <div class="fp-2">${cropping?`<button class="fp-secondary" onclick="U.under._crop=null;renderFlow(true)">囲むのをやめる</button>`:`<button class="fp-secondary" onclick="${_cropped()?"flowRecrop()":"flowCrop()"}">${_cropped()?"囲み直す":"範囲を囲む"}</button>`}<button class="fp-secondary" onclick="${nc&&!cal.done?"flowCalStart()":nextAct}">全体のまま使う</button></div>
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
  <div class="fp-actions"><button class="fp-primary" onclick="flowAlignDone()">${needsScale()?"２点合わせが必要です":"固定して次へ →"}<small>図面は地図と一緒に固定されます</small></button>
   ${needsScale()?`<button class="fp-secondary" onclick="flowGoSub(2,'main');flowCalStart()">図面の寸法で合わせる</button>`:""}
   <div class="fp-2"><button class="fp-secondary" onclick="flowAlignReset()">点を選び直す</button><button class="fp-secondary" onclick="flowAlignManual()">${U.moveLayers?"手で調整中…":"手で微調整する"}</button></div></div>`;
 }
 if(k==="trace"){
  const on=U.polyInput&&U.polyInput.on,t=FLOW.trace,pts=on?U.polyInput.pts:[];
  const siteDone=U.site.active!==false&&siteArea()>0,blkDone=(U.blocks||[]).length>0,roadDone=(U.roads||[]).length>0;

  const card=(id,title,done,sub)=>{const st=t===id&&on?"now":done?"done":"next";return `<div class="fp-task ${st}"><div><b>${title}</b><em>${st==="now"?"なぞり中":st==="done"?"完了":"未"}</em>${st!=="now"?`<button onclick="${done?`flowRedoTrace('${id}')`:`flowTrace('${id}')`}">${done?"直す":"なぞる"}</button>`:""}</div><span>${sub}</span></div>`;};
  const live=on?`<b class="mono">${pts.length}</b> 点・${t==="road"?"ダブルクリックで確定":"最初の点をクリックで閉じる"}`:"";
  return head("図面をなぞって形をつくる","角を順にクリックし、最初の点に戻ると形が閉じます。")+
  `<div class="fp-tasks">
   ${card("site","1. 敷地",siteDone,t==="site"&&on?live:siteDone?`<span class="mono">${siteArea().toFixed(1)} ㎡</span>`:"敷地境界の角を順にクリック")}
   ${card("block","2. 建物",blkDone,t==="block"&&on?live:blkDone?`${(U.blocks||[]).length} 棟・${esc(U.p.floors||"")}階`:"敷地の内側をなぞると立ち上がります")}
   ${card("road","3. 前面道路",roadDone,t==="road"&&on?live:roadDone?`${U.roads.length} 本`:"道路の中心を2点以上クリック")}
  </div>
  ${t==="block"||blkDone?`<label class="fp-field fp-inline"><span>建物の階数</span><input type="number" min="1" max="60" class="mono" value="${esc(U.p.floors||3)}" onchange="flowSetCase('floors',this.value)"></label>`:""}
  ${t==="road"?`<label class="fp-field fp-inline"><span>道路の幅員 m</span><input type="number" min="3" max="40" step="0.5" class="mono" value="${numv(U.road.w,6)}" onchange="flowRoadW(this.value)"></label>`:""}
  ${on?traceMetrics(pts,t==="road"):areaCompare()}
  ${err}<div class="fp-grow"></div>
  <div class="fp-actions">
   ${on?`<button class="fp-primary" onclick="flowFinishTrace()"${pts.length<(t==="road"?2:3)?" disabled":""}>${t==="road"?"道路を確定":"閉じて確定"} →<small>ダブルクリックでも確定できます</small></button>
   <div class="fp-2"><button class="fp-secondary" onclick="flowUndoPoint()"${pts.length?"":" disabled"}>1点戻す</button><button class="fp-secondary" onclick="flowRestartTrace()">やり直す</button></div><button class="fp-link" onclick="flowStopTrace()">作図を中止</button>`
   :`<button class="fp-primary" onclick="flowGo(5)"${siteDone?"":" disabled"}>仮設を置く →<small>道具箱からドラッグで置きます</small></button>
     ${!blkDone&&siteDone?`<button class="fp-secondary" onclick="flowTrace('block')">建物をなぞる</button>`:!roadDone&&siteDone?`<button class="fp-secondary" onclick="flowTrace('road')">前面道路をなぞる</button>`:""}`}
  </div>`;
 }
 if(k==="temp"){
  const ci=selCoIndex(),c=ci>=0?U.cobj[ci]:null,t=c&&COBJ_TYPES[c.type];
  let selHtml="";
  if(c&&t){
   const sizes=(t.sizes||[]).length>1?`<label class="fp-field fp-inline"><span>大きさ</span><select onchange="flowSize(this.value)">${t.sizes.map(z=>`<option value="${esc(z.key)}" ${z.key===c.size?"selected":""}>${esc(z.label)}</option>`).join("")}</select></label>`:"";
   const sl=(label,key,val,min,max,step,unit)=>`<label class="fp-sl"><span>${label}<output class="mono">${(+val).toFixed(step<1?1:0)}${unit||""}</output></span><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" oninput="flowParam('${key}',this.value,this)"></label>`;
   const szNow=(typeof cobjSize==="function"&&cobjSize(c.type,c.size))||{};
   let mech="";
   const rc=typeof cobjReach==="function"?cobjReach(c):null;
   const reachTxt=rc?`<div class="fp-reach" id="fpReach">${reachLine(c,rc)}</div>`:"";
   if(c.type==="rough"){
    const bp=numv(c.boomPct,55),bl=(szNow.boomMin!=null&&szNow.boomMax!=null)?(szNow.boomMin+(szNow.boomMax-szNow.boomMin)*bp/100):null;
    mech=`<div class="fp-mech"><small>動かす</small>${reachTxt}
     ${sl("旋回","boomRy",((numv(c.boomRy,0)%360)+360)%360,0,359,1,"°")}
     ${sl("ブームを伸ばす"+(bl!=null?`<em id="fpLen">（${bl.toFixed(1)}m）</em>`:""),"boomPct",bp,0,100,1,"%")}
     ${sl("起伏（ブーム角度）","boomAngle",numv(c.boomAngle,42),numv(szNow.angMin,0),numv(szNow.angMax,80),1,"°")}
     ${sl("アウトリガー張出し"+(szNow.out?`（最大${szNow.out}m）`:""),"outPct",numv(c.outPct,70),0,100,5,"%")}</div>`;
   }else if(c.type==="pump"){
    mech=`<div class="fp-mech"><small>動かす</small>${reachTxt}
     ${sl("旋回","boomRy",((numv(c.boomRy,0)%360)+360)%360,0,359,1,"°")}
     ${sl("ブームを広げる（折りたたみ→展開）","boomPct",numv(c.boomPct,62),0,100,1,"%")}
     ${sl("1段目の起伏","boomAngle",numv(c.boomAngle,48),0,90,1,"°")}
     ${sl("アウトリガー張出し"+(szNow.out?`（前 最大${szNow.out}m）`:""),"outPct",numv(c.outPct,85),0,100,5,"%")}</div>`;
   }else if(c.type==="towercrane"){
    const sp=typeof craneSpec==="function"?craneSpec(c.size):{};
    mech=`<div class="fp-mech"><small>動かす</small>${reachTxt}
     ${sl("ジブ旋回","jibRy",((numv(c.jibRy,0)%360)+360)%360,0,359,1,"°")}
     ${sp.mast==="mini"?"":sl("ジブ起伏（角度）","jibAng",numv(c.jibAng,30),15,80,1,"°")}
     ${sl("設置高さ","h",numv(c.h,sp.selfH||20),sp.selfH||10,sp.maxInstallH||51,.5," m")}</div>`;
   }else if(c.type==="backhoe"){
    mech=`<div class="fp-mech"><small>動かす</small>${reachTxt}
     ${sl("旋回","boomRy",((numv(c.boomRy,0)%360)+360)%360,0,359,1,"°")}
     ${sl("ブーム上げ","boomAngle",numv(c.boomAngle,25),-20,60,1,"°")}
     ${sl("アームを伸ばす","armPct",numv(c.armPct,55),0,100,1,"%")}</div>`;
   }else if(c.type==="asagao"){
    const H=posv(U.p.height,30);
    mech=`<div class="fp-mech"><small>高さ方向に置く</small>
     ${sl("設置高さ（地面から）","elev",numv(c.elev,5),.5,Math.max(12,Math.ceil(H)),.5," m")}
     ${sl("出幅（水平）","d",numv(c.d,2),1,4,.1," m")}
     ${sl("角度（水平から）","ang",numv(c.ang,20),0,45,1,"°")}
     ${sl("長さ（外壁に沿って）","w",numv(c.w,12),2,80,.5," m")}
     <div class="fp-2"><button class="fp-secondary" onclick="snapAsagao(${ci});rebuild();renderFlow(true)">外壁の面に付け直す</button><button class="fp-secondary" onclick="flowElevView(${ci})">立面で見る</button></div>
     <button class="fp-secondary" onclick="flowAsagaoNext(${ci})">＋ 上にもう1段（+10m）</button>
     <p class="fp-src">要綱：出幅2m以上・角度20度以上、地上10m以上で1段以上・20m以上で2段以上、最下段は作業箇所の下10m以内（隣家・道路が水平5m以内などの場合）。2段目以降の間隔は要綱に数値がないため、+10mは目安です。</p></div>`;
   }else if(c.type==="lsev"){
    mech=`<div class="fp-mech"><small>動かす</small>${sl("搬器の高さ","carPct",numv(c.carPct,45),8,92,1,"%")}</div>`;
   }
   const srcSpec=c.type==="towercrane"&&typeof craneSpec==="function"?craneSpec(c.size):szNow;
   if(srcSpec&&srcSpec.src)mech+=`<p class="fp-src">寸法の出典：${esc(srcSpec.src)}</p>`;
   selHtml=`<div class="fp-sel"><div class="fp-sel-h"><b>${esc(t.label)}</b><button aria-label="選択を解除" onclick="flowDeselect()">×</button></div>
    <p>${touchUI()?"3Dで<b>指で動かす</b>":"3Dで<b>ドラッグ＝移動</b>"}。細かい位置は矢印で（0.5m）。</p>
    <div class="fp-pad"><button aria-label="左へ" onclick="flowNudge('x',-1)">←</button><button aria-label="奥へ" onclick="flowNudge('z',-1)">↑</button><button aria-label="手前へ" onclick="flowNudge('z',1)">↓</button><button aria-label="右へ" onclick="flowNudge('x',1)">→</button>
     <button aria-label="左に15度回す" onclick="flowNudge('ry',-15)">↺15°</button><button aria-label="右に15度回す" onclick="flowNudge('ry',15)">15°↻</button></div>
    ${sizes}${mech}<div class="fp-2"><button class="fp-secondary" onclick="flowDup()">複製</button><button class="fp-secondary danger" onclick="flowDel()">削除</button></div></div>`;
  }else if(U.sel==="fence"){
   selHtml=`<div class="fp-sel"><div class="fp-sel-h"><b>仮囲い</b><button aria-label="選択を解除" onclick="flowDeselect()">×</button></div><p>敷地の形に沿って設置しました。角の点はドラッグで動かせます。</p>
    <div class="fp-2"><button class="fp-secondary" onclick="snapshot();U.tw.fence=false;U.sel=null;rebuild();renderFlow(true)">仮囲いを外す</button><button class="fp-secondary" onclick="flowDeselect()">閉じる</button></div></div>`;
  }
  let checks=[];try{checks=(collectChecks()||[]).filter(x=>x&&x.lv&&x.lv!=="ok").sort((a,b)=>(a.lv==="ng"?0:1)-(b.lv==="ng"?0:1)).slice(0,3);}catch(e){}
  const lvName={ng:"要検討",warn:"注意",ok:"OK"};
  const tiles=TOOLS.map(it=>`<button class="tb-item" data-k="${it.k}" data-label="${esc(it.label)}" title="ドラッグで3Dへ／クリックで画面中央に置く">
    <span class="tb-pic" style="--tc:${it.c}"><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="${it.ic}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    <b>${it.label}</b>${it.sub?`<small>${it.sub}</small>`:""}</button>`).join("");
  const phase=phaseHtml("工程（いつの状態に置くか）");
  if(FLOW.pending){const pc=U.cobj[FLOW.pending.i],pt=pc&&COBJ_TYPES[pc.type];
   return `<div class="fp-pin"><b>${esc(pt?pt.label:"")}を置く</b><p>${pc&&pc.type==="asagao"?"指で地図を動かし、十字を外壁の近くに合わせてください。いちばん近い面に付きます。":"指で地図を動かして、十字の位置に合わせてください。"}</p>
    <div class="fp-pinrow"><button class="fp-secondary" onclick="flowPinRot(-15)">↺ 15°</button><button class="fp-secondary" onclick="flowPinRot(15)">15° ↻</button></div>
    <div class="fp-pinrow"><button class="fp-secondary" onclick="flowPinCancel()">やめる</button><button class="fp-primary" onclick="flowPinOK()">ここに置く</button></div></div>`;}
  if(touchUI())return head("仮設と重機を置く","道具をタップすると画面の中央（十字）に出ます。地図を指で動かして位置を合わせ、「ここに置く」。置いた物はタップで選んで指で動かせます。")+
   `<div class="tb-grid tb-row" role="list" aria-label="道具箱">${tiles}</div>`+selHtml+phase+
   `<div class="fp-checks"><span>判定（目安）</span>${checks.length?checks.map(x=>`<div class="fc ${x.lv}"><em>${lvName[x.lv]||x.lv}</em><b>${esc(x.label)}</b><small class="mono">${esc(x.val||"")}</small></div>`).join(""):`<div class="fc ok"><em>OK</em><b>要検討の項目はありません</b></div>`}</div>
    ${err}<div class="fp-grow"></div>
   <div class="fp-actions"><button class="fp-primary" onclick="flowGo(6)">検討へ →</button>
    <button class="fp-link" onclick="flowSub('phase')">仮囲いの高さ・足場・杭・山留めなどは「工程の設定」タブへ →</button></div>`;
  return head("仮設と重機を置く","道具箱から3D画面へドラッグして置きます（クリックでも画面の中央に置けます）。置いた物はタップで選んで動かします。")+
   phase+selHtml+
   `<div class="tb-grid" role="list" aria-label="道具箱">${tiles}</div>
    <div class="fp-checks"><span>判定（目安）</span>${checks.length?checks.map(x=>`<div class="fc ${x.lv}"><em>${lvName[x.lv]||x.lv}</em><b>${esc(x.label)}</b><small class="mono">${esc(x.val||"")}</small></div>`).join(""):`<div class="fc ok"><em>OK</em><b>要検討の項目はありません</b></div>`}</div>
    ${err}<div class="fp-grow"></div>
   <div class="fp-actions"><button class="fp-primary" onclick="flowGo(6)">検討へ →<small>判定を確認して、検討シート・画像・BIMに出力</small></button>
    <button class="fp-link" onclick="flowSub('phase')">仮囲いの高さ・足場・杭・山留めなどは「工程の設定」タブへ →</button></div>`;
 }
 if(k==="check")return checkPanel(head,err);
 return "";
}
function _cropped(){return typeof _underOrig!=="undefined"&&!!_underOrig;}
function renderFlow(force){
 if(!FLOW.on){const ch=$("#flowviewchip");if(ch)ch.remove();return;}
 document.body.classList.toggle("flow-touch",touchUI());
 try{renderViewChip();renderDock();}catch(e){console.warn("view controls",e);}
 // なぞり完了の自動進行：敷地→建物→道路
 if(STEPS[FLOW.step].key==="trace"&&subOf("trace")==="main"&&!(U.polyInput&&U.polyInput.on)){
  if(FLOW.trace==="site"&&Array.isArray(U.site.poly)&&U.site.poly.length>=3&&!(U.blocks||[]).length&&FLOW._auto!=="block"){FLOW._auto="block";startTrace("block");}
  else if(FLOW.trace==="block"&&(U.blocks||[]).length&&FLOW._auto!=="road"){FLOW._auto="road";FLOW.trace="road";}
 }
 let bar=$("#flowbar");
 if(!bar){bar=document.createElement("div");bar.id="flowbar";bar.setAttribute("role","banner");document.body.appendChild(bar);}
 const stepHtml=`<div class="fb-brand"><svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 3l10 5.5v11L14 25 4 19.5v-11z M4 8.5L14 14l10-5.5M14 14v11" fill="none" stroke="#7FA6EA" stroke-width="1.6"/></svg><b>BimGen</b><i></i><span>${esc(U.p.name||"新しい案件")}</span></div>
  <nav class="fb-steps" aria-label="作業の手順">${stepper()}</nav>
  <select class="bg-jump" aria-label="手順を選択" onchange="flowGo(Number(this.value));this.value=FLOW.step">${STEPS.map((s,i)=>`<option value="${i}" ${FLOW.step===i?"selected":""} ${canVisit(i)?"":"disabled"}>${i+1}　${s.label}</option>`).join("")}</select>
  <div class="fb-right"><span id="bg-draft" role="status"></span><button onclick="flowHome()">案件一覧</button><button class="bg-save" onclick="saveProjectJSON()">保存</button><button class="bg-classic" onclick="flowExit()" title="以前の画面に切り替えます（全項目が1つのパネルに並ぶ表示）">従来の画面</button></div>`;
 if(bar._h!==stepHtml){bar.innerHTML=stepHtml;bar._h=stepHtml;refreshDraftLabel();}
 let p=$("#flowpanel");
 if(!p){p=document.createElement("div");p.id="flowpanel";p.setAttribute("role","region");p.setAttribute("aria-label","今やること");document.body.appendChild(p);restoreSheet();}
 const ph='<button class="fp-grab" aria-label="シートの高さを変える"><i></i></button>'+panelHtml();
 // 入力中のフォーカスを奪わない：内容が変わった時だけ書き換え（入力欄の文字は除く）
 const sig=ph.replace(/value="[^"]*"/g,"");
 if(force||p._sig!==sig){
  const ae=document.activeElement,typing=ae&&p.contains(ae)&&/INPUT|TEXTAREA/.test(ae.tagName)&&ae.type!=="range"&&ae.type!=="file";
  if(force||!typing){
   const key=FLOW.step+"|"+subOf(STEPS[FLOW.step].key)+"|"+(FLOW.cal.on?1:0)+"|"+(U.under&&U.under.tex?1:0);
   p.innerHTML=ph;p._sig=sig;
   if(p._key!==key){p.scrollTop=0;p._key=key;}
  }
 }
 const cr=_cropped();if(FLOW._cr!==cr){if(FLOW._cr!==undefined&&STEPS[FLOW.step].key==="draw")fitUnder();FLOW._cr=cr;}
 let h=$("#flowhint");
 if(!h){h=document.createElement("div");h.id="flowhint";h.setAttribute("role","status");document.body.appendChild(h);}
 const ht=hintText();if(h.textContent!==ht)h.textContent=ht;h.style.display=ht?"":"none";
}
window.renderFlow=renderFlow;
/* v71 従来のタブ → 新しい画面のステップ・タブへ（全ページを新しい画面に統一） */
const TAB2FLOW={"諸元":[0,"main"],"下敷き":[2,"main"],"敷地・地形":[4,"site"],"形状":[4,"bldg"],"近隣":[4,"nb"],"仮設":[5,"main"],"施工/CAD":[5,"under"],"検討":[6,"main"]};
window.flowFromTab=(tab)=>{const m=TAB2FLOW[tab]||[5,"main"];FLOW.sub=FLOW.sub||{};FLOW.sub[STEPS[m[0]].key]=m[1];flowStart(m[0]);};
function classicWanted(){
 if(FLOW.allowOld)return true;
 try{if(localStorage.getItem("bimgen_classic")==="1")return true;}catch(e){}
 const b=document.body.classList;return b.contains("tutorial-mode")||b.contains("start-open");
}
const _rp=window.renderPanel;
if(typeof _rp==="function"&&!_rp._v71){
 window.renderPanel=function(){
  const r=_rp.apply(this,arguments);
  if(!FLOW.on){
   if(!classicWanted()){setTimeout(()=>{if(!FLOW.on&&!classicWanted())flowFromTab(U.tab);},0);}
   else if(FLOW.allowOld){const t=document.getElementById("tabs");if(t&&!t.querySelector(".to-new")){t.insertAdjacentHTML("afterbegin",`<button class="to-new" onclick="FLOW.allowOld=false;flowFromTab(U.tab)">新しい画面に戻る →</button>`);}}
  }
  return r;
 };
 window.renderPanel._v71=true;
}
const _openSheet=window.openSheet;
if(typeof _openSheet==="function"){
 window.openSheet=function(kind){
  if(kind==="catalog"&&!FLOW.on&&!classicWanted()){flowStart(5);return;}
  return _openSheet.apply(this,arguments);
 };
}
/* スマホ：パネルは下から引き出すシート。指で好きな高さに、勢いよく離すと3段（ちょい見せ／半分／全体）に吸い付き、高さは覚える */
const SHEET_KEY="bimgen_flow_sheet_h";
function sheetSnaps(){const H=innerHeight;return [150,Math.round(H*.5),Math.round(H-70)];}
function setSheetH(h,save){const p=$("#flowpanel");if(!p)return;const sn=sheetSnaps();h=Math.max(120,Math.min(sn[2],h));p.style.setProperty("--fsh",h+"px");if(save)try{localStorage.setItem(SHEET_KEY,String(h));}catch(e){}}
let _sd=null;
document.addEventListener("pointerdown",(e)=>{
 if(!FLOW.on)return;const g=e.target.closest&&e.target.closest(".fp-grab");if(!g)return;
 const p=$("#flowpanel");_sd={y0:e.clientY,h0:p.getBoundingClientRect().height,t0:performance.now(),y:e.clientY,t:performance.now(),v:0};
 try{g.setPointerCapture&&g.setPointerCapture(e.pointerId);}catch(_){}e.preventDefault();
},true);
document.addEventListener("pointermove",(e)=>{if(!_sd)return;const now=performance.now();_sd.v=(e.clientY-_sd.y)/Math.max(1,now-_sd.t);_sd.y=e.clientY;_sd.t=now;setSheetH(_sd.h0-(e.clientY-_sd.y0),false);},true);
document.addEventListener("pointerup",(e)=>{
 if(!_sd)return;const p=$("#flowpanel");let h=p.getBoundingClientRect().height;const sn=sheetSnaps();
 if(Math.abs(_sd.v)>0.6){ // 勢いよく離した：その方向の次の段へ
  h=_sd.v<0?(sn.find(x=>x>h+10)||sn[2]):([...sn].reverse().find(x=>x<h-10)||sn[0]);
 }else if(Math.abs(e.clientY-_sd.y0)<4){ // タップ：ちょい見せ⇔半分
  h=h<sn[1]-20?sn[1]:sn[0];
 }
 setSheetH(h,true);_sd=null;
},true);
function restoreSheet(){let h=NaN;try{h=+localStorage.getItem(SHEET_KEY);}catch(e){}setSheetH(h>0?h:Math.round(innerHeight*.5),false);}
// 3D操作・なぞり・切り取りの進み具合をパネルに反映（軽い監視）
setInterval(()=>{
 if(!FLOW.on)return;
 const pi=U.polyInput||{},c=U.under&&U.under._crop;
 const s=[FLOW.step,U.p.floors,U.under?.scaleOK,JSON.stringify(FLOW.sub||{}),FLOW.trace,pi.on?1:0,(pi.pts||[]).length,(U.site.poly||[]).length,(U.blocks||[]).length,(U.roads||[]).length,c?(c.on?1:0)+(c.a?1:0):"-",!!(U.under&&U.under.tex),U.under&&U.under.page,U.moveLayers?1:0,_cropped()?1:0,U.sel||"",(U.cobj||[]).map(c=>c.x+","+c.z+","+c.ry+","+c.size).join(";"),U.tw.fence?1:0,U.tw.mode,FLOW.cal.on?1:0,FLOW.cal.pts.length].join("|");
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
