/* BimGen tutorial.js — 体験チュートリアル（スタート画面「実案件で体験する」）
 * 本番と同じ画面（flow.js のパネル・手順バー）の中で、匿名化した実案件を 案件→図面→なぞる→仮設→検討 の順に1操作ずつ進める。
 * FLOW.guide に自分を登録し、パネルの中身・上の案内文・3Dの点の表示だけを差し替える。 */
(function(){
"use strict";
const T={i:0,n:0,busy:false};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const G=[ // flow=対応する本番のステップ番号
 {flow:0,t:"案件の情報",p:"都内・共同住宅12階の実案件を匿名化したものです。自分の案件でも、最初に入れるのはこれだけです。",hint:"内容を確認して「図面を読み込む」へ"},
 {flow:2,t:"図面を読み込む",p:"配置図のPDFや、スマホで撮った紙の図面を下に敷きます。ここではサンプル図面を使います。",hint:"「サンプル図面を読み込む」を押してください"},
 {flow:4,t:"建物の角をなぞる",p:"図面の上の青い点を 1 → 4 の順に押してください。形が閉じると、建物が立ち上がります。",hint:()=>"青い点 "+(T.n+1)+" を押してください"},
 {flow:5,t:"タワークレーンを置く",p:"12階建てが立ち上がりました。次は仮設です。青い点を押すと、自立ポール型のタワークレーンが建ちます。",hint:"青い点「TC」を押してください"},
 {flow:6,t:"計画が形になりました",p:"仮囲い・足場・生コン車・ポンプ車・朝顔まで置いた状態です。この先は自由に動かせます。",hint:"ドラッグで動かして、いろいろな角度から見られます"},
];
const corners=()=>{const b=REAL_DEMO.blocks[0],w=b.w/2,d=b.d/2;return [[-w,-d],[w,-d],[w,d],[-w,d]].map(p=>({x:b.dx+p[0],z:b.dz+p[1]}));};
function points(){
 if(T.i===2)return corners().map((p,k)=>Object.assign(p,{label:k+1,st:k<T.n?"done":k===T.n?"now":"next"}));
 if(T.i===3)return [{x:REAL_DEMO.tw.craneX,z:REAL_DEMO.tw.craneZ,label:"TC",st:"now"}];
 return [];
}
// 点は毎フレーム3Dの位置に合わせる（画面を動かしても、向きを変えてもずれない）
function layer(){
 let el=document.getElementById("tut-dots");const ps=FLOW.guide?points():[];
 if(!ps.length){if(el)el.remove();return;}
 if(!el){el=document.createElement("div");el.id="tut-dots";document.body.appendChild(el);}
 const key=T.i+"|"+T.n;
 if(el._k!==key){el._k=key;el.innerHTML='<svg aria-hidden="true"><polyline/></svg>'+ps.map((p,k)=>`<button class="${p.st}" ${p.st==="now"?"":"disabled"} aria-label="${T.i===3?"タワークレーンを置く":"建物の角 "+p.label}" onclick="tutHit(${k})">${p.label}</button>`).join("");}
 const r=renderer.domElement.getBoundingClientRect(),btn=el.querySelectorAll("button"),line=[];
 ps.forEach((p,k)=>{const v=new THREE.Vector3(p.x,.55,p.z).project(camera),x=r.left+(v.x+1)/2*r.width,y=r.top+(1-v.y)/2*r.height;
  btn[k].style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`;if(p.st==="done"&&T.i===2)line.push(x+","+y);});
 el.querySelector("polyline").setAttribute("points",line.join(" "));
}
function loop(){if(!FLOW.guide)return;layer();requestAnimationFrame(loop);}
function go(i){
 T.i=i;T.n=0;U.sel=null;U.moveLayers=false;
 if(i===0){U.layers.under=false;flowBird({instant:true});}
 if(i===1){U.layers.site=false;rebuild();flowTopView({x:0,z:0,w:34});}
 if(i===2){U.layers.under=true;U.layers.site=false;rebuild();flowTopView({x:-.8,z:1.5,w:26});}
 if(i===3){U.layers.under=false;U.layers.site=true;U.tw.mode="build";U.tw.step=10;U.cobj=[];rebuild();flowBird({duration:900});}
 if(i===4){const c=JSON.stringify(ctrl.theta);loadRealDemoState(false);ctrl.theta=JSON.parse(c);rebuild();flowBird({duration:900});}
 FLOW.step=G[i].flow;FLOW.ckf="todo";flowShow();
}
async function loadPlan(){
 if(T.busy)return;T.busy=true;flowShow();
 try{
  const res=await fetch("./tutorial-plan.pdf");if(!res.ok)throw new Error("PDF "+res.status);
  const buf=await res.arrayBuffer();if(!FLOW.guide)return;
  Object.assign(U.under,{raw:buf,pages:1,page:1,show:true,width:52,opacity:.94,rot:0,dx:0,dz:2.95});
  await renderPdfPage();T.busy=false;if(FLOW.guide)go(2);
 }catch(e){FLOW.err="サンプル図面を読み込めませんでした。通信を確認して、もう一度押してください。";}
 finally{T.busy=false;if(FLOW.guide)flowShow();}
}
window.tutHit=(k)=>{
 if(T.i===3){U.cobj=[JSON.parse(JSON.stringify(REAL_DEMO.cobj.find(c=>c.type==="towercrane")))];T.i=3.5;rebuild();flowShow();setTimeout(()=>{if(FLOW.guide)go(4);},1500);return;}
 if(T.i!==2||k!==T.n)return;
 T.n++;flowShow();
 if(T.n===4)setTimeout(()=>{if(!FLOW.guide||T.i!==2)return;U.blocks=JSON.parse(JSON.stringify(REAL_DEMO.blocks));go(3);},450);
};
window.tutNext=()=>{if(T.i===0)go(1);else if(T.i===1)loadPlan();};
window.tutEnd=(step)=>{
 FLOW.guide=null;layer();document.body.classList.remove("flow-guide");
 if(T.i!==4)loadRealDemoState(false);
 if(typeof saveDraft==="function")saveDraft();
 FLOW.sub={};flowStart(step==null?6:step);
};
window.startTutorial=()=>{
 loadRealDemoState(true);U.under.show=false;closeStart();
 T.n=0;T.busy=false;FLOW.sub={};document.body.classList.add("flow-guide");
 FLOW.guide={
  hint(){const h=T.i===3.5?"タワークレーンが建ちました":G[T.i].hint;return typeof h==="function"?h():h;},
  swallow:()=>T.i===2,        // なぞり中は図面が動かないよう、1本指の操作を止める
  html(err){
   const i=Math.floor(T.i),g=G[i],s=REAL_DEMO.p;
   const bar=`<div class="tut-bar" aria-label="${i+1} / ${G.length}">${G.map((_,k)=>`<i class="${k<i?"done":k===i?"now":""}"></i>`).join("")}</div>`;
   let body="",act="";
   if(i===0){body=`<dl class="fp-kv"><div><dt>用途</dt><dd>${E(s.use)}</dd></div><div><dt>規模</dt><dd>${s.struct}造 ${s.floors}階・${s.units}戸</dd></div><div><dt>高さ</dt><dd class="mono">${s.height} m</dd></div><div><dt>敷地面積</dt><dd class="mono">${s.siteArea} ㎡</dd></div><div><dt>前面道路</dt><dd class="mono">${REAL_DEMO.road.w} m</dd></div></dl>`;act=`<button class="fp-primary" onclick="tutNext()">図面を読み込む →</button>`;}
   if(i===1)act=`<button class="fp-primary" onclick="tutNext()" ${T.busy?"disabled":""}>${T.busy?"読み込み中…":"サンプル図面を読み込む →"}</button>`;
   if(i===2)body=`<ol class="fp-steps">${[1,2,3,4].map((n,k)=>`<li class="${k<T.n?"done":k===T.n?"now":"next"}"><i>${k<T.n?"✓":n}</i><span>角 ${n}</span></li>`).join("")}</ol>`;
   if(i===4){const c=collectChecks(),n=l=>c.filter(x=>x.lv===l).length;
    body=phaseHtml("工程")+`<div class="ck-sum">${[["ng","要検討"],["warn","注意"],["ok","OK"]].map(([k,l])=>`<div class="ck-chip ${k} on"><b>${n(k)}</b><span>${l}</span></div>`).join("")}</div>`;
    act=`<button class="fp-primary" onclick="tutEnd(5)">自由に置いてみる →<small>重機や仮設のミニチュアを、好きな所へ</small></button><button class="fp-secondary" onclick="tutEnd(6)">判定と検討シートを見る</button><button class="fp-link" onclick="tutEnd();v4NewProject()">自分の案件で始める</button>`;}
   return `${bar}<div class="fp-head"><small>体験 ${i+1} / ${G.length}</small><h1>${g.t}</h1><p>${g.p}</p></div>${body}${err}<div class="fp-grow"></div><div class="fp-actions">${act}${i<4?'<button class="fp-link" onclick="tutEnd()">とばして完成形を見る</button>':""}</div>`;
  }};
 flowStart(0);{const p=document.getElementById("flowpanel");if(p&&innerWidth<=820)p.style.setProperty("--fsh",Math.round(Math.max(innerHeight*.5,400))+"px");}go(0);requestAnimationFrame(loop);
};
})();
