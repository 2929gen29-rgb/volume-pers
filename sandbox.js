/* BimGen sandbox.js — ステップ6「仮設」の置く画面。トレイからミニチュアを取り出し、3Dの上で直接 掴む・回す・ブームを動かす。
 * 3Dの指・マウス操作は、この画面の間だけここで受け取る（app.js の選択時カメラ移動・自動吸着は働かせない）。
 * 1本指/左ドラッグ＝物の上なら移動、何もない所なら地面を掴んで動かす。2本指＝拡大・ひねって回転。右ドラッグ＝回り込む。 */
(function(){
"use strict";
const el=renderer.domElement,$=s=>document.querySelector(s);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const rad=d=>d*Math.PI/180,deg=r=>((r*180/Math.PI)%360+360)%360;
/* i = minis.webp の何番目か。画像は同じ3Dモデルを撮ったもの */
const MINI=[
 ["tower","タワー",[["towercrane","JCL015_H","JCL015 自立"],["towercrane","LC1000_7","LC-1000 7m"],["towercrane","LC1000_10","LC-1000 10m"],["towercrane","JCL008C_H","JCL008C 10m"],["towercrane","JCL010_H","JCL010 10m"],["towercrane","JCL012C_H","JCL012C 12m"],["towercrane","JCL07175_H","JCL07175 17m"],["towercrane","JCL021_H","JCL021C 21m"],["towercrane","JCL022_P","JCL022 22m"],["towercrane","JCL030_P","JCL030C 30m"],["towercrane","JCL055SK","JCL055SK 31m"],["towercrane","HUC450B","足場用 4.5m"],["towercrane","NSA406","足場用 6m"]]],
 ["lift","揚重",[["rough","25t","ラフター 25t"],["rough","13t","ラフター 13t"],["rough","50t","ラフター 50t"],["rough","70t","ラフター 70t"],["mcrane","at100","オールテレーン"],["mcrane","crawler55","クローラークレーン"],["mcrane","unic4","クレーン付き4t車"],["mcrane","kani3","かにクレーン"],["aerial","truck27","高所作業車 27m"],["aerial","scissor8","シザーリフト 8m"],["lsev","h20","ロングスパンEV"],["komalift","h16","コマリフト"]]],
 ["car","車両",[["mixer","8t","生コン車"],["mixer","10t","生コン車 大型"],["pump","m4t","ポンプ車 26m"],["pump","x39","ポンプ車 39m"],["truck","2t","ダンプ 2t"],["truck","4t","ダンプ 4t"],["truck","10t","ダンプ 10t"],["truck","semi","トレーラー"],["works","flat","平ボディ"],["works","box4","箱車 4t"],["works","wing","大型ウイング"],["works","kei","軽トラック"],["works","selfl","回送車"],["works","packer","パッカー車"],["works","water","散水車"],["works","vac","吸引車"]]],
 ["mach","重機",[["backhoe","01","バックホウ 0.1"],["backhoe","02","バックホウ 0.28"],["backhoe","045","バックホウ 0.45"],["backhoe","08","バックホウ 0.8"],["works","breaker","解体機"],["works","dozer","ブルドーザー"],["works","loader","ホイールローダー"],["works","carrier","クローラー運搬車"],["works","fork","フォークリフト"],["works","roller","振動ローラー"],["works","finisher","舗装機"],["found","bg","杭打機"]]],
 ["temp","仮設",[["fence","","仮囲い"],["scaffold","","足場"],["asagao","p20","朝顔"],["stage","s","乗入れ構台"],["temp","gate","ゲート"],["temp","hut","詰所"],["temp","plate","敷鉄板"],["safepath","6m","安全通路"],["guard","std","警備員"],["guard","worker","作業員"]]],
 ["gear","道具",[["gear","cone","カラーコーン"],["gear","barricade","バリケード"],["gear","sign","工事看板"],["gear","light","投光機"],["gear","genset","発電機"],["gear","toilet","仮設トイレ"],["gear","rebar","鉄筋の束"],["gear","hbeam","鉄骨"],["gear","form","型枠パネル"],["gear","rack","足場材ラック"],["gear","flecon","フレコン"],["gear","bin","産廃コンテナ"],["gear","bucket","生コンバケット"]]],
 ["env","街",[["nb","","隣の建物"],["general","car","乗用車"],["general","taxi","タクシー"],["general","keicar","軽自動車"],["general","van","ワンボックス"],["general","deliv","宅配トラック"],["general","bus","路線バス"],["general","patrol","パトカー"],["general","ambul","救急車"],["general","pumper","消防ポンプ車"],["general","ladder","消防はしご車"],["general","bike","自転車"],["guard","ped","歩行者"],["obstacle","tree","街路樹"],["obstacle","powerline","架線"],["obstacle","signal","信号・標識"],["obstacle","padmount","地上トランス"]]],
];
const LIST=MINI.flatMap(g=>g[2]);window.SANDBOX_LIST=LIST;
const COLS=7,ROWS=Math.ceil(LIST.length/COLS);
const S={cat:"tower",open:false,list:false,tip:true,news:null,base:null,min:false};
try{S.min=localStorage.getItem("bimgen_sb_min")==="1";}catch(e){}
const ptr=new Map();let act=null,ring=null;

/* ── データ ── */
const obj=k=>!k?null:k.startsWith("co:")?U.cobj[+k.slice(3)]:k.startsWith("nb:")?U.nbs[+k.slice(3)]:null;
const nameOf=k=>{const c=obj(k);if(!c)return "";if(k.startsWith("nb:"))return "隣の建物";const t=COBJ_TYPES[c.type]||{};const m=LIST.find(x=>x[0]===c.type&&x[1]===c.size)||LIST.find(x=>x[0]===c.type&&c.type!=="temp"&&c.type!=="obstacle");return m?m[2]:(t.label||c.type);};
function make(type,size,x,z){
 if(type==="nb"){U.nbs.push({x,z,w:10,d:10,h:20,ry:0});return "nb:"+(U.nbs.length-1);}
 if(U.tw.mode==="plan"&&type!=="obstacle")U.tw.mode="build";
 if(type==="lsev"){const H=posv(U.p.height,20);size=H>32?"h45":H>20?"h32":"h20";}
 const c=newCO(type,size,x,z);
 if(type!=="asagao")c.phase="all";           // 工程を切り替えても、置いた物は消えない（朝顔だけは建物が要る）
 U.cobj.push(c);const i=U.cobj.length-1;if(type==="asagao")snapAsagao(i);return "co:"+i;
}
/* 従来の設定で出ているクレーン等は、掴んだ時に同じ機種・位置のミニチュアへ置き換える */
function adopt(k){
 const t=U.tw,m={crane:()=>{const s=craneSpec(t.craneModel)||{};t.crane=false;return Object.assign(newCO("towercrane",t.craneModel,numv(t.craneX,0),numv(t.craneZ,0)),{h:Math.min(s.maxInstallH||51,Math.max(s.selfH||20,posv(U.p.height,20)+3)),jibRy:numv(t.craneRot,0)});},
  ev:()=>{t.ev=false;return Object.assign(newCO("lsev",posv(U.p.height,20)>32?"h45":"h32",numv(t.evX,0),numv(t.evZ,0)),{ry:numv(t.evRy,0)});},
  mixer:()=>{t.mixer=false;return Object.assign(newCO("mixer","8t",numv(t.mixX,0),numv(t.mixZ,0)),{ry:numv(t.mixRy,0)});},
  rough:()=>{t.rough=false;return Object.assign(newCO("rough","25t",numv(t.rufX,0),numv(t.rufZ,0)),{ry:numv(t.rufRy,0)});}}[k];
 if(!m)return k;const c=m();c.phase="all";U.cobj.push(c);rebuild();return "co:"+(U.cobj.length-1);
}

/* ── 掴む対象を探す：まず真下、なければ指先の近く（小さい物でも掴みやすく） ── */
const LEG=["crane","ev","mixer","rough"],rc=new THREE.Raycaster();
function pick(e){
 const r=el.getBoundingClientRect();rc.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},camera);
 const keys=Object.keys(dragMap).filter(k=>/^co:|^nb:|^blk:/.test(k)||LEG.includes(k));
 const hit=rc.intersectObjects(keys.map(k=>dragMap[k]),true).find(h=>h.object.isMesh&&!(h.object.material&&h.object.material.transparent&&h.object.material.opacity<.35)&&!/Ring|Plane/.test(h.object.geometry.type));
 if(hit){let o=hit.object;while(o&&!keys.some(k=>dragMap[k]===o))o=o.parent;const k=keys.find(q=>dragMap[q]===o);
  if(k&&!k.startsWith("blk:")&&(!k.startsWith("nb:")||U.sel===k))return k;if(k&&k.startsWith("nb:"))S._tapNb=k;}
 let best=null,bd=e.pointerType==="touch"?34:14;
 keys.filter(k=>k.startsWith("co:")).forEach(k=>{const g=dragMap[k],v=new THREE.Vector3(g.position.x,g.position.y+1,g.position.z).project(camera),d=Math.hypot((v.x+1)/2*r.width+r.left-e.clientX,(1-v.y)/2*r.height+r.top-e.clientY);if(d<bd){bd=d;best=k;}});
 return best;
}
/* 指で隠れないよう、取り出し中は指先より少し上に置く */
const gp=(x,y)=>groundPoint({clientX:x,clientY:y});
const trayTop=()=>{const t=$("#sb-tray");return t?t.getBoundingClientRect().top:innerHeight;};

/* ── 重なり ── */
const CARS={mcrane:1,aerial:1,works:1,general:1,rough:1,mixer:1,pump:1,truck:1,backhoe:1,found:1};
const SOLID=Object.assign({towercrane:1,lsev:1,komalift:1},CARS),isSolid=c=>SOLID[c.type]||(c.type==="gear"&&!cobjIsSmall(c))||(c.type==="temp"&&c.size==="hut")||(c.type==="obstacle"&&!/manhole|powerline/.test(c.size));
function quad(o){const w=posv(o.w,2)/2,d=posv(o.d,2)/2,a=rad(numv(o.ry,0)),c=Math.cos(a),s=Math.sin(a);return [[-w,-d],[w,-d],[w,d],[-w,d]].map(([x,z])=>({x:numv(o.x,0)+x*c+z*s,z:numv(o.z,0)-x*s+z*c}));}
const inside=(P,p)=>{let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)r=!r;}return r;};
const cross=(a,b,c,d)=>{const o=(p,q,r)=>(q.x-p.x)*(r.z-p.z)-(q.z-p.z)*(r.x-p.x);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0;};
const hitPoly=(A,B)=>A.some(p=>inside(B,p))||B.some(p=>inside(A,p))||A.some((a,i)=>B.some((b,j)=>cross(a,A[(i+1)%A.length],b,B[(j+1)%B.length])));
const foot=o=>{const z=cobjSize(o.type,o.size)||{},k=o.type==="obstacle"&&o.size==="tree"?.35:1;return Object.assign({},o,{w:posv(o.w,z.w)*k,d:posv(o.d,z.d)*k});}; // 街路樹は枝でなく幹まわりで見る
function hits(i,all){ // all＝置く場所探し用（車両以外も、相手を問わず調べる）
 const c=U.cobj[i];if(!c||!(CARS[c.type]||all&&(isSolid(c)||c.type==="stage"))||!cobjVisibleInPhase(c,U.tw.mode))return [];
 const q=quad(c),out=[];
 if(["steel","build","plan"].includes(U.tw.mode))(U.blocks||[]).forEach(b=>{if(posv(b.f1,1)<2&&hitPoly(q,blockFaces(b).map(f=>f.a)))out.push("建物");});
 (U.nbs||[]).forEach(n=>{if(hitPoly(q,quad(n)))out.push("隣の建物");});
 U.cobj.forEach((o,j)=>{if(j!==i&&(all||j>i||!CARS[o.type])&&isSolid(o)&&cobjVisibleInPhase(o,U.tw.mode)&&hitPoly(q,quad(foot(o))))out.push(nameOf("co:"+j));});
 return [...new Set(out)];
}
window.overlapChecks=()=>(U.cobj||[]).flatMap((c,i)=>hits(i).map(h=>({cat:"配置",label:`重なり：${nameOf("co:"+i)}`,val:"相手："+h,lv:"ng",note:"位置か向きを変える",ref:"co:"+i})));

/* ── 判定が変わったら、置いた直後に知らせる ── */
const checksNow=()=>{try{return collectChecks().filter(c=>c.lv==="ng"||c.lv==="warn");}catch(e){return [];}};
const ck=c=>c.lv+"|"+c.label;
function judge(tell){
 const now=checksNow(),old=S.base||now;S.base=now;
 if(tell){const a=now.filter(c=>!old.some(o=>ck(o)===ck(c))),b=old.filter(o=>!now.some(c=>c.label===o.label));
  S.news=a[0]?{lv:a[0].lv,t:a[0].label,v:a[0].val}:b[0]?{lv:"ok",t:"解決："+b[0].label,v:""}:null;clearTimeout(S.nt);if(S.news)S.nt=setTimeout(()=>{S.news=null;ui();},4200);}
}
function done(tell){delete S._face;U.sel&&!obj(U.sel)&&(U.sel=null);rebuild();judge(tell);ui();}

/* ── 地面の影（置く位置と向き。重なると赤） ── */
function shade(k){
 if(ring){scene.remove(ring);ring.geometry.dispose();ring.material.dispose();ring=null;}
 const c=obj(k);if(!c)return;const sz=k.startsWith("co:")?cobjSize(c.type,c.size)||{}:c,bad=k.startsWith("co:")&&hits(+k.slice(3)).length;
 ring=new THREE.Mesh(new THREE.PlaneGeometry(posv(c.w,sz.w)+.5,posv(c.d,sz.d)+.5),new THREE.MeshBasicMaterial({color:bad?0xD9382E:0x1F6FEB,transparent:true,opacity:.42,depthWrite:false}));
 ring.rotation.order="YXZ";ring.rotation.set(-Math.PI/2,rad(numv(c.ry,0)),0);ring.position.set(numv(c.x,0),.32,numv(c.z,0));ring.renderOrder=9;scene.add(ring);
}
function carry(k,x,z){
 const c=obj(k);if(!c)return;c.x=+x.toFixed(2);c.z=+z.toFixed(2);
 if(c.type==="asagao"){const w=c.w;snapAsagao(+k.slice(3));if(S._face!==c.ry+"|"+c.w||w!==c.w){S._face=c.ry+"|"+c.w;rebuild();}}
 else if(act&&act.fresh&&CARS[c.type]){const h=nearestRoadHeading(c.x,c.z);if(h!=null)c.ry=h;}
 const g=dragMap[k];if(g){if(act&&act.y==null)act.y=g.position.y;g.position.set(c.x,(act?act.y:0)+(c.type==="asagao"?0:.7),c.z);g.rotation.y=rad(numv(c.ry,0));}
 shade(k);
}
function stopTween(){try{_camTween=null;_selCamBase=null;_selCamKey=null;}catch(e){}}

/* ── 3Dの操作 ── */
const active=()=>typeof flowBox==="function"&&flowBox();
document.addEventListener("pointerdown",e=>{
 if(!active()||e.target!==el||(e.pointerType==="mouse"&&e.button===1))return;
 e.stopPropagation();stopTween();U.auto=false;S.list=false;
 try{el.setPointerCapture(e.pointerId);}catch(_){}
 ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(ptr.size===2){if(act&&act.t==="obj"&&act.moved)release();const q=span([...ptr.values()]);act={t:"two",mode:null,s:q,...q};return;}
 if(ptr.size>2)return;
 if(e.button===2){act={t:"orbit"};return;}
 S._tapNb=null;let k=pick(e);
 act={t:k?"obj":"pan",k,sx:e.clientX,sy:e.clientY,moved:false};
},true);
document.addEventListener("pointermove",e=>{
 const q=ptr.get(e.pointerId);if(!q)return;if(!active()){ptr.clear();act=null;return;}
 e.stopPropagation();const px=q.x,py=q.y;q.x=e.clientX;q.y=e.clientY;if(!act)return;
 if(act.t==="two"){two([...ptr.values()]);return;}
 if(act.t==="orbit"){orbit(e.clientX-px,e.clientY-py);return;}
 if(!act.moved){if(Math.hypot(e.clientX-act.sx,e.clientY-act.sy)<(e.pointerType==="touch"?9:4))return;act.moved=true;
  if(act.t==="obj"){snapshot();act.k=adopt(act.k);const c=obj(act.k),g=gp(act.sx,act.sy);act.off=[numv(c.x,0)-g.x,numv(c.z,0)-g.z];U.sel=act.k;S.open=false;document.body.classList.add("sb-hold");ui();}}
 if(act.t==="pan"){slide(px,py,e.clientX,e.clientY);return;}
 const g=gp(e.clientX,e.clientY);if(far(g))return;carry(act.k,g.x+act.off[0],g.z+act.off[1]);over(e);
},true);
const far=g=>!isFinite(g.x)||Math.hypot(g.x-ctrl.cx,g.z-ctrl.cz)>400;
function slide(x0,y0,x1,y1){const a=gp(x0,y0),b=gp(x1,y1);if(far(a)||far(b)){panBy(x0-x1,y0-y1);return;}const m=ctrl.r*.2,c=v=>Math.max(-m,Math.min(m,v));ctrl.cx-=c(b.x-a.x);ctrl.cz-=c(b.z-a.z);}
/* 2本指：そろえて滑らせる＝見る向き（左右で回る・上下で傾く）／開閉・ひねり＝拡大と回転（指の間の場所を中心に） */
const span=p=>({d:Math.max(20,Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)),a:Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x),m:[(p[0].x+p[1].x)/2,(p[0].y+p[1].y)/2]});
const turn=(a,b)=>{let d=a-b;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d;};
function two(p){
 if(p.length<2)return;const q=span(p),o=act.s,pinch=Math.abs(q.d-o.d),tw=Math.abs(turn(q.a,o.a))*q.d/2,mv=Math.hypot(q.m[0]-o.m[0],q.m[1]-o.m[1]);
 if(!act.mode){if(Math.max(pinch,tw,mv)<12)return;act.mode=mv>Math.max(pinch,tw)?"look":"zoom";if(act.mode==="zoom")act.at=spot(o.m[0],o.m[1]);Object.assign(act,q);return;}
 if(act.mode==="look"&&pinch>60){act.mode="zoom";act.at=spot(q.m[0],q.m[1]);}
 if(act.mode==="look")orbit(q.m[0]-act.m[0],q.m[1]-act.m[1]);
 else{zoomAt(act.at,act.d/q.d);ctrl.theta-=turn(q.a,act.a);stick(act.at,q.m[0],q.m[1]);}
 Object.assign(act,q);
}
/* 拡大は「見ている所」へ寄る：画面上のその点（建物・置いた物・地面）を動かさずに近づく */
const NEAR=2.5,FAR=600;
function spot(x,y){
 const r=el.getBoundingClientRect();rc.setFromCamera({x:(x-r.left)/r.width*2-1,y:1-(y-r.top)/r.height*2},camera);
 const h=rc.intersectObjects(Object.values(dragMap),true).find(h=>h.object.isMesh&&!(h.object.material&&h.object.material.transparent&&h.object.material.opacity<.35)&&!/Ring|Plane/.test(h.object.geometry.type));
 if(h){let o=h.object,k=null;while(o&&!k){k=o.userData&&o.userData.dragKey;o=o.parent;}return {x:h.point.x,y:Math.max(0,h.point.y),z:h.point.z,k};}
 const g=gp(x,y);return far(g)?{x:ctrl.cx,y:ctrl.ty,z:ctrl.cz}:{x:g.x,y:0,z:g.z};
}
function zoomed(at,k,r0){const a=ctrl,r=Math.min(FAR,Math.max(NEAR,(r0||a.r)*k)),q=r/a.r;return {r,cx:at.x+(a.cx-at.x)*q,cz:at.z+(a.cz-at.z)*q,ty:Math.min(80,Math.max(.4,at.y+(a.ty-at.y)*q))};}
function zoomAt(at,k){Object.assign(ctrl,zoomed(at,k));}
/* つまんだ点が、いつも指の間に来るように合わせる */
function stick(at,x,y){
 const c=ctrl,r=el.getBoundingClientRect();camera.position.set(c.cx+c.r*Math.sin(c.phi)*Math.cos(c.theta),c.ty+c.r*Math.cos(c.phi),c.cz+c.r*Math.sin(c.phi)*Math.sin(c.theta));camera.lookAt(c.cx,c.ty,c.cz);camera.updateMatrixWorld();
 rc.setFromCamera({x:(x-r.left)/r.width*2-1,y:1-(y-r.top)/r.height*2},camera);const d=rc.ray.direction,o=rc.ray.origin;if(d.y>-.06)return;const t=(at.y-o.y)/d.y;if(!(t>0)||t>c.r*6)return;c.cx+=at.x-(o.x+d.x*t);c.cz+=at.z-(o.z+d.z*t);
}
let _wz=null;
document.addEventListener("wheel",e=>{if(!active()||e.target!==el)return;e.preventDefault();e.stopPropagation();stopTween();U.auto=false;
 if(!_wz||e.timeStamp-_wz.t>250||Math.hypot(e.clientX-_wz.x,e.clientY-_wz.y)>6)_wz={at:spot(e.clientX,e.clientY),x:e.clientX,y:e.clientY};_wz.t=e.timeStamp;
 zoomAt(_wz.at,Math.exp(Math.max(-120,Math.min(120,e.deltaY*(e.deltaMode?30:1)))*.0016));},{capture:true,passive:false});
/* 2回押す：置いた物ならそれが画面に収まる大きさまで寄る／地面ならその場所へ2倍 */
function closeUp(k,x,y){
 const c=obj(k);if(!c){const p=spot(x,y);if(p.k&&/^blk:/.test(p.k))return;cameraTween(zoomed(p,.5),320);return;}
 const g=dragMap[k],b=new THREE.Box3();if(g)g.traverse(o=>{if(o.isMesh&&!/Ring|Plane/.test(o.geometry.type)&&!(o.material.transparent&&o.material.opacity<.35))b.expandByObject(o);});if(b.isEmpty())return;
 const s=b.getSize(new THREE.Vector3()),m=b.getCenter(new THREE.Vector3());cameraTween({cx:m.x,cz:m.z,ty:Math.max(.4,m.y),r:Math.max(4,Math.max(s.x,s.y*1.25,s.z)*2.1)},420);
}
function orbit(dx,dy){ctrl.theta-=dx*.006;ctrl.phi=Math.min(1.5,Math.max(.02,ctrl.phi-dy*.004));FLOW.view=ctrl.phi<.2?"top":"bird";}
function over(e){const o=e.clientY>trayTop();if(act.over!==o){act.over=o;document.body.classList.toggle("sb-bin",o);ui();}}
function release(){
 const a=act;act=null;document.body.classList.remove("sb-hold","sb-bin");shade(null);
 if(!a||!a.moved||!a.k)return;
 if(a.over){U.sel=a.k;drop1();if(a.fresh)S.news=null;return;}
 U.sel=a.k;S.tip=false;done(true);
}
const drop1=()=>{const k=U.sel;if(!k)return;if(k.startsWith("nb:"))U.nbs.splice(+k.slice(3),1);else U.cobj.splice(+k.slice(3),1);U.sel=null;S.open=false;done(true);};
function up(e){
 if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);if(!active()&&!act)return;e.stopPropagation();
 if(!act)return;if(act.t==="two"){if(!ptr.size)act=null;return;}
 if(act.moved){release();return;}
 const a=act;act=null;if(a.t==="orbit"||e.type==="pointercancel")return;
 const L=S._last;S._last={t:e.timeStamp,x:e.clientX,y:e.clientY};
 if(L&&e.timeStamp-L.t<420&&Math.hypot(e.clientX-L.x,e.clientY-L.y)<26){S._last=null;closeUp(a.k||S._tapNb||null,e.clientX,e.clientY);return;}
 let k=a.k||S._tapNb||null;if(k)k=adopt(k);
 if(U.sel!==k||!k){U.sel=k;S.open=false;rebuild();}ui();
}
document.addEventListener("pointerup",up,true);document.addEventListener("pointercancel",up,true);
document.addEventListener("change",e=>{if(active()&&e.target.closest&&e.target.closest("#sb-card"))setTimeout(()=>done(true),30);});
el.addEventListener("contextmenu",e=>{if(active())e.preventDefault();});

/* ── トレイから取り出す：上へ引くと出てくる／押すだけなら画面の中央へ ── */
document.addEventListener("pointerdown",e=>{
 const b=active()&&e.target.closest&&e.target.closest("#sb-tray .sb-it");if(!b||(e.pointerType==="mouse"&&e.button))return;
 const m=LIST[+b.dataset.i],id=e.pointerId,sx=e.clientX,sy=e.clientY,touch=e.pointerType==="touch",lift=touch?54:0;let made=false,end=false;
 if(m[0]==="fence"||m[0]==="scaffold")return;          // 敷地・建物に付く物は押すだけ
 if(!touch)e.preventDefault();
 const mv=ev=>{if(ev.pointerId!==id||end)return;
  if(!made){if(ev.clientY>trayTop()-(touch?-24:2)||Math.hypot(ev.clientX-sx,ev.clientY-sy)<8)return;
   const g=gp(ev.clientX,ev.clientY-lift);if(far(g))return;snapshot();stopTween();const k=make(m[0],m[1],g.x,g.z);made=true;U.sel=k;S.open=false;act={t:"obj",k,moved:true,fresh:true,off:[0,0]};document.body.classList.add("sb-hold");rebuild();ui();}
  if(ev.cancelable)ev.preventDefault();const g=gp(ev.clientX,ev.clientY-lift);if(!far(g))carry(act.k,g.x,g.z);over(ev);};
 const fin=ev=>{if(ev.pointerId!==id||end)return;end=true;document.removeEventListener("pointermove",mv,true);document.removeEventListener("pointerup",fin,true);document.removeEventListener("pointercancel",fin,true);
  if(made){S._eat=Date.now();release();}};
 document.addEventListener("pointermove",mv,true);document.addEventListener("pointerup",fin,true);document.addEventListener("pointercancel",fin,true);
},true);
window.sbTap=i=>{
 if(S._eat&&Date.now()-S._eat<350)return;const m=LIST[i];snapshot();stopTween();
 if(m[0]==="fence"){U.tw.fence=!U.tw.fence;if(U.tw.fence&&U.site.active!==false&&Array.isArray(U.site.poly)&&U.site.poly.length>2)fenceFromSite(1);S.tip=false;done(true);return;}
 if(m[0]==="scaffold"){U.tw.scaffold=!U.tw.scaffold;S.tip=false;done(true);return;}
 // 画面の中央（立体のときは建物の手前側）から、空いている所を外へ探す
 const v=area(),g=gp((v.l+v.r)/2,v.t+(v.b-v.t)*((FLOW.view||"bird")==="top"?.5:.74));let k=make(m[0],m[1],g.x,g.z);const c=obj(k),i2=+k.slice(3);
 if(c.type!=="towercrane"&&k.startsWith("co:"))for(let n=0;n<90&&hits(i2,true).length;n++){const a=n*2.4,r=1.6*Math.sqrt(n+1);c.x=+(g.x+Math.cos(a)*r).toFixed(1);c.z=+(g.z+Math.sin(a)*r).toFixed(1);const h=CARS[c.type]?nearestRoadHeading(c.x,c.z):null;if(h!=null)c.ry=h;}
 U.sel=k;S.tip=false;S.open=false;done(true);
};
const area=()=>({l:0,r:innerWidth,t:100,b:trayTop()});

/* ── 回す・ブームを引っ張る（選んだ物のまわりに出る2つのつまみ） ── */
const PV=c=>{const z=c.type==="mcrane"||c.type==="aerial"?fleetPivot(c):c.type==="rough"?posv(c.d,11)*.05:c.type==="pump"?-posv(c.d,9.8)/2+2.55:0,a=rad(numv(c.ry,0));return {x:numv(c.x,0)+z*Math.sin(a),z:numv(c.z,0)+z*Math.cos(a)};};
const TIP={rough:{k:"boomRy",f:(x,z)=>Math.atan2(-x,-z),p:[["boomPct",0,100],["boomAngle",0,82]]},backhoe:{k:"boomRy",f:(x,z)=>Math.atan2(-x,-z),p:[["armPct",0,100],["boomAngle",-20,60]]},pump:{k:"boomRy",f:(x,z)=>Math.atan2(x,z),p:[["boomPct",0,100],["boomAngle",0,90]]},towercrane:{k:"jibRy",f:(x,z)=>Math.atan2(-z,x),p:[["jibAng",15,80]]}};
TIP.mcrane=TIP.rough;TIP.aerial={k:"boomRy",f:TIP.rough.f,p:[["boomPct",0,100],["boomAngle",-12,80]]};
const spinable=k=>{const c=obj(k);return c&&!["asagao","towercrane","guard"].includes(c.type);};
function tipPos(c){const T=TIP[c.type];if(!T)return null;const r=cobjReach(c);if(!r)return null;const p=PV(c),a=rad(numv(c.ry,0)+numv(c[T.k],0)),d=c.type==="pump"?[Math.sin(a),Math.cos(a)]:c.type==="towercrane"?[Math.cos(a),-Math.sin(a)]:[-Math.sin(a),-Math.cos(a)];return {x:p.x+d[0]*r.reach,z:p.z+d[1]*r.reach,r:r.reach,max:r.max};}
function aim(c,x,z){
 const T=TIP[c.type],p=PV(c),dx=x-p.x,dz=z-p.z;c[T.k]=Math.round(deg(T.f(dx,dz))-numv(c.ry,0)+720)%360;
 const max=(cobjReach(c)||{}).max||99,D=Math.min(max,Math.hypot(dx,dz)),err=()=>Math.abs(cobjReach(c).reach-D);
 for(const [k,lo,hi] of T.p){const cur=c[k];let b=cur==null?lo:cur,be=1e9;for(let v=lo;v<=hi;v+=1){c[k]=v;const e=err()+Math.abs(v-(cur==null?v:cur))*.0005;if(e<be){be=e;b=v;}}c[k]=b;if(be<.5)break;}
}
function grip(id,fn){
 let b=$("#"+id);if(b)return b;b=document.createElement("button");b.id=id;b.className="sb-grip";document.body.appendChild(b);
 b.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();
  const L=S._last;if(L&&e.timeStamp-L.t<420&&Math.hypot(e.clientX-L.x,e.clientY-L.y)<26){S._last=null;closeUp(U.sel,e.clientX,e.clientY);return;}   // 選んだ直後に出たつまみの上で2回目を押した場合
  snapshot();stopTween();b.setPointerCapture(e.pointerId);b._on=true;document.body.classList.add("sb-turn");});
 b.addEventListener("pointermove",e=>{if(!b._on)return;const g=gp(e.clientX,e.clientY);if(!far(g))fn(g);});
 const end=()=>{if(!b._on)return;b._on=false;document.body.classList.remove("sb-turn");shade(null);S.tip=false;done(true);};b.addEventListener("pointerup",end);b.addEventListener("pointercancel",end);return b;
}
const BACK=c=>c.type==="pump"?180:0;
function grips(){
 const c=obj(U.sel),show=active()&&c&&!(act&&act.moved)&&!S.open;
 const spin=grip("sb-spin",g=>{const o=obj(U.sel);o.ry=Math.round((deg(Math.atan2(g.x-numv(o.x,0),g.z-numv(o.z,0)))-BACK(o)+360)/5)*5%360;const m=dragMap[U.sel];if(m)m.rotation.y=rad(o.ry);shade(U.sel);});
 const tip=grip("sb-tip2",g=>{aim(obj(U.sel),g.x,g.z);rebuildThrottled();});
 const put=(b,p,t,av)=>{if(!p){b.style.display="none";return null;}const v=new THREE.Vector3(p.x,.3,p.z).project(camera),r=el.getBoundingClientRect();let x=(v.x+1)/2*r.width+r.left,y=(1-v.y)/2*r.height+r.top;x=Math.max(28,Math.min(innerWidth-28,x));y=Math.max(124,Math.min(trayTop()-(($("#sb-act")||{}).offsetHeight||0)-34,y));if(av){const dx=x-av[0],dy=y-av[1],d=Math.hypot(dx,dy);if(d<62){const a=d<4?0:Math.atan2(dy,dx);x=av[0]+Math.cos(a)*62;y=av[1]+Math.sin(a)*62;}}
  b.style.display="";b.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`;if(b._t!==t){b._t=t;b.innerHTML=t;}return [x,y];};
 if(!show){put(spin);put(tip);return;}
 const L=posv(c.d,(cobjSize(c.type,c.size)||{}).d)/2+2.4,a=rad(numv(c.ry,0)+BACK(c)),t=tipPos(c);
 const at=put(tip,t,t?`<b>${t.r.toFixed(1)}</b>m`:"");
 put(spin,spinable(U.sel)?{x:numv(c.x,0)+Math.sin(a)*L,z:numv(c.z,0)+Math.cos(a)*L}:null,spin._on?Math.round(numv(c.ry,0))+"°":'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 12a7 7 0 0 1 12-5l2 2M19 4v5h-5M19 12a7 7 0 0 1-12 5l-2-2M5 20v-5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',spin._on?null:at);
 spin.setAttribute("aria-label","引っ張って向きを変える");
 tip.setAttribute("aria-label","引っ張ってブームを動かす");tip.classList.toggle("max",!!(t&&t.max&&t.r>t.max-.3));
}

/* ── 画面の部品 ── */
const thumb=i=>`<i class="sb-pic" style="background-position:${(i%COLS)/(COLS-1)*100}% ${ROWS>1?Math.floor(i/COLS)/(ROWS-1)*100:0}%"></i>`;
const PH=[["demo","解体"],["retain","山留め"],["pile","杭"],["steel","鉄骨"],["build","躯体"],["plan","完成"]];
const ic={more:"M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4"};
const svg=p=>`<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${p}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function setHtml(id,html,cls){let d=$("#"+id);if(!html){if(d)d.remove();return null;}if(!d){d=document.createElement("div");d.id=id;document.body.appendChild(d);}d.className=cls||"";if(d._h!==html){d._h=html;d.innerHTML=html;}return d;}
function ui(){
 if(!active()){["sb-tray","sb-top","sb-side","sb-act","sb-card","sb-say"].forEach(i=>setHtml(i,""));["sb-spin","sb-tip2"].forEach(i=>{const b=$("#"+i);if(b)b.style.display="none";});return;}
 if(!S.base)judge();
 const n=l=>S.base.filter(c=>c.lv===l).length,k=U.sel,c=obj(k),hold=!!(act&&act.moved&&act.t==="obj");
 const r0=$("#sb-tray .sb-row"),sx0=r0?r0.scrollLeft:0;
 const tray=setHtml("sb-tray",`<div class="sb-cats" role="tablist">${MINI.map(g=>`<button role="tab" aria-selected="${S.cat===g[0]}" class="${S.cat===g[0]?"on":""}" onclick="sbCat('${g[0]}')">${g[1]}</button>`).join("")}<button class="sb-fold" aria-expanded="${!S.min}" onclick="sbFold()"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 ${S.min?"15l6-6 6 6":"9l6 6 6-6"}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>${S.min?"重機・車両などの一覧を出す":"<span>一覧を</span>しまう"}</button></div>
  <div class="sb-row" role="list">${MINI.find(g=>g[0]===S.cat)[2].map(m=>{const i=LIST.indexOf(m),on=(m[0]==="fence"&&U.tw.fence)||(m[0]==="scaffold"&&U.tw.scaffold);return `<button class="sb-it${on?" on":""}" role="listitem" data-i="${i}" data-m="${m[0]}|${m[1]}" onclick="sbTap(${i})">${thumb(i)}<b>${m[2]}</b></button>`;}).join("")}</div><div class="sb-bar" aria-hidden="true"><button tabindex="-1" data-d="-1">‹</button><div class="sb-track"><i></i></div><button tabindex="-1" data-d="1">›</button></div><div class="sb-binmsg">ここで離すと片付けます</div>`,S.min?"min":"");
 {const r=tray&&tray.querySelector(".sb-row");if(r&&r!==r0)r.scrollLeft=tray._cat===S.cat?sx0:0;if(tray)tray._cat=S.cat;bar();}
 setHtml("sb-top",`<button class="sb-judge ${n("ng")?"ng":n("warn")?"warn":"ok"}" aria-expanded="${S.list}" onclick="sbList()">${n("ng")||n("warn")?`<span>要検討 <b>${n("ng")}</b></span><span>注意 <b>${n("warn")}</b></span>`:"<span>問題なし</span>"}</button>
  <label class="sb-phase"><span>工程</span><select aria-label="工程" onchange="sbPhase(this.value)">${PH.map(([a,b])=>`<option value="${a}" ${U.tw.mode===a?"selected":""}>${b}</option>`).join("")}</select></label>
  ${S.list?`<div class="sb-list">${S.base.length?S.base.slice(0,8).map((x,i)=>`<button onclick="sbSee(${i})"><em class="${x.lv}">${x.lv==="ng"?"要検討":"注意"}</em><span><b>${E(x.label)}</b><small>${E(x.val)}</small></span></button>`).join(""):"<p>要検討・注意の項目はありません。</p>"}<button class="sb-more" onclick="flowGo(6)">くわしい検証を開く →</button></div>`:""}`);
 if(tray)document.documentElement.style.setProperty("--sbt",tray.offsetHeight+"px");
 const top=(FLOW.view||"bird")==="top";
 setHtml("sb-side",`<button onclick="sbView()">${top?"立体":"真上"}</button><button id="sb-dial" aria-label="向きを変える。引くと回り、押すと45度回ります" title="引くと回る・押すと45度">${'<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true"><circle cx="28" cy="28" r="21" fill="none" stroke="#C9D4E3" stroke-width="5" stroke-dasharray="2.5 6.75"/><path d="M28 2.5l5.5 9h-11z" fill="#1F5FD6"/><path d="M19 28h18M23 24l-4 4 4 4M33 24l4 4-4 4" fill="none" stroke="#13213A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'}</button><button aria-label="くわしい設定" onclick="flowSub('phase')">${svg(ic.more)}</button><button onclick="sbClear()">全部<br>片付け</button>`);
 setHtml("sb-act",c&&!hold&&!S.open?`<b>${E(nameOf(k))}</b><button onclick="sbDup()">複製</button>${k.startsWith("co:")?'<button onclick="sbCard(true)">調整</button>':""}<button class="del" onclick="sbDel()">片付ける</button>`:"");
 setHtml("sb-card",c&&S.open&&k.startsWith("co:")?flowSelCard():"");
 const say=S.news&&!hold?`<div class="${S.news.lv}"><em>${{ng:"要検討",warn:"注意",ok:"OK"}[S.news.lv]}</em><b>${E(S.news.t)}</b><span>${E(S.news.v)}</span></div>`:hold?(act.over?"":`<div>離すと置きます。トレイに戻すと片付きます</div>`):S.tip&&!c?S.min?"<div>下の「一覧を出す」を押すと、置ける物が並びます</div>":`<div>下から引き出して置きます。${matchMedia("(pointer:coarse)").matches?"2本指で滑らせると向きが変わります":"右ドラッグで向き、ホイールで拡大"}</div>`:c&&tipPos(c)&&!S.aimed?"<div>青い丸を引っ張ると、ブームが動きます</div>":"";
 setHtml("sb-say",say);
}
/* 一覧の横スクロールバー：つまみを引く・帯を押す・‹ ›・マウスのホイールで動く */
function bar(){
 const r=$("#sb-tray .sb-row"),b=$("#sb-tray .sb-bar");if(!r||!b)return;const max=r.scrollWidth-r.clientWidth;b.classList.toggle("off",max<4);if(max<4)return;
 const t=b.querySelector(".sb-track"),i=t.firstChild,W=t.clientWidth,w=Math.max(44,W*r.clientWidth/r.scrollWidth);i.style.width=w+"px";i.style.transform=`translateX(${(W-w)*r.scrollLeft/max}px)`;
 b.firstChild.disabled=r.scrollLeft<2;b.lastChild.disabled=r.scrollLeft>max-2;
}
document.addEventListener("scroll",e=>{if(e.target.classList&&e.target.classList.contains("sb-row"))bar();},true);
addEventListener("resize",()=>setTimeout(bar,60));
document.addEventListener("wheel",e=>{const r=e.target.closest&&e.target.closest("#sb-tray")&&$("#sb-tray .sb-row");if(!r)return;e.preventDefault();r.scrollLeft+=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode?30:1);},{passive:false});
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest(".sb-bar button");if(!b)return;const r=$("#sb-tray .sb-row");r.scrollBy({left:b.dataset.d*r.clientWidth*.8,behavior:"smooth"});});
document.addEventListener("pointerdown",e=>{
 const t=e.target.closest&&e.target.closest(".sb-track");if(!t)return;e.preventDefault();const r=$("#sb-tray .sb-row"),i=t.firstChild,max=r.scrollWidth-r.clientWidth,box=t.getBoundingClientRect(),w=i.offsetWidth,span=Math.max(1,box.width-w),th=i.getBoundingClientRect();
 const off=e.clientX>=th.left&&e.clientX<=th.right?e.clientX-th.left:w/2,go=x=>{r.scrollLeft=Math.max(0,Math.min(1,(x-off-box.left)/span))*max;};go(e.clientX);t.classList.add("on");
 const mv=ev=>{if(ev.pointerId===e.pointerId)go(ev.clientX);},up=ev=>{if(ev.pointerId!==e.pointerId)return;t.classList.remove("on");removeEventListener("pointermove",mv,true);removeEventListener("pointerup",up,true);removeEventListener("pointercancel",up,true);};
 addEventListener("pointermove",mv,true);addEventListener("pointerup",up,true);addEventListener("pointercancel",up,true);
});
// 2回押しの2回目が、選んだ直後に出た「複製・片付ける」に当たっても、そちらは動かさずに寄る
document.addEventListener("click",e=>{const L=S._last;if(!active()||!L||!e.target.closest||!e.target.closest("#sb-act"))return;if(e.timeStamp-L.t<420&&Math.hypot(e.clientX-L.x,e.clientY-L.y)<26){e.preventDefault();e.stopPropagation();S._last=null;closeUp(U.sel,e.clientX,e.clientY);}},true);
window.sbUi=()=>{if(active()&&!S.base)judge();ui();};
window.sbFold=()=>{S.min=!S.min;try{localStorage.setItem("bimgen_sb_min",S.min?"1":"");}catch(e){}ui();if(window.flowCenterView)flowCenterView();};
/* 向きダイヤル：親指1本で、左右に引くと回り、上下に引くと傾く。押すだけなら45度 */
document.addEventListener("pointerdown",e=>{
 const b=e.target.closest&&e.target.closest("#sb-dial");if(!b||(e.pointerType==="mouse"&&e.button))return;e.preventDefault();stopTween();U.auto=false;try{b.setPointerCapture(e.pointerId);}catch(_){}
 let x=e.clientX,y=e.clientY,far=0;b.classList.add("on");
 const mv=v=>{if(v.pointerId!==e.pointerId)return;const dx=v.clientX-x,dy=v.clientY-y;far+=Math.hypot(dx,dy);x=v.clientX;y=v.clientY;if(far>4)orbit(dx*2.2,dy*1.6);},
 fin=v=>{if(v.pointerId!==e.pointerId)return;b.classList.remove("on");b.removeEventListener("pointermove",mv);b.removeEventListener("pointerup",fin);b.removeEventListener("pointercancel",fin);if(far<=4&&v.type==="pointerup")sbTurn(1);ui();};
 b.addEventListener("pointermove",mv);b.addEventListener("pointerup",fin);b.addEventListener("pointercancel",fin);
});
document.addEventListener("keydown",e=>{if(active()&&document.activeElement&&document.activeElement.id==="sb-dial"&&/^(Enter| |ArrowRight|ArrowLeft)$/.test(e.key)){e.preventDefault();e.stopPropagation();sbTurn(e.key==="ArrowLeft"?-1:1);}},true);
window.sbCat=k=>{S.cat=k;ui();};
window.sbList=()=>{S.list=!S.list;ui();};
window.sbCard=v=>{S.open=!!v;ui();};
window.sbSee=i=>{const x=S.base[i];S.list=false;if(x&&x.ref){U.sel=adopt(x.ref);S.open=false;const c=obj(U.sel);rebuild();if(c)cameraTween({cx:numv(c.x,0),cz:numv(c.z,0)},400);}judge();ui();};
window.sbPhase=m=>{FLOW.err="";flowPhase(m);setTimeout(()=>{S.base=null;judge();ui();},460);};
window.sbView=()=>{flowView((FLOW.view||"bird")==="top"?"bird":"top");ui();};
window.sbTurn=s=>{cameraTween({theta:ctrl.theta+s*Math.PI/4},300);};
window.sbDup=()=>{const k=U.sel,c=obj(k);if(!c)return;snapshot();const d=JSON.parse(JSON.stringify(c));delete d._warn;delete d._roadRemain;if(c.type==="asagao")d.elev=numv(c.elev,5)+10;else{const a=rad(numv(c.ry,0)),s=posv(c.w,3)+1;d.x=+(numv(c.x,0)+Math.cos(a)*s).toFixed(2);d.z=+(numv(c.z,0)-Math.sin(a)*s).toFixed(2);}
 const A=k.startsWith("nb:")?U.nbs:U.cobj;A.push(d);U.sel=k.slice(0,3)+(A.length-1);done(true);};
window.sbDel=()=>{snapshot();drop1();};
window.sbClear=()=>{if(!U.cobj.length&&!U.tw.fence&&!U.tw.scaffold&&!U.tw.crane)return;snapshot();U.cobj=[];["fence","scaffold","crane","ev","mixer","rough"].forEach(k=>U.tw[k]=false);U.sel=null;S.open=false;S.tip=true;done();toast("全部片付けました。「戻す」で元に戻せます","ok");};
window.sbEnter=()=>{S.base=null;S.news=null;S.open=false;S.list=false;S.tip=true;FLOW.view="bird";judge();ui();};
(function loop(){grips();const dl=$("#sb-dial");if(dl)dl.firstChild.style.transform=`rotate(${((ctrl.theta-Math.PI/2)*180/Math.PI).toFixed(1)}deg)`;const s=$("#sb-tip2");if(s&&s._on)S.aimed=true;requestAnimationFrame(loop);})();

/* スタート画面から直接：広めの敷地に建物が1つだけの、まっさらな状態 */
window.openSandbox=()=>{
 newBlank();Object.assign(U.p,{name:"サンドボックス",use:"事務所",struct:"S",floors:6,height:24});
 Object.assign(U.site,{active:true,poly:null,w:30,d:24});U.blocks=[{id:1,label:"建物",f1:1,f2:6,w:16,d:12,dx:0,dz:-3,ry:0}];
 Object.assign(U.road,{show:true,w:8,walkShow:true});U.nbs=[{x:-24,z:-2,w:12,d:14,h:15,ry:0},{x:24,z:-3,w:12,d:12,h:12,ry:0}];
 U.cobj=[];U.tw.mode="build";U.tw.step=6;closeStart();FLOW.allowOld=false;FLOW.sub={};rebuild();flowStart(5);
};
})();
