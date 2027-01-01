/* BimGen fleet.js — 車両・作業車・道具の詳細モデル（models.js の続き。app.js の後に読む）
 * 座標は models.js と同じ（車両の前 = -z、幅 = x、上 = y、単位 m）。
 * 寸法に src のある物はメーカー・公的資料の値。label に「目安」とある物は一般的な大きさ。細部の形はすべて見た目用。 */
(function(){
"use strict";
const D2R=Math.PI/180,V=(x,y,z)=>new THREE.Vector3(x,y,z),nv=(v,d)=>{v=parseFloat(v);return isFinite(v)?v:d;},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const S2=[-1,1];

/* ───────── 種類と寸法 ───────── */
Object.assign(COBJ_TYPES,{
 mcrane:{label:"移動式クレーン",color:0xD9641E,sizes:[
  {key:"unic4",label:"クレーン付き4t車（2.93t吊）",w:2.23,d:8.16,h:3.0,out:3.6,work:9.8,boomMin:3.4,boomMax:10.0,angMin:0,angMax:78,secs:4,src:"車体の全長・全幅：レント レンタルガイド（4tクレーン付トラック）／高さ・作業半径・張出しは目安"},
  {key:"kani3",label:"かにクレーン 2.98t吊（MC305級）",w:1.28,d:4.11,h:1.695,out:4.89,work:12.16,boomMin:3.695,boomMax:12.485,angMin:0,angMax:80,secs:5,src:"前田製作所 MC305C カタログ・仕様（全長・全幅・全高・張出幅・作業半径・ブーム長）"},
  {key:"at100",label:"オールテレーンクレーン 100t級",w:2.75,d:12.9,h:3.9,out:7.0,tail:4.2,work:42,boomMin:11.7,boomMax:45,angMin:-2,angMax:82,secs:5,src:"ブーム長さ・最大作業半径：タダノ AR-1000M 仕様書／車体の寸法・張出し・尾部は目安"},
  {key:"crawler55",label:"クローラークレーン 55t級",w:4.4,d:6.6,h:3.3,tail:4.0,work:38,boomMin:9.1,boomMax:51.8,angMin:30,angMax:82,src:"ブーム長さ・最大作業半径：コベルコ 7055 の公開諸元／車体の寸法・尾部は目安"},
 ]},
 aerial:{label:"高所作業車",color:0xF0F2F5,sizes:[
  {key:"truck27",label:"トラック式 27m（タダノ AT-270TG）",w:2.2,d:7.9,h:3.4,out:4.4,work:15.4,boomMin:8.0,boomMax:25.52,angMin:-12,angMax:80,secs:4,src:"作業半径・ブーム長・張出幅：タダノ AT-270TG カタログ／車体の寸法は目安"},
  {key:"scissor8",label:"シザー式 8m（アイチ SV08E1WL）",w:1.17,d:2.5,h:2.225,floor:7.92,src:"全長・全幅・全高・作業床高さ：建設機械施工 2017年6月号（アイチ SV08E1WL）"},
 ]},
 works:{label:"作業車両",color:0xE8B820,sizes:[
  {key:"flat",label:"平ボディ 中型（全長8.2m級）",w:2.30,d:8.19,h:2.51,src:"レント レンタルガイド（中型トラック）"},
  {key:"fork",label:"フォークリフト 2.5t（目安）",w:1.15,d:3.6,h:2.1},
  {key:"loader",label:"ホイールローダー 小型（目安）",w:1.8,d:5.2,h:2.7},
  {key:"roller",label:"振動ローラー 3〜4t級（目安）",w:1.3,d:2.7,h:2.5},
  {key:"kei",label:"軽トラック（軽自動車の上限寸法）",w:1.48,d:3.4,h:1.9,src:"全長3.4m・全幅1.48mは軽自動車の規格（京都市 ごみ収集車規格指示書でも同じ上限）"},
  {key:"box4",label:"箱車 4t級（目安）",w:2.3,d:8.2,h:3.3},
  {key:"wing",label:"大型ウイング車",w:2.5,d:12.0,h:3.8,src:"道路運送車両の保安基準の上限（全長12m・全幅2.5m・全高3.8m）"},
  {key:"selfl",label:"回送車（セルフローダー・目安）",w:2.49,d:11.5,h:3.3},
  {key:"packer",label:"パッカー車 2t",w:1.87,d:5.4,h:2.4,src:"京都市 ごみ収集車規格指示書（2トン車の上限寸法）"},
  {key:"water",label:"散水車 4t級（目安）",w:2.2,d:6.3,h:2.7},
  {key:"vac",label:"吸引車 4t級（目安）",w:2.2,d:6.5,h:2.8},
  {key:"breaker",label:"解体機 0.7m³級（目安）",w:2.8,d:9.2,h:5.2},
  {key:"dozer",label:"ブルドーザー 小型（目安）",w:2.5,d:4.6,h:2.8},
  {key:"carrier",label:"クローラー運搬車（目安）",w:2.2,d:4.3,h:2.4},
  {key:"finisher",label:"アスファルト舗装機（目安）",w:2.5,d:5.8,h:2.8},
 ]},
 general:{label:"一般車・緊急車",color:0xB9C2CC,sizes:[
  {key:"car",label:"乗用車（目安）",w:1.75,d:4.4,h:1.5},
  {key:"van",label:"ワンボックス（4ナンバー枠）",w:1.7,d:4.7,h:2.0,src:"小型貨物自動車の上限寸法（道路運送車両法の区分）"},
  {key:"ladder",label:"消防はしご車 30m級",w:2.5,d:10.0,h:3.5,src:"東京消防庁 中野消防署 はしご車（全長10.00m・全幅2.50m・全高3.50m）"},
  {key:"bus",label:"路線バス（目安）",w:2.5,d:10.5,h:3.1},
  {key:"taxi",label:"タクシー（目安）",w:1.7,d:4.4,h:1.75},
  {key:"keicar",label:"軽自動車",w:1.48,d:3.4,h:1.75,src:"全長3.4m・全幅1.48mは軽自動車の規格／高さは目安"},
  {key:"deliv",label:"宅配トラック 2t級（目安）",w:1.9,d:5.6,h:2.8},
  {key:"patrol",label:"パトカー（目安）",w:1.8,d:4.9,h:1.75},
  {key:"ambul",label:"救急車（目安）",w:1.9,d:5.6,h:2.5},
  {key:"pumper",label:"消防ポンプ車（目安）",w:1.95,d:6.0,h:2.8},
  {key:"bike",label:"自転車",w:.6,d:1.8,h:1.05},
 ]},
 gear:{label:"道具・資材",color:0xE8731A,sizes:[
  {key:"cone",label:"カラーコーン＋バー",w:4.0,d:.4,h:.75},
  {key:"barricade",label:"A型バリケード（3台）",w:3.9,d:.6,h:.85},
  {key:"sign",label:"工事看板",w:.6,d:.6,h:1.45},
  {key:"light",label:"バルーン投光機",w:1.0,d:1.0,h:3.4},
  {key:"genset",label:"発電機",w:.95,d:2.1,h:1.3},
  {key:"toilet",label:"仮設トイレ",w:.95,d:1.55,h:2.6},
  {key:"rebar",label:"鉄筋の束",w:1.3,d:6.0,h:.6},
  {key:"hbeam",label:"鉄骨（H形鋼）",w:1.9,d:8.0,h:.95},
  {key:"form",label:"型枠パネルの山",w:1.8,d:1.9,h:1.1},
  {key:"rack",label:"足場材のラック",w:1.3,d:2.0,h:1.35},
  {key:"flecon",label:"フレコンバッグ（3袋）",w:3.4,d:1.1,h:1.2},
  {key:"bin",label:"産廃コンテナ",w:1.9,d:3.6,h:1.5},
  {key:"bucket",label:"生コンバケット",w:1.3,d:1.3,h:1.7},
 ]},
});
COBJ_TYPES.guard.label="人（警備員・作業員・歩行者）";COBJ_TYPES.guard.sizes[0].label="警備員";COBJ_TYPES.guard.sizes.push({key:"worker",label:"作業員",w:.6,d:.6,h:1.75},{key:"ped",label:"歩行者",w:.5,d:.5,h:1.65});
const SMALL={cone:1,barricade:1,sign:1};
window.cobjIsSmall=c=>!!c&&(c.type==="guard"||(c.type==="gear"&&!!SMALL[c.size])||(c.type==="general"&&c.size==="bike"));   // 人が持って動かせる物（重なり・歩行帯の判定に入れない）
window.cobjDefaults=(type,key)=>type==="mcrane"?{boomPct:key==="crawler55"?36:key==="at100"?30:45,boomAngle:key==="crawler55"?66:52,boomRy:key==="unic4"?180:0,outPct:100}:type==="aerial"?(key==="scissor8"?{boomPct:60}:{boomPct:45,boomAngle:58,boomRy:0,outPct:100}):null;

/* ───────── 部品 ───────── */
function parts(ctx){
 const K=window.modelKit(ctx),L=K.L;
 K.ext=(p,pts,wd,x,y,z,m,bev)=>{ // [z,y] の側面形を x 方向に wd だけ押し出す
  const s=new THREE.Shape();pts.forEach((q,i)=>i?s.lineTo(q[0],q[1]):s.moveTo(q[0],q[1]));
  const b=bev||0,g=new THREE.ExtrudeGeometry(s,{depth:wd-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:2,curveSegments:6});g.translate(0,0,-(wd-2*b)/2);
  const o=new THREE.Mesh(g,m);o.rotation.y=-Math.PI/2;o.position.set(x,y,z);o.castShadow=!L;p.add(o);return o;};
 K.rbox=(p,w,h,d,x,y,z,m,b)=>K.ext(p,[[-d/2,-h/2],[d/2,-h/2],[d/2,h/2],[-d/2,h/2]],w,x,y,z,m,b==null?.05:b);
 K.lathe=(p,pts,m,seg)=>{const o=new THREE.Mesh(new THREE.LatheGeometry(pts.map(q=>new THREE.Vector2(q[1],q[0])),seg||28),m);o.castShadow=!L;p.add(o);return o;};
 K.tube=(p,pts,r,m,seg)=>{const o=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),seg||pts.length*2,r,6,false),m);o.castShadow=!L;p.add(o);return o;};
 K.ball=(p,r,x,y,z,m,sy)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m);o.position.set(x,y,z);o.scale.y=sy||1;o.castShadow=!L;p.add(o);return o;};
 const Ty=K.mat(0x17191D),Rim=K.mat(0xC3C9D1),Dk=K.mat(0x24282E);
 K.wheel=(p,side,x,z,r,wd,hub)=>{ // x=外側の面、side=±1
  const c=x-side*wd/2;K.cyl(p,r,r,wd*.7,26,c,r,z,Ty,"x");S2.forEach(s=>{const e=K.cyl(p,r*.93,r,wd*.15,26,c+s*wd*.425,r,z,Ty,"x");e.rotation.z=s>0?-Math.PI/2:Math.PI/2;});
  K.cyl(p,r*.62,r*.62,.02,22,x+side*.004,r,z,Rim,"x");K.cyl(p,r*.46,r*.46,.02,18,x+side*.012,r,z,Dk,"x");K.cyl(p,r*.3,r*.34,.07,14,x+side*.03,r,z,Rim,"x");
  if(hub!==false)for(let i=0;i<8;i++){const a=i*Math.PI/4;K.box(p,.03,.035,.035,x+side*.03,r+Math.sin(a)*r*.52,z+Math.cos(a)*r*.52,Rim);}};
 K.col=(c)=>K.mat(ctx.warn?0xD64545:c);
 return K;
}
const C={gl:0x1D2C3B,dk:0x24282E,wh:0xF4F6F8,lamp:0xFFF3C4,red:0xC8281E,or:0xE8751A,st:0xB4BCC6,gy:0x6E7782};

/* トラックのキャブ：傾いた前窓・側窓・ミラー・灯火・バンパー */
function cab(p,K,o){
 const {w,L,H,y,z,col,tyR,fz}=o,Bd=K.mat(col),Gl=K.mat(C.gl),Dk=K.mat(C.dk),Lm=K.mat(C.lamp),Or=K.mat(C.or),St=K.mat(C.st);
 const ft=.05,sl=.13*L+.06;
 K.ext(p,[[ft,0],[0,.2*H],[.01,.45*H],[sl,.95*H],[sl+.14,H],[L,H],[L,0]],w*.95,0,y,z,Bd,.045);
 const g=(u)=>V(0,y+lerp(.46,.93,u)*H,z+lerp(.0,sl-.02,u)-.012);K.rod(p,g(0),g(1),w*.84,Gl,false,.03);                               // 前窓
 K.rod(p,g(.02).add(V(-w*.2,0,-.03)),g(.45).add(V(w*.02,0,-.03)),.025,Dk);K.rod(p,g(.02).add(V(w*.16,0,-.03)),g(.45).add(V(w*.34,0,-.03)),.025,Dk); // ワイパー
 K.box(p,w*.8,.14*H,.03,0,y+.3*H,z-.012,Dk);[.25,.3,.35].forEach(k=>K.box(p,w*.78,.018,.02,0,y+k*H,z-.032,St));                       // グリル
 K.rbox(p,w*.98,.3,.24,0,y-.06,z+.07,Dk,.04);
 S2.forEach(s=>{const x=s*w*.475;
  K.ext(p,[[sl+.06,.5*H],[sl+.2,.9*H],[L*.74,.9*H],[L*.74,.5*H]],.03,x+s*.004,y,z,Gl);K.box(p,.02,.4*H,.2,x+s*.004,y+.7*H,z+L*.86,Gl); // 側窓
  K.box(p,.012,.86*H,.02,x+s*.004,y+.48*H,z+L*.78,Dk);K.box(p,.03,.03,.16,x+s*.014,y+.42*H,z+L*.68,Dk);                            // ドアの線・取っ手
  K.cyl(p,tyR*1.2,tyR*1.2,.05,26,x-s*.014,tyR,fz,Dk,"x");                                                                        // タイヤハウス
  K.box(p,.34,.17,.05,s*w*.35,y+.1*H,z-.03,Lm);K.box(p,.1,.15,.06,s*w*.455,y+.1*H,z-.025,Or);
  K.rod(p,V(x,y+.88*H,z+sl),V(x+s*.2,y+.84*H,z-.1),.03,Dk,true);K.rod(p,V(x,y+.56*H,z+.1),V(x+s*.2,y+.56*H,z-.1),.025,Dk,true);K.rbox(p,.17,.36*H,.07,x+s*.2,y+.7*H,z-.12,Dk,.02); // ミラー
  if(tyR>.1)K.box(p,.16,.05,.4,x-s*.06,y*.55,z+L*.3,Dk);});
 K.box(p,w*.8,.05,.16,0,y+H*.985,z+sl+.02,Dk);[-.3,0,.3].forEach(k=>K.box(p,.12,.05,.06,k*w,y+H+.015,z+sl+.16,Or));
}
/* シャーシ：フレーム・車輪・燃料タンク・巻き込み防止の柵・尾灯 */
function chassis(p,K,o){
 const {w,d,tyR,fz,rear,z0}=o,Dk=K.mat(C.dk),St=K.mat(C.st),Rd=K.mat(C.red),Or=K.mat(C.or),Wh=K.mat(C.wh),ry=tyR*2-.16,zb=d/2-.05,zc=o.zc==null?-d/2+.3:o.zc;
 S2.forEach(s=>{K.box(p,.09,.24,zb-zc,s*w*.17,ry,(zb+zc)/2,Dk);K.wheel(p,s,s*w*.485,fz,tyR,.26);if(o.front2)K.wheel(p,s,s*w*.485,fz+o.front2,tyR,.26);
  rear.forEach(z=>{K.wheel(p,s,s*w*.485,z,tyR,.27);K.cyl(p,tyR,tyR,.25,22,s*(w*.485-.44),tyR,z,K.mat(0x17191D),"x");});
  const r0=rear[0]-tyR-.25,f1=(z0==null?fz+tyR+.3:z0);if(r0-f1>1.2&&!o.noGuard){S2.forEach(k=>K.box(p,.03,.1,r0-f1-.9,s*w*.47,.62+k*.14,(r0+f1)/2+.45,St));}
  K.box(p,.28,.13,.05,s*w*.36,ry+.0,zb+.03,Rd);K.box(p,.1,.13,.05,s*w*.24,ry,zb+.03,Or);});
 if(!o.noGuard){K.cyl(p,.27,.27,.85,18,w*.33,ry-.16,(z0==null?fz+tyR+.3:z0)+.45,St,"z");K.rbox(p,.42,.42,.55,-w*.33,ry-.16,(z0==null?fz+tyR+.3:z0)+.35,Dk,.03);}
 rear.forEach(z=>K.cyl(p,.07,.07,w*.8,8,0,tyR,z,Dk,"x"));K.cyl(p,.06,.06,w*.8,8,0,tyR,fz,Dk,"x");
 K.box(p,w*.86,.1,.08,0,.52,zb-.02,Dk);K.box(p,.34,.17,.02,0,ry-.03,zb+.05,Wh);
}
/* models.js のポンプ車も同じキャブにする */
window.fleetTruckBase=(cg,w,d,ctx,o)=>{
 const K=parts(ctx),tyR=o.tyR||.5,L=o.cabL||1.9,H=o.cabH||2.0,y=tyR*1.65,fz=-d/2+L*.6+.05,rz=d/2-(o.rearOH||1.5),rear=[];for(let i=(o.rearAxles||1)-1;i>=0;i--)rear.push(rz-i*1.25);
 cab(cg,K,{w,L,H,y,z:-d/2+.05,col:ctx.warn?0xD64545:o.cab,tyR,fz});chassis(cg,K,{w,d,tyR,fz,rear,front2:o.frontAxles===2?1.45:0,z0:-d/2+L+(o.frontAxles===2?1.3:.1)});
 return {tyR,cabL:L,deckY:tyR*2+.1};
};

/* ───────── 生コン車 ───────── */
function mixer(g,c,sz,x,K){
 const {w,d}=x,h=nv(sz.h,3.2),big=d>7,tyR=big?.5:.42,L=big?2.0:1.75,y=tyR*1.6,fz=-d/2+L*.62,R=w*.43,rear=big?[d/2-2.25,d/2-1.05]:[d/2-1.3];
 const Bd=K.col(0xF1F3F5),Bl=K.mat(0x2F66B5),Dk=K.mat(C.dk),St=K.mat(C.st),Gy=K.mat(C.gy);
 cab(g,K,{w,L,H:Math.min(2.05,h-y-.45),y,z:-d/2,col:x.warn?0xD64545:0x2F66B5,tyR,fz});chassis(g,K,{w,d,tyR,fz,rear,z0:-d/2+L+.15});
 const z0=-d/2+L+.62,z1=d/2-.72,a=.21,Ld=(z1-z0)/Math.cos(a),y0=h-.12-R-.42*Ld*Math.sin(a),prof=[[0,0],[.02,R*.5],[.06,R*.66],[.26*Ld,R*.985],[.34*Ld,R],[.5*Ld,R],[.56*Ld,R*.985],[.93*Ld,R*.5],[Ld,R*.5],[Ld,R*.42],[Ld*.9,R*.4]];
 const dg=new THREE.Group();dg.position.set(0,y0,z0);dg.rotation.x=Math.PI/2-a;g.add(dg);K.lathe(dg,prof,Bd,36);
 const rad=t=>{for(let i=2;i<8;i++){const p=prof[i],q=prof[i+1];if(t<=q[0])return lerp(p[1],q[1],(t-p[0])/(q[0]-p[0]));}return R*.5;};
 [0,Math.PI].forEach(o=>{const P=[];for(let i=0;i<=46;i++){const t=lerp(.1,.92*Ld,i/46),b=o+i/46*Math.PI*3.6;P.push(V(Math.cos(b)*rad(t),t,Math.sin(b)*rad(t)));}K.tube(dg,P,.035,Bl,120);}); // ドラムの羽根の線
 K.cyl(dg,R*.56,R*.56,.12,28,0,.8*Ld,0,St);
 K.rbox(g,w*.5,y0-tyR*2+.1,.34,0,(y0+tyR*2-.1)/2,z0-.16,Dk,.03);K.cyl(g,.26,.26,w*.8,18,0,tyR*2+.28,z0-.36,Bl,"x");                       // 架台・水タンク
 const ye=y0+Ld*Math.sin(a);S2.forEach(s=>{K.rod(g,V(s*w*.3,tyR*2,z1-.62),V(s*w*.2,ye-.42,z1-.35),.1,Dk);K.rod(g,V(s*w*.34,tyR*2,z1+.35),V(s*w*.26,ye+.3,z1+.1),.07,Gy);K.cyl(g,.11,.11,.14,12,s*.3,ye-.6,z1-.45,Gy,"z");});
 K.cyl(g,.52,.24,.5,18,0,ye+.36,z1+.16,Bd);K.ext(g,[[-.28,0],[.22,0],[.34,-.75],[.12,-.75]],.62,0,ye-.05,z1+.18,Bd,.02);                    // ホッパー・スクープ
 K.rod(g,V(0,ye-.72,z1+.3),V(0,tyR*2+.12,z1+.7),.4,Gy,false,.07);S2.forEach(s=>K.rod(g,V(s*.2,ye-.67,z1+.3),V(s*.2,tyR*2+.17,z1+.7),.04,Gy,false,.14)); // シュート
 S2.forEach(s=>K.rod(g,V(w*.36+s*.15,.75,z1+.5),V(w*.3+s*.15,ye+.35,z1+.2),.035,St,true));for(let i=0;i<8;i++){const t=(i+.5)/8;K.rod(g,V(lerp(w*.36,w*.3,t)-.15,lerp(.75,ye+.35,t),lerp(z1+.5,z1+.2,t)),V(lerp(w*.36,w*.3,t)+.15,lerp(.75,ye+.35,t),lerp(z1+.5,z1+.2,t)),.025,St,true);}
 rear.forEach(z=>S2.forEach(s=>K.box(g,.34,.04,tyR*2.2,s*w*.4,tyR*2+.06,z,Dk)));
}
/* ───────── ダンプ・トレーラー・平ボディ ───────── */
function dump(g,c,sz,x,K){
 const {w,d}=x,h=nv(sz.h,2.5),big=d>7,tyR=big?.5:d<5?.36:.41,L=big?2.05:d<5?1.5:1.65,y=tyR*1.6,H=Math.min(big?2.1:1.85,h-y-(big?.45:.05)),fz=-d/2+L*.62,rear=big?[d/2-2.1,d/2-.85]:[d/2-1.05];
 const Bd=K.col(0x2E6FB0),Ri=K.mat(0x255B92),Dk=K.mat(C.dk),So=K.mat(0x7A6247);
 cab(g,K,{w,L,H,y,z:-d/2,col:x.warn?0xD64545:0xF1F3F5,tyR,fz});chassis(g,K,{w,d,tyR,fz,rear,z0:-d/2+L+.1});
 const a=-d/2+L+.18,b=d/2-.02,l=b-a,m=(a+b)/2,f=tyR*2+.16,sh=big?.95:.62,W=w*.97;
 K.box(g,W,.12,l,0,f,m,Bd);K.box(g,w*.5,.2,l*.9,0,f-.14,m,Dk);
 S2.forEach(s=>{K.rbox(g,.07,sh,l,s*(W/2-.035),f+sh/2,m,Bd,.015);K.box(g,.1,.09,l,s*(W/2-.01),f+sh,m,Ri);const n=Math.round(l/.62);for(let i=0;i<=n;i++)K.box(g,.06,sh,.08,s*(W/2+.02),f+sh/2,a+.05+(l-.1)*i/n,Ri);});
 K.rbox(g,W,sh+(big?.5:.3),.08,0,f+(sh+(big?.5:.3))/2,a+.04,Bd,.015);if(big){K.box(g,W,.06,.95,0,f+sh+.5,a-.42,Bd);S2.forEach(s=>K.rod(g,V(s*w*.4,f+sh+.1,a),V(s*w*.4,f+sh+.48,a-.8),.06,Ri));}
 K.rbox(g,W,sh,.07,0,f+sh/2,b-.03,Bd,.015);[-.4,-.13,.13,.4].forEach(k=>K.box(g,.08,sh,.06,k*W,f+sh/2,b+.02,Ri));S2.forEach(s=>K.cyl(g,.05,.05,.14,10,s*W*.46,f+sh+.05,b,Dk,"x"));
 const so=K.ball(g,1,0,f+sh*.62,m,So,1);so.scale.set(W*.46,sh*.55,l*.47);const s2=K.ball(g,1,w*.1,f+sh*.72,m+l*.12,So,1);s2.scale.set(W*.3,sh*.55,l*.24);
}
function semi(g,c,sz,x,K){
 const {w,d}=x,tyR=.5,L=2.25,y=.82,fz=-d/2+1.38,Dk=K.mat(C.dk),Bd=K.col(0x2F5E9E),Wd=K.mat(0xA58A63),St=K.mat(0x8D4B32),Gy=K.mat(C.gy),Or=K.mat(C.or),Rd=K.mat(C.red);
 cab(g,K,{w,L,H:2.35,y,z:-d/2,col:x.warn?0xD64545:0x2F5E9E,tyR,fz});K.ext(g,[[.25,0],[1.5,.55],[1.9,.55],[1.9,0]],w*.8,0,y+2.35,-d/2,Bd,.04);
 const t1=-d/2+6.1;const tr=new THREE.Group();tr.position.z=-d/2+3.05;g.add(tr);chassis(tr,K,{w,d:6.1,tyR,fz:-3.05+1.38,rear:[.65,1.95],z0:-3.05+L+.05,noGuard:false});
 const a=-d/2+L+.55,b=d/2,m=(a+b)/2,l=b-a,f=1.28;K.cyl(g,.5,.5,.08,20,0,1.07,-d/2+4.35,Dk);
 S2.forEach(s=>{K.box(g,.14,.34,l-.2,s*.48,f-.16,m,Bd);K.box(g,.08,.2,l,s*w*.485,f,m,Bd);for(let i=0;i<9;i++)K.box(g,.05,.08,.3,s*w*.49,f-.0,a+.5+(l-1)*i/8,i%2?Or:Bd);
  [b-3.4,b-2.1,b-.95].forEach(z=>{K.wheel(g,s,s*w*.485,z,tyR,.27);K.cyl(g,tyR,tyR,.25,22,s*(w*.485-.44),tyR,z,K.mat(0x17191D),"x");});K.box(g,.12,.85,.12,s*.75,.62,a+3.6,Gy);K.box(g,.3,.05,.3,s*.75,.2,a+3.6,Gy);
  K.box(g,.3,.13,.05,s*w*.36,f-.22,b+.02,Rd);});
 K.box(g,w*.95,.07,l-.05,0,f+.1,m,Wd);for(let i=1;i<14;i++)K.box(g,w*.95,.012,.02,0,f+.14,a+l*i/14,Dk);K.rbox(g,w*.95,1.1,.08,0,f+.66,a+.06,Bd,.02);
 const n=3;for(let r=0;r<2;r++)for(let i=0;i<n-r;i++)hb(g,K,.36,.36,8.4,(i-(n-1-r)/2)*.5,f+.34+r*.46,m+.5,St);
 [-2.6,2.6].forEach(z=>{K.box(g,1.6,.1,.1,0,f+.57,m+.5+z,Wd);[-1,1].forEach(s=>K.rod(g,V(s*w*.47,f+.1,m+.5+z),V(s*.58,f+1.04,m+.5+z),.04,Or));K.box(g,1.16,.03,.06,0,f+1.05,m+.5+z,Or);});
}
function hb(g,K,b,h,l,x,y,z,m){K.box(g,b,.045,l,x,y+h/2-.02,z,m);K.box(g,b,.045,l,x,y-h/2+.02,z,m);K.box(g,.03,h-.06,l,x,y,z,m);}
function flatBody(g,x,K,o){ // 荷台とあおり
 const {w}=x,{a,b,f}=o,l=b-a,m=(a+b)/2,Wh=K.mat(0xE3E7EC),Wd=K.mat(0xA58A63),Dk=K.mat(C.dk),n=Math.max(2,Math.round(l/2));
 K.box(g,w*.97,.1,l,0,f,m,Dk);K.box(g,w*.93,.05,l-.06,0,f+.07,m,Wd);for(let i=1;i<12;i++)K.box(g,w*.93,.008,.02,0,f+.1,a+l*i/12,Dk);
 S2.forEach(s=>{for(let i=0;i<n;i++){const ll=l/n-.07;K.rbox(g,.05,.4,ll,s*w*.475,f+.28,a+l*(i+.5)/n,Wh,.012);[.14,.28].forEach(k=>K.box(g,.02,.02,ll-.1,s*(w*.475+.03),f+k+.03,a+l*(i+.5)/n,Dk));}for(let i=0;i<=n;i++)K.box(g,.07,.46,.07,s*w*.475,f+.28,a+.03+(l-.06)*i/n,Dk);});
 K.rbox(g,w*.95,.4,.05,0,f+.28,b-.03,Wh,.012);K.rbox(g,w*.95,o.wall||.9,.06,0,f+(o.wall||.9)/2+.05,a+.03,Wh,.012);
}
function flat(g,c,sz,x,K){
 const {w,d}=x,tyR=.41,L=1.75,y=.68,fz=-d/2+1.1,St=K.mat(C.gy),Wd=K.mat(0xC79B62);
 cab(g,K,{w,L,H:1.78,y,z:-d/2,col:x.warn?0xD64545:0xF1F3F5,tyR,fz});chassis(g,K,{w,d,tyR,fz,rear:[d/2-2.0],z0:-d/2+L+.1});
 const a=-d/2+L+.2;flatBody(g,x,K,{a,b:d/2,f:1.02,wall:1.15});
 for(let r=0;r<3;r++)for(let i=0;i<9;i++)K.cyl(g,.05,.05,4,8,-.5+i*.11,1.2+r*.1,.6,St,"z");K.rbox(g,.9,.55,1.8,w*.18+.25,1.4,a+1.3,Wd,.02);
}

/* ───────── クレーン共通の寸法 ───────── */
function geo(c,sz,d){
 const k=sz.key,p=clamp(nv(c.boomPct,45),0,100)/100,bl=sz.boomMin+(sz.boomMax-sz.boomMin)*p,a=clamp(nv(c.boomAngle,50),sz.angMin,sz.angMax)*D2R;
 const B={unic4:{zc:-d/2+2.3,fy:2.35,fz:0},at100:{zc:d*.1,fy:3.0,fz:1.5},kani3:{zc:-d*.02,fy:1.55,fz:.25},crawler55:{zc:0,fy:1.9,fz:-1.0},truck27:{zc:d*.2,fy:3.0,fz:.9}}[k]||{zc:0,fy:2,fz:0};
 return Object.assign({bl,a,tz:B.fz-bl*Math.cos(a),ty:B.fy+bl*Math.sin(a)},B);
}
window.fleetPivot=c=>{const sz=cobjSize(c.type,c.size);return sz&&sz.boomMin?geo(c,sz,nv(c.d,sz.d)).zc:0;};
/* 伸縮ブーム：原点から -z へ */
function boom(p,K,G,sz,bw,bh,m1,m2,m3){
 const n=sz.secs||4,mn=sz.boomMin,e=G.bl-mn;K.rbox(p,bw,bh,mn+.3,0,0,-mn/2+.15,m1,.03);
 for(let k=1;k<n;k++){const f=1-.13*k,len=mn-.2*k,s=k*e/(n-1)+.2*k;K.rbox(p,bw*f,bh*f,len,0,0,-(s+len/2),k%2?m2:m1,.02);}
 K.box(p,bw*.8,bh*.9,.22,0,0,-G.bl+.06,m3);S2.forEach(s=>K.cyl(p,.13,.13,.05,14,s*.07,bh*.1,-G.bl-.04,m3,"x"));
}
function guides(g,K,x,sz,G,span,dz){
 if(!x.seld||K.L||U._exporting)return;if(span)K.rect(g,span+.5,dz,0,G.zc,0xE8731A);if(sz.tail)K.ring(g,sz.tail,0xD64545,.5,0,G.zc,.22);
 K.ring(g,sz.work,0x3B82C4,.18,0,G.zc,.2);K.ring(g,Math.max(0,-G.tz),0x2F6FE0,.55,0,G.zc,.3);
}
/* ───────── クレーン付きトラック ───────── */
function unic(g,c,sz,x,K){
 const {w,d}=x,G=geo(c,sz,d),tyR=.41,L=1.75,y=.68,fz=-d/2+1.1,Rd=K.col(0xC4352B),R2=K.mat(0x9E2A22),Dk=K.mat(C.dk),St=K.mat(C.st);
 cab(g,K,{w,L,H:1.78,y,z:-d/2,col:x.warn?0xD64545:0xF1F3F5,tyR,fz});chassis(g,K,{w,d,tyR,fz,rear:[d/2-2.0],z0:-d/2+L+1.3});flatBody(g,x,K,{a:-d/2+2.85,b:d/2,f:1.02,wall:.45});
 K.rbox(g,.8,.5,.85,0,1.25,G.zc,Rd,.03);const sp=w+(sz.out-w)*clamp(nv(c.outPct,100),0,100)/100;K.box(g,w*.95,.26,.3,0,.98,G.zc,R2);
 S2.forEach(s=>{const xe=s*sp/2;K.box(g,Math.max(.1,sp/2-w*.3),.18,.2,(xe+s*w*.3)/2,.98,G.zc,St);K.cyl(g,.07,.07,.95,12,xe,.52,G.zc,St);K.cyl(g,.16,.18,.07,16,xe,.035,G.zc,Dk);K.rbox(g,.18,.45,.26,xe,.98,G.zc,Rd,.02);});
 const u=new THREE.Group();u.position.set(0,0,G.zc);u.rotation.y=nv(c.boomRy,180)*D2R;g.add(u);
 K.cyl(u,.3,.36,.22,20,0,1.6,0,Dk);K.ext(u,[[-.2,0],[.26,0],[.2,.85],[-.12,.85]],.38,0,1.65,0,Rd,.03);K.cyl(u,.17,.17,.4,16,0,1.95,.36,Dk,"x");
 const b=new THREE.Group();b.position.set(0,G.fy,G.fz);b.rotation.x=G.a;u.add(b);boom(b,K,G,sz,.27,.34,Rd,K.mat(0xE2E6EB),Dk);
 const e=V(0,G.fy+Math.sin(G.a)*1.5-.15,-Math.cos(G.a)*1.5),s0=V(0,1.75,-.2),md=s0.clone().lerp(e,.55);K.rod(u,s0,md,.15,Dk,true);K.rod(u,md,e,.08,St,true);
 K.hook(u,0,G.ty-.1,Math.max(1.3,G.ty-clamp(G.ty*.4,1,4)),G.tz,Rd,Dk);guides(g,K,x,sz,G,sp,1.0);
}
/* ───────── かにクレーン ───────── */
function tracks(g,K,gauge,shoe,len,r,m){ // ゴム・鉄クローラ
 const Tr=K.mat(0x1B1D21),Gy=K.mat(C.gy);S2.forEach(s=>{const X=s*gauge/2,t=len/2-r,P=[];for(let i=0;i<=10;i++){const a=Math.PI/2+Math.PI*i/10;P.push([-t+Math.cos(a)*r,r+Math.sin(a)*r]);}for(let i=0;i<=10;i++){const a=-Math.PI/2+Math.PI*i/10;P.push([t+Math.cos(a)*r,r+Math.sin(a)*r]);}
  K.ext(g,P,shoe,X,0,0,Tr);S2.forEach(k=>{K.cyl(g,r*.68,r*.68,shoe+.03,18,X,r,k*t,Gy,"x");K.cyl(g,r*.3,r*.3,shoe+.06,12,X,r,k*t,m,"x");});
  const n=Math.max(3,Math.round(t*2/(r*1.1)));for(let i=1;i<n;i++)K.cyl(g,r*.3,r*.3,shoe+.03,12,X,r*.42,-t+2*t*i/n,Gy,"x");K.box(g,shoe+.02,r*.5,t*1.6,X,r*1.1,0,m);
  const q=Math.round(len/.17);for(let i=0;i<q;i++){const z=-t+2*t*(i+.5)/q;K.box(g,shoe*1.03,.03,.05,X,r*2+.01,z,Tr);K.box(g,shoe*1.03,.03,.05,X,.012,z,Tr);}});
}
function kani(g,c,sz,x,K){
 const {w,d}=x,G=geo(c,sz,d),Or=K.col(0xD8481F),Dk=K.mat(C.dk),St=K.mat(C.st),Wh=K.mat(0xE9ECEF);
 tracks(g,K,w-.3,.3,2.2,.24,Or);K.rbox(g,w*.72,.34,2.7,0,.66,0,Dk,.03);K.rbox(g,w*.6,.62,1.0,0,1.12,d*.25,Or,.05);K.rbox(g,w*.62,.5,.55,0,1.05,-d*.24,Or,.04);[.9,1.05,1.2].forEach(y=>K.box(g,w*.42,.03,.02,0,y,d*.25+.51,Dk));
 const sp=clamp(nv(c.outPct,100),0,100)/100,X=lerp(.75,sz.out/2,sp),Z=lerp(1.5,2.2,sp);
 S2.forEach(s=>S2.forEach(t=>{const a=V(s*w*.34,.85,t*1.15),k=V(s*lerp(.8,X*.62,sp),1.2,t*lerp(1.5,1.75,sp)),e=V(s*X,.1,t*Z);K.cyl(g,.16,.16,.3,14,a.x,.82,a.z,Dk);K.rod(g,a,k,.17,Or,false,.2);K.rod(g,k,e,.13,Wh,false,.15);K.rod(g,a.clone().add(V(0,-.12,0)),k.clone().lerp(e,.25),.07,St,true);K.cyl(g,.19,.21,.06,18,X*s,.03,Z*t,Dk);K.ball(g,.1,k.x,k.y,k.z,Dk);}));
 const u=new THREE.Group();u.position.set(0,0,G.zc);u.rotation.y=nv(c.boomRy,0)*D2R;g.add(u);K.cyl(u,.34,.38,.2,22,0,.95,0,Dk);K.ext(u,[[-.18,0],[.42,0],[.36,.62],[.05,.62]],.4,0,1.03,0,Or,.03);K.cyl(u,.15,.15,.36,16,0,1.25,.5,Dk,"x");
 const b=new THREE.Group();b.position.set(0,G.fy,G.fz);b.rotation.x=G.a;u.add(b);boom(b,K,G,sz,.24,.3,Or,Wh,Dk);
 const e=V(0,G.fy+Math.sin(G.a)*1.4-.13,G.fz-Math.cos(G.a)*1.4),s0=V(0,1.1,-.22),md=s0.clone().lerp(e,.55);K.rod(u,s0,md,.13,Dk,true);K.rod(u,md,e,.07,St,true);
 K.hook(u,0,G.ty-.1,Math.max(.8,G.ty-clamp(G.ty*.4,1,5)),G.tz,Or,Dk);guides(g,K,x,sz,G,X*2,Z*2+.4);
}
/* ───────── クローラークレーン ───────── */
function crawler(g,c,sz,x,K){
 const {w,d}=x,G=geo(c,sz,d),Bl=K.col(0x1F6E8C),Lt=K.mat(0xE6EAEE),Dk=K.mat(C.dk),Gl=K.mat(C.gl),St=K.mat(0x8C96A2);
 tracks(g,K,w-.76,.76,5.5,.5,Bl);K.rbox(g,w-1.3,.55,2.2,0,.75,0,Dk,.04);K.cyl(g,.95,1.0,.3,28,0,1.12,0,Dk);
 const u=new THREE.Group();u.rotation.y=nv(c.boomRy,0)*D2R;g.add(u);
 K.rbox(u,2.9,.3,5.0,0,1.4,.95,Dk,.04);K.rbox(u,1.0,1.5,3.1,1.0,2.25,1.5,Bl,.06);K.rbox(u,1.0,1.5,2.3,-1.0,2.25,1.9,Bl,.06);for(let i=0;i<8;i++)S2.forEach(s=>K.box(u,.02,.9,.05,s*1.51,2.3,.9+i*.24,Dk));
 K.rbox(u,1.02,1.7,1.5,1.0,2.4,-1.0,Lt,.07);K.box(u,.88,1.1,.03,1.0,2.6,-1.76,Gl);S2.forEach(s=>K.box(u,.03,1.0,1.1,1.0+s*.515,2.65,-1.0,Gl));K.box(u,.8,.03,1.0,1.0,3.27,-1.0,Gl);
 [0,.42,.84].forEach(k=>K.rbox(u,3.2,.4,.85,0,1.75+k,3.45,k===.42?Bl:Lt,.06));S2.forEach(s=>K.cyl(u,.33,.33,.7,20,s*.0,1.95,.2+s*.45,St,"x"));
 const mt=V(0,4.9,2.1);S2.forEach(s=>{K.rod(u,V(s*.5,1.6,.8),V(s*.35,mt.y,mt.z),.14,Bl);K.rod(u,V(s*.5,1.6,2.8),V(s*.35,mt.y,mt.z),.1,Bl);});K.cyl(u,.18,.18,.8,16,0,mt.y,mt.z,Dk,"x");
 const b=new THREE.Group();b.position.set(0,G.fy,G.fz);b.rotation.x=G.a;u.add(b);const r=new THREE.Group();r.rotation.y=Math.PI;b.add(r);
 const t0=2.4,t1=2.6,md=G.bl-t0-t1;[[0,t0,.45],[t0,md,1],[t0+md,t1,1]].forEach(([z,l,f],i)=>{const q=new THREE.Group();r.add(q);if(i===0){q.position.z=t0;q.rotation.y=Math.PI;K.lattice(q,l,1.25,1.25,Lt,Lt,1.1,.45);}else{q.position.z=z;K.lattice(q,l,1.25,1.25,Lt,Lt,1.45,i===2?.5:1);}});
 K.box(r,.7,.6,.4,0,0,G.bl-.1,Dk);S2.forEach(s=>K.cyl(r,.3,.3,.08,18,s*.14,-.1,G.bl+.1,Dk,"x"));
 const tp=V(0,G.ty,G.tz);S2.forEach(s=>K.rod(u,V(s*.3,mt.y,mt.z),V(s*.3,tp.y+.25,tp.z+.3),.035,Dk,true));
 K.hook(u,0,G.ty-.3,Math.max(1.6,G.ty-clamp(G.ty*.45,2,16)),G.tz-.15,K.mat(C.red),Dk);guides(g,K,x,sz,G);
}
/* ───────── 高所作業車 ───────── */
function aerialTruck(g,c,sz,x,K){
 const {w,d}=x,G=geo(c,sz,d),tyR=.41,L=1.75,y=.68,fz=-d/2+1.1,Wh=K.col(0xF1F3F5),Or=K.mat(0xE8751A),Dk=K.mat(C.dk),St=K.mat(C.st),Gy=K.mat(0xD5DAE0);
 cab(g,K,{w,L,H:1.72,y,z:-d/2,col:x.warn?0xD64545:0xF1F3F5,tyR,fz});chassis(g,K,{w,d,tyR,fz,rear:[d/2-1.9],z0:-d/2+L+.1});
 const a=-d/2+L+.35,b=d/2-.05;K.box(g,w*.96,.08,b-a,0,1.05,(a+b)/2,Gy);S2.forEach(s=>{const n=3,l=(b-a-.3)/n;for(let i=0;i<n;i++){K.rbox(g,.5,.5,l-.06,s*w*.36,1.34,a+.15+l*(i+.5),Wh,.02);K.box(g,.02,.05,.16,s*(w*.36+.26),1.42,a+.15+l*(i+.5),Dk);}});
 const sp=w+(sz.out-w)*clamp(nv(c.outPct,100),0,100)/100,zo=[a+.45,b-.45];zo.forEach(z=>S2.forEach(s=>{K.box(g,Math.max(.1,sp/2-.4),.17,.19,s*(sp/2+.4)/2,.86,z,St);K.cyl(g,.06,.06,.85,12,s*sp/2,.46,z,St);K.cyl(g,.18,.2,.06,16,s*sp/2,.03,z,Or);K.rbox(g,.17,.4,.24,s*sp/2,.88,z,Or,.02);}));
 const u=new THREE.Group();u.position.set(0,0,G.zc);u.rotation.y=nv(c.boomRy,0)*D2R;g.add(u);K.cyl(u,.5,.55,.25,24,0,1.25,0,Dk);K.ext(u,[[-.45,0],[.6,0],[1.15,1.75],[.6,1.75]],.62,0,1.4,0,Wh,.04);
 const bm=new THREE.Group();bm.position.set(0,G.fy,G.fz);bm.rotation.x=G.a;u.add(bm);boom(bm,K,G,sz,.34,.42,Wh,Or,Dk);
 const e=V(0,G.fy+Math.sin(G.a)*2.3-.2,G.fz-Math.cos(G.a)*2.3),s0=V(0,1.6,-.35),md=s0.clone().lerp(e,.55);K.rod(u,s0,md,.18,Dk,true);K.rod(u,md,e,.1,St,true);
 const k=new THREE.Group();k.position.set(0,G.ty-.1,G.tz-.55);u.add(k);K.box(k,1.2,.05,.7,0,0,0,Dk);K.rbox(k,1.2,.35,.03,0,.18,-.35,Or,0);K.rbox(k,1.2,.35,.03,0,.18,.35,Or,0);S2.forEach(s=>K.rbox(k,.03,.35,.7,s*.6,.18,0,Or,0));
 [.6,.95].forEach(yy=>{S2.forEach(s=>{K.rod(k,V(-.6,yy,s*.35),V(.6,yy,s*.35),.04,St,true);K.rod(k,V(s*.6,yy,-.35),V(s*.6,yy,.35),.04,St,true);});});S2.forEach(s=>S2.forEach(t=>K.rod(k,V(s*.6,0,t*.35),V(s*.6,.95,t*.35),.04,St,true)));K.rbox(k,.3,.2,.16,.35,.95,-.3,Dk,.02);
 guides(g,K,x,sz,G,sp,zo[1]-zo[0]+.6);
}
function scissor(g,c,sz,x,K){
 const {w,d}=x,Or=K.col(0xE8751A),Dk=K.mat(C.dk),St=K.mat(0xD5DAE0),Gy=K.mat(C.gy),fl=lerp(1.15,sz.floor,clamp(nv(c.boomPct,60),0,100)/100);
 K.rbox(g,w*.8,.42,d*.94,0,.43,0,Or,.04);K.box(g,w*.82,.05,d*.7,0,.66,0,Dk);S2.forEach(s=>{[-d*.33,d*.33].forEach(z=>K.wheel(g,s,s*w*.5,z,.2,.16,false));K.box(g,.02,.2,.5,s*w*.405,.43,0,Dk);});
 const n=5,h=(fl-.2-.72)/n,l=d*.84,half=Math.sqrt(Math.max(.04,(l*l-h*h)))/2;for(let i=0;i<n;i++){const y=.72+h*i;S2.forEach(s=>{const X=s*w*.3;K.rod(g,V(X,y,-half),V(X,y+h,half),.05,Or,false,.1);K.rod(g,V(X-s*.06,y,half),V(X-s*.06,y+h,-half),.05,Or,false,.1);K.cyl(g,.05,.05,.16,10,X,y+h/2,0,Dk,"x");});S2.forEach(t=>K.cyl(g,.025,.025,w*.6,8,0,y+h,t*half,Gy,"x"));}
 K.rod(g,V(0,.75,half*.7),V(0,.72+h*1.6,-half*.2),.12,Dk,true);
 K.rbox(g,w*.96,.12,d,0,fl-.06,0,Gy,.02);S2.forEach(s=>{[.55,1.05].forEach(y=>{K.rod(g,V(s*w*.47,fl+y,-d*.49),V(s*w*.47,fl+y,d*.49),.04,Or,true);K.rod(g,V(-w*.47,fl+y,s*d*.49),V(w*.47,fl+y,s*d*.49),.04,Or,true);});[-.49,-.16,.16,.49].forEach(t=>K.rod(g,V(s*w*.47,fl,t*d),V(s*w*.47,fl+1.05,t*d),.04,Or,true));K.box(g,.02,.14,d*.98,s*w*.47,fl+.07,0,Or);});K.rbox(g,.3,.26,.2,w*.28,fl+.95,-d*.44,Dk,.02);
}
/* ───────── フォークリフト・ローダー・ローラー ───────── */
function rops(g,K,w,z0,z1,y0,y1,m){S2.forEach(s=>{K.rod(g,V(s*w/2,y0,z0),V(s*w/2*.94,y1,z0+.14),.07,m);K.rod(g,V(s*w/2,y0,z1),V(s*w/2*.94,y1,z1-.08),.07,m);});K.rbox(g,w*1.04,.07,z1-z0+.1,0,y1+.03,(z0+z1)/2,m,.03);}
function seat(g,K,y,z){const B=K.mat(0x1E2126);K.rbox(g,.46,.12,.46,0,y,z,B,.04);K.rbox(g,.46,.52,.1,0,y+.3,z+.24,B,.04);const r=new THREE.Mesh(new THREE.TorusGeometry(.17,.022,8,20),B);r.position.set(0,y+.42,z-.46);r.rotation.x=-.9;g.add(r);K.rod(g,V(0,y,z-.66),V(0,y+.4,z-.47),.05,B,true);}
function fork(g,c,sz,x,K){
 const {w,d}=x,Or=K.col(0xE8751A),Dk=K.mat(C.dk),St=K.mat(0x9AA3AE),zf=-d/2+1.15;
 K.ext(g,[[zf+.1,.3],[zf+.1,.72],[zf+.7,.78],[zf+.75,1.0],[d/2-.2,1.08],[d/2-.1,.95],[d/2-.1,.3]],w*.84,0,0,0,Or,.05);K.rbox(g,w*.9,.75,.4,0,.66,d/2-.2,Dk,.08);
 S2.forEach(s=>{K.wheel(g,s,s*w*.5,zf+.4,.34,.24,false);K.wheel(g,s,s*w*.47,d/2-.5,.27,.2,false);K.box(g,.1,2.0,.12,s*.33,1.05,zf,Dk);K.box(g,.07,1.9,.08,s*.24,1.1,zf-.02,St);K.cyl(g,.035,.035,1.7,10,s*.15,1.0,zf+.04,St);
  K.box(g,.12,.05,1.05,s*.26,.1,zf-.62,Dk);K.box(g,.12,.55,.05,s*.26,.35,zf-.11,Dk);K.ball(g,.09,s*w*.36,1.75,zf+.18,K.mat(C.lamp));});
 [.2,.55,.95].forEach(y=>K.box(g,.8,.07,.06,0,y,zf-.08,Dk));S2.forEach(s=>K.rod(g,V(s*.36,.2,zf-.08),V(s*.36,1.2,zf-.08),.04,Dk));K.box(g,.76,.05,.04,0,1.2,zf-.08,Dk);
 rops(g,K,w*.84,zf+.3,d/2-.35,.95,2.03,Dk);[0,1,2,3].forEach(i=>K.box(g,w*.8,.03,.04,0,2.07,zf+.6+i*.3,Or));seat(g,K,1.14,.5);
}
function loader(g,c,sz,x,K){
 const {w,d}=x,Y=K.col(0xE3A914),Dk=K.mat(C.dk),Gl=K.mat(C.gl),St=K.mat(0x9AA3AE),r=.56;
 S2.forEach(s=>{K.wheel(g,s,s*w*.5,-.55,r,.38);K.wheel(g,s,s*w*.5,1.35,r,.38);K.box(g,.4,.06,1.15,s*w*.39,r*2+.07,1.35,Y);});
 K.ext(g,[[.35,.75],[.35,1.55],[1.0,1.62],[2.2,1.5],[2.45,1.25],[2.45,.7]],w*.62,0,0,0,Y,.06);K.rbox(g,w*.7,.6,.35,0,.85,2.4,Dk,.06);[1,1.15,1.3].forEach(y=>K.box(g,w*.4,.04,.02,0,y,2.47,Dk));K.rbox(g,w*.5,.55,1.3,0,.85,-.35,Dk,.04);
 K.ext(g,[[-.35,0],[-.22,1.15],[.75,1.15],[.82,0]],w*.62,0,1.45,0,Gl,.03);S2.forEach(s=>[[-.35,-.22],[.3,.3],[.82,.75]].forEach(q=>K.rod(g,V(s*w*.315,1.4,q[0]),V(s*w*.315,2.6,q[1]),.07,Y)));K.rbox(g,w*.72,.1,1.25,0,2.66,.27,Y,.04);K.cyl(g,.07,.07,.14,12,w*.2,2.78,.6,K.mat(C.or));
 S2.forEach(s=>{K.rod(g,V(s*.33,1.35,-.3),V(s*.33,1.1,-1.15),.1,Y,false,.22);K.rod(g,V(s*.33,1.1,-1.15),V(s*.33,.42,-1.72),.1,Y,false,.2);K.rod(g,V(s*.2,.8,-.35),V(s*.3,1.05,-1.1),.1,St,true);});K.rod(g,V(0,1.5,-.35),V(0,1.05,-1.45),.1,St,true);
 K.ext(g,[[-2.55,.05],[-2.55,.12],[-1.95,.16],[-1.72,.35],[-1.72,.95],[-1.8,1.0],[-1.66,1.0],[-1.62,.3],[-1.9,.05]],w*1.02,0,0,0,Dk,0);S2.forEach(s=>K.ext(g,[[-2.5,.06],[-1.66,.06],[-1.66,1.0],[-1.8,1.0]],.05,s*w*.51,0,0,Dk));
}
function roller(g,c,sz,x,K){
 const {w,d}=x,Y=K.col(0xE3A914),Dk=K.mat(C.dk),St=K.mat(0xA9B1BB),r=.42,z=-d/2+r;
 K.cyl(g,r,r,w*.92,36,0,r,z,St,"x");S2.forEach(s=>{K.cyl(g,r*.8,r*.8,.02,28,s*w*.462,r,z,Dk,"x");K.cyl(g,.12,.12,.1,14,s*w*.47,r,z,Y,"x");K.rbox(g,.07,.3,.95,s*w*.5,.55,z+.3,Y,.02);});K.rbox(g,w*1.0,.3,.16,0,.72,z+.62,Y,.03);
 for(let i=0;i<4;i++){const X=(-1.5+i)*w*.235;K.cyl(g,.4,.4,w*.21,24,X,.4,d/2-.4,K.mat(0x17191D),"x");}S2.forEach(s=>K.cyl(g,.2,.2,.03,16,s*w*.465,.4,d/2-.4,Y,"x"));
 K.ext(g,[[-.35,.62],[-.35,.95],[.2,1.0],[.35,1.15],[d/2-.1,1.12],[d/2,.95],[d/2,.8],[-.1,.62]],w*.94,0,0,0,Y,.05);rops(g,K,w*.84,-.3,.85,.95,2.42,Dk);seat(g,K,1.28,.35);
}
/* ───────── 一般車・緊急車 ───────── */
function car(g,c,sz,x,K){
 const {w,d}=x,B=K.col(0x8FA0B2),Gl=K.mat(C.gl),Dk=K.mat(C.dk),a=-d/2,f=d/4.4;
 K.ext(g,[[.06,.3],[0,.45],[.06,.68],[.35,.78],[1.15,.9],[3.85,.95],[4.3,.9],[4.4,.7],[4.36,.35],[4.2,.24],[.3,.22]].map(p=>[a+p[0]*f,p[1]]),w,0,0,0,B,.08);
 K.ext(g,[[1.1,.88],[1.85,1.4],[2.3,1.47],[3.2,1.44],[4.05,.92]].map(p=>[a+p[0]*f,p[1]]),w*.86,0,0,0,Gl,.06);K.ext(g,[[1.84,1.41],[2.3,1.49],[3.2,1.46],[3.42,1.34],[3.2,1.4],[2.3,1.43]].map(p=>[a+p[0]*f,p[1]]),w*.8,0,0,0,B,0);
 S2.forEach(s=>{K.rod(g,V(s*w*.43,.9,a+2.62*f),V(s*w*.4,1.43,a+2.66*f),.06,B);K.wheel(g,s,s*w*.495,a+.82*f,.32,.2,false);K.wheel(g,s,s*w*.495,a+3.5*f,.32,.2,false);K.rbox(g,.42,.12,.1,s*w*.34,.66,a+.07,K.mat(C.lamp),.02);K.rbox(g,.36,.14,.08,s*w*.36,.76,-a-.03,K.mat(C.red),.02);K.rbox(g,.18,.12,.1,s*(w/2+.06),.96,a+1.5*f,B,.02);[1.72,2.66].forEach(q=>K.box(g,.015,.5,.015,s*w*.5,.66,a+q*f,Dk));K.box(g,.02,.03,.14,s*w*.505,.8,a+2.5*f,Dk);});
 K.box(g,.9,.12,.05,0,.42,a+.03,Dk);K.box(g,.33,.16,.02,0,.45,a-.01,K.mat(C.wh));K.box(g,.33,.16,.02,0,.5,-a+.01,K.mat(C.wh));
}
function van(g,c,sz,x,K){
 const {w,d}=x,B=K.col(0xF1F3F5),Gl=K.mat(C.gl),Dk=K.mat(C.dk),a=-d/2;
 K.ext(g,[[a+.04,.28],[a,.5],[a+.06,.85],[a+.3,1.05],[a+.95,1.86],[a+1.2,1.97],[-a-.1,1.97],[-a,1.85],[-a,.3]],w,0,0,0,B,.07);K.rod(g,V(0,1.08,a+.33),V(0,1.84,a+.92),w*.84,Gl,false,.05);K.rbox(g,w*.78,.55,.03,0,1.5,-a+.01,Gl,.01);
 S2.forEach(s=>{const X=s*(w/2+.004);K.ext(g,[[a+.6,1.12],[a+1.05,1.72],[a+1.62,1.72],[a+1.62,1.12]],.03,X,0,0,Gl);[[a+1.75,1.15],[a+3.05,1.35]].forEach(q=>K.box(g,.03,.6,q[1]-.08,X,1.42,q[0]+q[1]/2,Gl));[a+1.68,a+2.98].forEach(z=>K.box(g,.015,1.5,.02,X,1.05,z,Dk));
  K.wheel(g,s,s*w*.495,a+.85,.32,.2,false);K.wheel(g,s,s*w*.495,-a-.95,.32,.2,false);K.rbox(g,.34,.2,.1,s*w*.35,.78,a+.04,K.mat(C.lamp),.02);K.rbox(g,.14,.55,.06,s*w*.43,.95,-a+.01,K.mat(C.red),.01);K.rbox(g,.18,.24,.08,s*(w/2+.1),1.25,a+.5,Dk,.02);});
 K.rbox(g,w*.98,.24,.14,0,.38,a+.03,Dk,.03);K.rbox(g,w*.98,.2,.12,0,.38,-a-.02,Dk,.03);K.box(g,.33,.16,.02,0,.42,a-.06,K.mat(C.wh));
 if(c.type!=="general"||c.size==="van")S2.forEach(s=>K.rod(g,V(s*w*.4,2.03,a+1.3),V(s*w*.4,2.03,-a-.3),.035,Dk,true));if(c.size==="van")[-.35,0,.3].forEach((k,i)=>K.cyl(g,.03,.03,3,8,k,2.07,.35,K.mat(C.st),"z")); // 屋根の脚立・単管
}
function ladder(g,c,sz,x,K){
 const {w,d}=x,R=K.col(0xC4201C),Wh=K.mat(C.wh),St=K.mat(0xCDD3DA),Dk=K.mat(C.dk),Bu=K.mat(0xFF3B30),tyR=.5,L=2.35,y=.78,fz=-d/2+1.5;
 cab(g,K,{w,L,H:1.95,y,z:-d/2,col:0xC4201C,tyR,fz});chassis(g,K,{w,d,tyR,fz,rear:[d/2-2.9,d/2-1.6],z0:-d/2+L+.2,noGuard:true});K.rbox(g,1.7,.2,.3,0,y+2.05,-d/2+.75,Bu,.05);K.box(g,w*.955,.1,L-.2,0,y+.36*1.95,-d/2+L/2+.06,Wh);
 const a=-d/2+L+.1,b=d/2-.1,l=b-a;K.rbox(g,w*.97,1.0,l,0,1.42,(a+b)/2,R,.04);K.box(g,w*.98,.1,l,0,1.28,(a+b)/2,Wh);S2.forEach(s=>{for(let i=0;i<4;i++){const z=a+.45+i*l*.2;if(i<2||i>2)K.box(g,.02,.72,l*.18,s*w*.49,1.45,z+.3,St);for(let k=0;k<5;k++)K.box(g,.03,.012,l*.18,s*w*.49,1.2+k*.13,z+.3,Dk);}[a+.5,b-.7].forEach(z=>K.rbox(g,.2,.55,.3,s*w*.45,.75,z,Dk,.02));K.cyl(g,.09,.09,.16,12,s*w*.4,2.0,b-.15,Bu);});
 K.cyl(g,.95,1.0,.2,28,0,2.02,d/2-2.2,Dk);K.rbox(g,1.3,.7,1.3,0,2.42,d/2-2.2,R,.05);K.rbox(g,.6,.7,.7,-.9,2.45,d/2-2.2,Wh,.04);
 const f=(hw,y0,z0,z1,m)=>{S2.forEach(s=>{K.rod(g,V(s*hw,y0,z0),V(s*hw,y0,z1),.07,m);K.rod(g,V(s*hw,y0+.34,z0),V(s*hw,y0+.34,z1),.05,m);const n=Math.round(Math.abs(z1-z0)/.5);for(let i=0;i<n;i++){const p=z0+(z1-z0)*i/n,q=z0+(z1-z0)*(i+1)/n;K.rod(g,V(s*hw,y0+(i%2?.34:0),p),V(s*hw,y0+(i%2?0:.34),q),.03,m);}});const n=Math.round(Math.abs(z1-z0)/.35);for(let i=0;i<n;i++)K.rod(g,V(-hw,y0,z0+(z1-z0)*(i+.5)/n),V(hw,y0,z0+(z1-z0)*(i+.5)/n),.03,m,true);};
 f(.48,2.85,-d/2+.5,d/2-1.5,St);f(.36,3.0,-d/2+.3,d/2-2.0,Wh);K.rbox(g,1.5,.75,.75,0,2.95,-d/2-.1+.45,R,.03);
}
function bus(g,c,sz,x,K){
 const {w,d,hgt}=x,h=nv(sz.h,3.1),Gr=K.col(0x3E8E6A),Wh=K.mat(0xF1F3F5),Gl=K.mat(C.gl),Dk=K.mat(C.dk),a=-d/2;
 K.ext(g,[[a+.05,.3],[a,1.0],[a+.12,h-.35],[a+.4,h-.15],[-a-.15,h-.15],[-a,h-.4],[-a,.3]],w,0,0,0,Wh,.07);K.box(g,w+.02,.55,d-.25,0,.72,0,Gr);K.rbox(g,w*.7,.25,2.4,0,h-.08,1.2,Wh,.05);
 K.rod(g,V(0,1.15,a-.0),V(0,2.3,a+.09),w*.9,Gl,false,.05);K.rbox(g,w*.62,.3,.05,0,2.55,a+.1,Dk,.01);K.box(g,w*.48,.16,.02,0,2.55,a+.06,K.mat(0xF0A030));K.rbox(g,w*.8,.8,.04,0,1.9,-a+.01,Gl,.01);
 S2.forEach(s=>{const X=s*(w/2+.005);K.box(g,.03,1.0,d-1.5,X,1.85,.3,Gl);for(let i=0;i<8;i++)K.box(g,.04,1.02,.07,X,1.85,a+1.1+i*(d-1.6)/7,Wh);K.wheel(g,s,s*w*.498,a+2.3,.48,.28);K.wheel(g,s,s*w*.498,-a-2.7,.48,.28);K.rbox(g,.4,.18,.06,s*w*.34,.78,a+.0,K.mat(C.lamp),.01);K.rbox(g,.2,.4,.05,s*w*.42,1.0,-a+.01,K.mat(C.red),.01);K.rod(g,V(X,2.5,a+.3),V(X+s*.22,2.35,a-.15),.03,Dk,true);K.rbox(g,.16,.34,.06,X+s*.2,2.1,a-.16,Dk,.02);});
 [[a+.55,1.0],[a+4.2,1.15]].forEach(q=>{K.box(g,.05,2.0,q[1],-w/2-.012,1.45,q[0]+q[1]/2,Dk);S2.forEach(s=>K.box(g,.05,1.7,q[1]*.4,-w/2-.02,1.5,q[0]+q[1]/2+s*q[1]*.23,Gl));});
}
/* ───────── 道具・資材 ───────── */
const txc={};
function board(t1,t2,bg,fg){ // 看板の文字（1回だけ描いて使い回す）
 const k=t1+t2;if(txc[k])return txc[k];const c=document.createElement("canvas");c.width=220;c.height=440;const q=c.getContext("2d");q.fillStyle=bg;q.fillRect(0,0,220,440);q.fillStyle="#fff";q.fillRect(0,0,220,120);q.textAlign="center";q.textBaseline="middle";
 for(let i=-1;i<8;i++){q.fillStyle=i%2?"#111":"#F5C400";q.beginPath();q.moveTo(i*40,440);q.lineTo(i*40+40,440);q.lineTo(i*40+80,400);q.lineTo(i*40+40,400);q.fill();}
 q.fillStyle="#111";q.font="700 28px 'Noto Sans JP',sans-serif";q.fillText(t2,110,62);q.fillStyle=fg;q.font="900 92px 'Noto Sans JP',sans-serif";[...t1].forEach((s,i)=>q.fillText(s,110,172+i*90-(t1.length>2?0:-20)));
 const t=new THREE.CanvasTexture(c);t.anisotropy=4;return txc[k]=t;
}
const GEAR={
 cone(g,x,K){const Or=K.col(0xE2501C),Wh=K.mat(C.wh),Dk=K.mat(C.dk),n=3,w=x.w;for(let i=0;i<n;i++){const X=-w/2+.2+(w-.4)*i/(n-1);K.box(g,.38,.04,.38,X,.02,0,Dk);K.cyl(g,.035,.15,.7,18,X,.38,0,Or);[[.3,.108],[.5,.076]].forEach(q=>K.cyl(g,q[1]-.012,q[1]+.01,.09,18,X,q[0],0,Wh));
   if(i<n-1){const m=5,l=(w-.4)/(n-1);for(let j=0;j<m;j++)K.cyl(g,.019,.019,l/m,8,X+l*(j+.5)/m,.66,0,j%2?K.mat(0xF5C400):Dk,"x");}}},
 barricade(g,x,K){const Y=K.col(0xF0B90B),Dk=K.mat(C.dk);[-1,0,1].forEach(k=>{const X=k*1.32;S2.forEach(s=>{S2.forEach(t=>K.rod(g,V(X+s*.55,0,t*.26),V(X+s*.55,.82,t*.02),.035,Y,true));});[.72,.45].forEach((y,j)=>S2.forEach(t=>{const z=t*lerp(.26,.02,y/.82);K.box(g,1.2,.17,.02,X,y,z,Y);for(let i=0;i<5;i++){const b=K.box(g,.1,.172,.024,X-.48+i*.24,y,z,Dk);b.rotation.z=0;}}));});},
 sign(g,x,K){const St=K.mat(C.st),Dk=K.mat(C.dk);S2.forEach(s=>{K.rod(g,V(s*.26,0,.02),V(s*.26,1.42,-.06),.03,St,true);K.rod(g,V(s*.24,0,-.46),V(s*.24,1.2,-.07),.03,St,true);});
  const p=K.box(g,.55,1.15,.02,0,.84,-.01,St);p.rotation.x=-.056;if(!K.L){const t=new THREE.Mesh(new THREE.BoxGeometry(.53,1.1,.004),new THREE.MeshLambertMaterial({map:board("工事中","ご協力ください","#F5C400","#111")}));t.position.set(0,.84,.008);t.rotation.x=-.056;g.add(t);}K.rbox(g,.34,.14,.2,0,.07,-.24,Dk,.03);},
 light(g,x,K){const Or=K.col(0xE8751A),Dk=K.mat(C.dk),St=K.mat(C.st);K.rbox(g,.5,.36,.62,0,.44,.05,Or,.04);K.box(g,.42,.2,.02,0,.44,-.27,Dk);S2.forEach(s=>{K.rod(g,V(s*.27,.1,-.35),V(s*.27,.1,.45),.035,Dk,true);K.wheel(g,s,s*.34,.3,.14,.07,false);});
  for(let i=0;i<3;i++){const a=i*2.094+.5;K.rod(g,V(0,.75,-.12),V(Math.cos(a)*.48,.02,-.12+Math.sin(a)*.42),.03,St,true);}K.cyl(g,.028,.028,1.5,10,0,1.3,-.12,St);K.cyl(g,.02,.02,1.3,10,0,2.35,-.12,St);K.ball(g,.42,0,3.05,-.12,K.L?K.mat(1):K.mat(0xFFFBEA,{emissive:0x8A8466}),.78);K.cyl(g,.12,.12,.1,14,0,2.7,-.12,Dk);},
 genset(g,x,K){const {w,d}=x,B=K.col(0x2E6FB0),Dk=K.mat(C.dk),St=K.mat(C.st);S2.forEach(s=>K.box(g,.1,.12,d,s*w*.38,.06,0,Dk));K.rbox(g,w*.94,1.02,d*.97,0,.64,0,B,.05);S2.forEach(s=>{for(let i=0;i<7;i++)K.box(g,.02,.03,d*.3,s*w*.475,.4+i*.09,-d*.28,Dk);[.05,.3].forEach(k=>{K.box(g,.012,.8,.012,s*w*.474,.64,d*k,Dk);});K.box(g,.03,.04,.12,s*w*.48,.7,d*.1,St);});K.box(g,w*.6,.5,.02,0,.68,-d*.488,Dk);K.box(g,w*.5,.42,.02,0,.68,d*.488,St);K.cyl(g,.05,.05,.16,12,-w*.25,1.2,-d*.3,Dk);K.tube(g,[V(-.2,1.15,0),V(-.1,1.3,0),V(.1,1.3,0),V(.2,1.15,0)],.02,St);},
 toilet(g,x,K){const {w,d}=x,B=K.col(0x8FC1D8),Wh=K.mat(0xF4F6F8),Dk=K.mat(0x55606C);K.rbox(g,w,.3,d,0,.15,0,Dk,.03);K.rbox(g,w*.94,1.95,d*.78,0,1.28,-d*.08,B,.05);K.ext(g,[[-d*.48,2.25],[-d*.4,2.5],[d*.24,2.5],[d*.33,2.25]],w,0,0,0,Wh,.04);K.rbox(g,w*.66,1.78,.03,0,1.25,d*.315,Wh,.01);K.box(g,w*.3,.14,.02,0,1.95,d*.335,Dk);K.box(g,.05,.16,.05,w*.24,1.2,d*.34,Dk);[0,1].forEach(i=>K.box(g,w*.7,.05,.22,0,.1+i*.14,d*.47-i*.1,Dk));K.cyl(g,.045,.045,.5,10,w*.36,2.4,-d*.42,Wh);S2.forEach(s=>K.box(g,.02,.16,.45,s*w*.475,2.05,-d*.08,Wh));},
 rebar(g,x,K){const {w,d}=x,R=K.col(0x8A4B2E),Wd=K.mat(0xB98F5A),Y=K.mat(0xF0B90B);[-.36,0,.36].forEach(k=>K.box(g,w,.1,.1,0,.05,k*d,Wd));[-.32,.32].forEach((X,b)=>{for(let r=0;r<5;r++)for(let i=0;i<9-r;i++)K.cyl(g,.028,.028,d-(i*7+r*3+b)%4*.05,6,X+(i-(8-r)/2)*.06,.13+r*.053,((i+r)%3-1)*.05,R,"z");[-.3,.3].forEach(k=>K.box(g,.58,.02,.03,X,.37,k*d,Y));});K.box(g,.02,.16,.22,.32,.3,d/2+.03,Y);},
 hbeam(g,x,K){const {w,d}=x,R=K.col(0x94543A),Wd=K.mat(0xB98F5A);[-.34,.34].forEach(k=>K.box(g,w,.12,.12,0,.06,k*d,Wd));[-.62,0,.62].forEach((X,i)=>hb(g,K,.35,.35,d-i*.3,X,.3,0,R));[-.34,.34].forEach(k=>K.box(g,w*.8,.07,.1,0,.51,k*d,Wd));[-.31,.31].forEach((X,i)=>hb(g,K,.35,.35,d-.6-i*.4,X,.73,.1,R));},
 form(g,x,K){const Y=K.col(0xE0A23A),Wd=K.mat(0xA8804F),St=K.mat(C.st);[-.7,0,.7].forEach(z=>K.box(g,1.8,.09,.09,0,.045,z,Wd));for(let i=0;i<12;i++){const o=((i*5)%3-1)*.02;K.box(g,.88,.018,1.8,-.45+o,.11+i*.06,o,Y);S2.forEach(s=>K.box(g,.05,.04,1.8,-.45+o+s*.38,.14+i*.06,o,Wd));K.box(g,.05,.04,1.8,-.45+o,.14+i*.06,o,Wd);}for(let r=0;r<5;r++)for(let i=0;i<9;i++)K.cyl(g,.03,.03,1.9,8,.14+i*.085,.13+r*.07,0,St,"z");S2.forEach(s=>[.1,.88].forEach(X=>K.box(g,.03,.55,.03,X,.3,s*.6,K.mat(0x2E6FB0))));},
 rack(g,x,K){const {w,d,hgt}=x,B=K.col(0x2E6FB0),St=K.mat(0xC6CDD5),Or=K.mat(0xD9A11E);S2.forEach(s=>{S2.forEach(t=>K.rod(g,V(s*(w/2-.04),0,t*d*.4),V(s*(w/2-.04),1.3,t*d*.4),.06,B));K.rod(g,V(s*(w/2-.04),.1,-d*.4),V(s*(w/2-.04),.1,d*.4),.06,B);K.rod(g,V(-w/2,.12,s*d*.4),V(w/2,.12,s*d*.4),.07,B);});
  for(let i=0;i<11;i++){const X=-w/2+.13+i*.1;S2.forEach(s=>{K.rod(g,V(X,.2,s*.44),V(X,1.28,s*.44),.042,St,true);});K.rod(g,V(X,1.26,-.44),V(X,1.26,.44),.042,St,true);K.rod(g,V(X,.75,-.44),V(X,.75,.44),.035,St,true);}for(let i=0;i<4;i++)K.box(g,w*.8,.04,.24,0,.2+i*.05,-.18+i%2*.3,Or);},
 flecon(g,x,K){const Bk=K.col(0x2C3138),B=K.col(0xE9ECEF),So=K.mat(0x7A6247);[-1.13,0,1.13].forEach((X,i)=>{const m=i===1?Bk:B;K.lathe(g,[[0,0],[.0,.46],[.06,.52],[.45,.55],[.85,.52],[.98,.44],[1.0,.3]],m,20).position.set(X,0,0);K.cyl(g,.3,.3,.03,18,X,1.0,0,So);S2.forEach(s=>K.tube(g,[V(X-.3,.85,s*.36),V(X-.16,1.2,s*.26),V(X+.16,1.2,s*.26),V(X+.3,.85,s*.36)],.022,m,10));});},
 bin(g,x,K){const {w,d}=x,G=K.col(0x3E7A5A),G2=K.mat(0x2F6047),Wd=K.mat(0xB98F5A),So=K.mat(0x8A8F96),h=1.35;K.box(g,w*.9,.12,d*.94,0,.14,0,G2);S2.forEach(s=>K.box(g,.12,.14,d,s*.42,.07,0,G2));const sh=[[-d/2+.35,.2],[d/2-.05,.2],[d/2,h],[-d/2,h]];S2.forEach(s=>{K.ext(g,sh,.06,s*(w/2-.03),0,0,G,0);for(let i=0;i<5;i++)K.box(g,.07,h-.25,.07,s*(w/2+.01),.2+(h-.2)/2,-d*.3+i*d*.18,G2);K.box(g,.1,.09,d,s*(w/2),h,0,G2);});K.rod(g,V(0,.2,-d/2+.35),V(0,h,-d/2),w-.06,G,false,.05);K.box(g,w-.06,h-.2,.06,0,.2+(h-.2)/2,d/2-.04,G);S2.forEach(s=>K.rod(g,V(s*.2,.35,-d/2+.2),V(s*.2,.95,-d/2-.02),.05,G2,true));K.box(g,w*.88,.05,d*.84,0,h*.68,.04,So);for(let i=0;i<9;i++){const b=K.box(g,.16+(i%3)*.1,.08,.9+(i%4)*.25,(i%3-1)*.45,h*.74+(i%4)*.07,-d*.28+(i*.31)%1.9,i%3?Wd:So);b.rotation.set(.1*(i%3-1),i*1.3,.15*(i%2?1:-1));}},
 bucket(g,x,K){const R=K.col(0xC4352B),Dk=K.mat(C.dk),St=K.mat(C.st);K.lathe(g,[[.42,.14],[.9,.55],[1.38,.56],[1.38,.5],[.92,.48]],R,26);K.cyl(g,.15,.13,.2,16,0,.34,0,Dk);for(let i=0;i<4;i++){const a=i*Math.PI/2+.785;K.rod(g,V(Math.cos(a)*.6,0,Math.sin(a)*.6),V(Math.cos(a)*.54,1.0,Math.sin(a)*.54),.05,Dk);}const r=new THREE.Mesh(new THREE.TorusGeometry(.6,.025,8,28),Dk);r.rotation.x=Math.PI/2;r.position.y=.06;g.add(r);S2.forEach(s=>K.rod(g,V(s*.55,1.35,0),V(s*.06,1.68,0),.035,St,true));const t=new THREE.Mesh(new THREE.TorusGeometry(.08,.02,8,18),St);t.position.y=1.68;g.add(t);K.cyl(g,.49,.49,.02,24,0,1.24,0,K.mat(0x9BA1A8));K.rod(g,V(.18,.34,0),V(.62,.5,.1),.035,St,true);},
};
/* ───────── まわりの物・小型の仮設 ───────── */
function tree(g,c,sz,x,K){const {w}=x,h=nv(x.hgt,6),r=w/2,Tk=K.mat(0x6B4E35),A=[K.mat(0x4C7A45),K.mat(0x5C8C50),K.mat(0x3F6B3B)];K.cyl(g,.09,.15,h*.5,10,0,h*.25,0,Tk);[[.5,.3],[-.5,.1],[.1,-.55]].forEach(q=>K.rod(g,V(0,h*.4,0),V(q[0]*r*.8,h*.62,q[1]*r*.8),.08,Tk,true));
 const P=[[0,.72,0,.72],[.45,.62,.2,.52],[-.42,.66,.25,.5],[.1,.6,-.48,.5],[-.3,.82,-.25,.48],[.28,.86,.12,.46],[0,.93,.05,.36]];P.forEach((q,i)=>{const o=new THREE.Mesh(new THREE.IcosahedronGeometry(q[3]*r,2),A[i%3]);o.position.set(q[0]*r,q[1]*h,q[2]*r);o.rotation.set(i,i*2,0);o.scale.y=.86;o.castShadow=!K.L;g.add(o);});K.box(g,1.0,.1,1.0,0,.05,0,K.mat(0x8C8F94));K.box(g,.84,.04,.84,0,.1,0,Tk);}
function signal(g,c,sz,x,K){const h=5.6,St=K.mat(0x8A949F),Dk=K.mat(0x2A3036);K.cyl(g,.08,.11,h,14,0,h/2,0,St);K.cyl(g,.2,.22,.1,16,0,.05,0,St);K.rod(g,V(0,h-.35,0),V(0,h-.1,-2.6),.09,St,true);K.rod(g,V(0,h-1.1,0),V(0,h-.25,-1.2),.05,St,true);const q=new THREE.Group();q.position.set(0,h-.35,-2.2);g.add(q);K.rbox(q,.16,.42,1.25,0,0,0,Dk,.05);[0xE03A2E,0xF2B21A,0x2FAE7A].forEach((m,i)=>{K.cyl(q,.145,.145,.04,20,-.09,0,(i-1)*.38,K.mat(m),"x");const v=K.cyl(q,.17,.17,.16,16,-.15,.03,(i-1)*.38,Dk,"x");v.visible=false;q.remove(v);K.box(q,.18,.03,.32,-.16,.17,(i-1)*.38,Dk);});
 K.rbox(g,.16,.62,.3,.14,2.6,0,Dk,.03);[0xE03A2E,0x2FAE7A].forEach((m,i)=>K.box(g,.02,.22,.22,.23,2.74-i*.28,0,K.mat(m)));K.cyl(g,.3,.3,.03,24,0,3.5,-.12,K.mat(0x2A5FB0),"z");K.cyl(g,.22,.22,.035,24,0,3.5,-.125,K.mat(C.wh),"z");K.rbox(g,.24,.34,.18,0,1.3,.14,St,.02);}
function padmount(g,c,sz,x,K){const {w,d,hgt}=x,G=K.col(0x7C8C7A),G2=K.mat(0x647362),Dk=K.mat(0x3A443A);K.box(g,w+.16,.12,d+.16,0,.06,0,K.mat(0xA7ABB0));K.rbox(g,w,hgt-.2,d,0,.12+(hgt-.2)/2,0,G,.03);K.ext(g,[[-d/2-.05,hgt-.08],[d/2+.05,hgt-.08],[d/2-.05,hgt],[-d/2+.05,hgt]],w+.08,0,0,0,G2,0);S2.forEach(s=>{K.box(g,.012,hgt-.3,.02,0,hgt/2,s*(d/2+.004),Dk);K.box(g,.04,.16,.04,.08*s,hgt*.5,d/2+.02,Dk);for(let i=0;i<4;i++)[-1,1].forEach(t=>K.box(g,w*.3,.02,.02,t*w*.25,.3+i*.05,s*(d/2+.008),Dk));});K.box(g,.22,.2,.01,-w*.25,hgt*.72,d/2+.008,K.mat(0xF0C420));}
function koma(g,c,sz,x,K){const {w,d,hgt}=x,B=K.col(0xE8751A),St=K.mat(0xB9C1CA),Dk=K.mat(C.dk),z=-d/2+.28;K.rbox(g,w+.25,.14,d+.25,0,.07,0,Dk,.02);const m=new THREE.Group();m.position.set(0,.1,z);m.rotation.x=-Math.PI/2;g.add(m);K.lattice(m,hgt-.1,.34,.3,St,St,.75,1);for(let y=4;y<hgt;y+=4)S2.forEach(s=>K.rod(g,V(s*.17,y,z-.1),V(s*.4,y,z-.75),.05,Dk,true));
 const t=Math.max(1.4,hgt*.35),zc=.28;K.box(g,w,.08,d-.6,0,t,zc,Dk);S2.forEach(s=>{[.5,1.0].forEach(y=>{K.rod(g,V(s*w/2,t+y,zc-(d-.6)/2),V(s*w/2,t+y,zc+(d-.6)/2),.04,B,true);K.rod(g,V(-w/2,t+y,zc+s*(d-.6)/2),V(w/2,t+y,zc+s*(d-.6)/2),.04,B,true);});S2.forEach(q=>K.rod(g,V(s*w/2,t,zc+q*(d-.6)/2),V(s*w/2,t+1,zc+q*(d-.6)/2),.045,B,true));K.rod(g,V(s*.2,t,z+.2),V(s*.2,t+1.1,z+.2),.06,B);});K.rbox(g,.5,.45,.4,w*.25,t+.3,zc,K.mat(0xC79B62),.01);
 K.rbox(g,.6,.3,.5,0,hgt+.1,z,B,.03);K.cyl(g,.14,.14,.3,16,0,hgt+.05,z+.3,Dk,"x");K.rod(g,V(0,hgt,z+.3),V(0,t+1.1,z+.25),.02,Dk,true);K.rbox(g,.35,.6,.25,w*.5,.45,z,B,.03);}

/* ───────── オールテレーンクレーン ───────── */
function at(g,c,sz,x,K){
 const {w,d}=x,G=geo(c,sz,d),Y=K.col(0xE8B820),Y2=K.mat(0xC99A12),Dk=K.mat(C.dk),St=K.mat(C.st),Gl=K.mat(C.gl),Wh=K.mat(C.wh),r=.66,a=-d/2;
 cab(g,K,{w,L:1.75,H:1.55,y:1.05,z:a,col:x.warn?0xD64545:0xE8B820,tyR:.01,fz:a+.8});
 K.box(g,1.1,.5,d-.6,0,1.05,.1,Dk);K.rbox(g,w*.97,.34,d-2.1,0,1.62,1.0,Y,.04);K.rbox(g,w*.97,.7,.5,0,1.35,d/2-.28,Y2,.04);
 [a+2.5,a+4.15,a+7.3,a+8.95,a+10.6].forEach(z=>S2.forEach(s=>{K.wheel(g,s,s*w*.49,z,r,.42);K.box(g,.44,.06,1.45,s*w*.4,r*2+.08,z,Y2);}));
 const sp=w+(sz.out-w)*clamp(nv(c.outPct,100),0,100)/100,zo=[a+5.7,d/2-.9];zo.forEach(z=>S2.forEach(s=>{const e=s*sp/2;K.box(g,Math.max(.1,sp/2-w*.25),.3,.34,(e+s*w*.25)/2,1.15,z,Y);K.cyl(g,.12,.12,1.05,14,e,.6,z,St);K.cyl(g,.3,.32,.09,20,e,.045,z,Dk);K.box(g,.3,.42,.4,e,1.15,z,Y2);K.box(g,.02,.42,.5,s*(w*.49),1.5,z,Dk);}));
 const u=new THREE.Group();u.position.set(0,0,G.zc);u.rotation.y=nv(c.boomRy,0)*D2R;g.add(u);K.cyl(u,.95,1.0,.26,30,0,1.92,0,Dk);K.rbox(u,1.9,.4,3.6,0,2.2,.9,Y,.05);
 S2.forEach(s=>K.ext(u,[[-.2,0],[1.9,0],[1.8,.95],[1.2,.95]],.14,s*.42,2.35,0,Y,0));K.rbox(u,2.6,.95,.95,0,2.55,3.0,Dk,.06);K.rbox(u,2.62,.12,.97,0,3.05,3.0,Y,.02);K.cyl(u,.3,.3,.7,20,0,2.75,2.15,Dk,"x");
 K.ext(u,[[-1.75,0],[-1.6,1.3],[-.2,1.45],[-.1,0]],.86,-.98,2.05,0,Y,.05);K.rod(u,V(-.98,2.25,-1.78),V(-.98,3.3,-1.64),.74,Gl,false,.04);S2.forEach(s=>K.ext(u,[[-1.45,.5],[-1.38,1.2],[-.4,1.3],[-.35,.5]],.03,-.98+s*.44,2.05,0,Gl));K.box(u,.7,.03,1.0,-.98,3.5,-.85,Gl);
 const b=new THREE.Group();b.position.set(0,G.fy,G.fz);b.rotation.x=G.a;u.add(b);boom(b,K,G,sz,.72,.86,Y,K.mat(0xF0D060),Dk);
 const e=V(0,G.fy+Math.sin(G.a)*4.6-.4*Math.cos(G.a),G.fz-Math.cos(G.a)*4.6-.4*Math.sin(G.a)),s0=V(0,2.3,-.9),md=s0.clone().lerp(e,.55);K.rod(u,s0,md,.34,Y2,true);K.rod(u,md,e,.2,St,true);
 K.hook(u,0,G.ty-.3,Math.max(1.6,G.ty-clamp(G.ty*.4,2,14)),G.tz-.05,K.mat(C.red),Dk);guides(g,K,x,sz,G);
}
/* ───────── 架装ちがいのトラック ───────── */
function base(g,K,x,o){ // 2t級・4t級・大型の前半分と車台。荷台の前端を返す
 const {w,d}=x,T={s:{tyR:.36,L:1.45,H:1.62,y:.57,f:.95,r:[d/2-1.15]},m:{tyR:.41,L:1.75,H:1.78,y:.68,f:1.1,r:[d/2-1.7]},l:{tyR:.5,L:2.1,H:2.15,y:.8,f:1.35,r:[d/2-2.6,d/2-1.3]}}[o.k],fz=-d/2+T.f;
 cab(g,K,{w:Math.min(w,o.cw||w),L:T.L,H:T.H,y:T.y,z:-d/2,col:x.warn?0xD64545:o.col,tyR:T.tyR,fz});chassis(g,K,{w,d,tyR:T.tyR,fz,rear:o.rear||T.r,z0:-d/2+T.L+.1,noGuard:o.noGuard});return {a:-d/2+T.L+.16,b:d/2,f:T.tyR*2+.12,T};
}
function boxBody(g,K,x,o){ // 箱型の荷台
 const {a,b,f,h,col}=o,w=x.w*.985,l=b-a,m=(a+b)/2,M=K.mat(col),Dk=K.mat(C.dk),St=K.mat(C.st);K.rbox(g,w,h-f,l,0,(h+f)/2,m,M,.03);K.box(g,w+.01,.1,l,0,f+.03,m,St);K.box(g,w+.01,.06,l,0,h-.04,m,St);
 S2.forEach(s=>{const n=Math.round(l/.5);for(let i=1;i<n;i++)K.box(g,.02,h-f-.25,.035,s*w/2,(h+f)/2,a+l*i/n,St);if(o.band)K.box(g,.03,(h-f)*.26,l-.1,s*(w/2+.004),f+(h-f)*.42,m,K.mat(o.band));if(o.wing)K.box(g,.03,.05,l-.1,s*(w/2+.01),f+(h-f)*.42,m,Dk);K.box(g,.03,h-f-.1,.03,s*.02,(h+f)/2,b+.005,Dk);K.rod(g,V(s*.3,f+.1,b+.03),V(s*.3,h-.15,b+.03),.03,St,true);K.box(g,.16,.05,.04,s*.3,f+.7,b+.05,Dk);});
}
const TANK=(g,K,o)=>{ // 横置きタンク
 const t=new THREE.Group();t.position.set(0,o.y,o.a);t.rotation.x=Math.PI/2;t.scale.x=o.sx||1;g.add(t);const l=o.b-o.a,r=o.r;K.lathe(t,[[0,0],[.0,r*.45],[.1,r*.85],[.22,r],[l-.22,r],[l-.1,r*.85],[l,r*.45],[l,0]],o.m,30);[.25,.5,.75].forEach(k=>K.cyl(t,r+.025,r+.025,.06,30,0,l*k,0,o.m2));
};
const TRK={
 kei(g,x,K){const {d}=x;cab(g,K,{w:x.w,L:1.2,H:1.32,y:.46,z:-d/2,col:x.warn?0xD64545:0xF1F3F5,tyR:.27,fz:-d/2+.62});chassis(g,K,{w:x.w,d,tyR:.27,fz:-d/2+.62,rear:[d/2-.75],z0:-d/2+1.4,noGuard:true});const a=-d/2+1.28,b=d/2,f=.68,m=(a+b)/2,Wh=K.mat(0xE3E7EC),Dk=K.mat(C.dk);K.box(g,1.44,.07,b-a,0,f,m,Dk);S2.forEach(s=>K.rbox(g,.04,.28,b-a,s*.71,f+.17,m,Wh,.01));K.rbox(g,1.42,.28,.04,0,f+.17,b-.02,Wh,.01);S2.forEach(s=>K.rod(g,V(s*.66,f,a+.04),V(s*.66,1.72,a+.04),.04,Dk));[1.2,1.5,1.72].forEach(y=>K.rod(g,V(-.66,y,a+.04),V(.66,y,a+.04),.035,Dk));K.rbox(g,.55,.35,.5,-.3,f+.22,a+.5,K.mat(0xC79B62),.01);K.cyl(g,.16,.16,.34,16,.35,f+.21,a+.55,K.mat(0x2E6FB0));[.1,.2,.3].forEach(X=>K.rod(g,V(X,f+.1,b-.1),V(X,1.78,a+.1),.035,K.mat(C.st),true));},
 box4(g,x,K){const t=base(g,K,x,{k:"m",col:0xF1F3F5});boxBody(g,K,x,{a:t.a,b:t.b,f:t.f,h:x.h,col:0xECEFF2});},
 wing(g,x,K){const t=base(g,K,x,{k:"l",col:0xF1F3F5});boxBody(g,K,x,{a:t.a,b:t.b,f:t.f,h:x.h,col:0xDDE4EC,wing:1,band:0x2F66B5});K.ext(g,[[.25,0],[1.35,.65],[2.0,.7],[2.0,0]],x.w*.8,0,2.95,-x.d/2,K.mat(0xF1F3F5),.04);},
 deliv(g,x,K){const t=base(g,K,x,{k:"s",col:0xF1F3F5,noGuard:true});boxBody(g,K,x,{a:t.a,b:t.b,f:t.f,h:x.h,col:0xF1F3F5,band:0x2E8B6A});},
 selfl(g,x,K){const t=base(g,K,x,{k:"l",col:0x2F66B5,rear:[x.d/2-3.4,x.d/2-2.1]}),w=x.w,Y=K.mat(0xE3A914),Dk=K.mat(C.dk),St=K.mat(0x8C96A2),b=x.d/2;K.ext(g,[[t.a,t.f],[b-1.6,t.f],[b,.45],[b,.62],[b-1.5,t.f+.16],[t.a,t.f+.16]],w*.97,0,0,0,St,.01);const n=26;for(let i=0;i<n;i++)K.box(g,w*.9,.02,.05,0,t.f+.175,t.a+.3+i*(b-1.9-t.a)/n,Dk);S2.forEach(s=>{K.box(g,.05,.1,b-1.6-t.a,s*w*.485,t.f+.1,(t.a+b-1.6)/2,Y);K.rod(g,V(s*w*.3,t.f-.05,t.a+.05),V(s*w*.3,.1,t.a+.05),.14,Y);});K.rbox(g,w*.9,.9,.1,0,t.f+.55,t.a+.08,Y,.02);K.cyl(g,.16,.16,.6,16,0,t.f+.42,t.a+.35,Dk,"x");
  const e=new THREE.Group();e.position.set(0,t.f+.18,(t.a+b)/2-.3);g.add(e);const sz=cobjSize("backhoe","02");prev(e,{type:"backhoe",size:"02",boomRy:0,boomAngle:12,armPct:35},sz,Object.assign({},x,{w:sz.w,d:sz.d,hgt:sz.h,seld:false}));},
 packer(g,x,K){const t=base(g,K,x,{k:"s",col:0x3F8FC4,noGuard:true}),w=x.w*.97,Bd=K.mat(0x3F8FC4),Wh=K.mat(C.wh),Dk=K.mat(C.dk),b=x.d/2,h=x.h;K.ext(g,[[t.a,t.f],[t.a,h-.08],[b-1.25,h-.05],[b-1.1,t.f-.05]],w,0,0,0,Bd,.05);K.ext(g,[[b-1.2,h-.02],[b-.45,h-.12],[b-.02,1.75],[b-.02,1.55],[b-.45,1.5],[b-.5,1.05],[b-.02,1.0],[b-.02,.62],[b-.9,.5],[b-1.15,.7]],w,0,0,0,Wh,.03);K.box(g,w*.9,.46,.03,0,1.28,b-.47,Dk);S2.forEach(s=>{K.box(g,.02,.3,1.9,s*(w/2+.005),1.5,(t.a+b-1.3)/2,Wh);K.box(g,.13,.3,.03,s*w*.42,.8,b,K.mat(C.red));K.cyl(g,.06,.06,.12,12,s*w*.42,h-.02,b-.6,K.mat(C.or));});},
 water(g,x,K){const t=base(g,K,x,{k:"m",col:0xF1F3F5}),Bl=K.mat(0x4E9AC9),Wh=K.mat(0xF1F3F5),St=K.mat(C.st),b=x.d/2;TANK(g,K,{a:t.a+.1,b:b-.75,y:t.f+.86,r:.78,sx:1.3,m:Wh,m2:Bl});K.box(g,1.5,.16,b-t.a-.9,0,t.f+.08,(t.a+b-.6)/2,K.mat(C.dk));S2.forEach(s=>K.box(g,.02,.3,b-t.a-1.4,s*1.02,t.f+.86,(t.a+b-.65)/2,Bl));K.cyl(g,.25,.25,.1,18,0,t.f+1.66,(t.a+b)/2-.3,St);K.rbox(g,1.6,.7,.55,0,t.f+.35,b-.35,Bl,.04);K.cyl(g,.05,.05,1.9,10,0,.55,b+.0,St,"x");for(let i=0;i<7;i++)K.cyl(g,.03,.05,.1,8,-.78+i*.26,.48,b+.02,St);K.cyl(g,.05,.05,1.7,10,0,.42,-x.d/2-.02,St,"x");S2.forEach(s=>K.rod(g,V(s*.18,t.f,b-.6),V(s*.18,t.f+1.5,b-.72),.035,St,true));},
 vac(g,x,K){const t=base(g,K,x,{k:"m",col:0xF1F3F5}),Gn=K.mat(0x3E8E6A),St=K.mat(C.st),Dk=K.mat(C.dk),b=x.d/2;TANK(g,K,{a:t.a+.75,b:b-.15,y:t.f+.95,r:.85,sx:1.12,m:Gn,m2:St});K.rbox(g,1.9,1.0,.6,0,t.f+.55,t.a+.35,St,.04);K.box(g,1.5,.16,b-t.a-.3,0,t.f+.08,(t.a+b)/2,Dk);K.cyl(g,.6,.6,.06,26,0,t.f+.95,b-.1,St,"z");for(let i=0;i<8;i++){const a=i*.785;K.cyl(g,.04,.04,.1,8,Math.cos(a)*.52,t.f+.95+Math.sin(a)*.52,b-.07,Dk,"z");}
  S2.forEach(s=>{const P=[];for(let i=0;i<=8;i++)P.push(V(s*(1.02+.02*(i%2)),t.f+.25+.06*Math.sin(i),t.a+.9+i*(b-t.a-1.4)/8));K.tube(g,P,.07,Dk,30);});K.cyl(g,.12,.12,.25,14,0,t.f+1.86,0,St);},
 pumper(g,x,K){const t=base(g,K,x,{k:"s",col:0xC4201C,noGuard:true}),w=x.w*.97,R=K.mat(0xC4201C),St=K.mat(0xCDD3DA),Wh=K.mat(C.wh),Dk=K.mat(C.dk),Bu=K.mat(0xFF3B30),b=x.d/2,l=b-t.a;K.rbox(g,w,1.25,l,0,t.f+.55,(t.a+b)/2,R,.04);K.box(g,w+.01,.1,l,0,t.f+.2,(t.a+b)/2,Wh);K.rbox(g,1.4,.18,.28,0,.57+1.72,-x.d/2+.7,Bu,.05);
  S2.forEach(s=>{for(let i=0;i<3;i++){const z=t.a+l*(i+.5)/3;if(i===1){K.box(g,.03,.8,l*.27,s*w/2,t.f+.7,z,Dk);for(let q=0;q<4;q++)K.cyl(g,.08,.08,.08,14,s*(w/2+.03),t.f+.5+(q%2)*.3,z-.25+(q>1?.45:0),St,"x");}else{K.box(g,.03,.8,l*.27,s*w/2,t.f+.72,z,St);for(let k=0;k<6;k++)K.box(g,.04,.012,l*.27,s*w/2,t.f+.4+k*.13,z,Dk);}}K.cyl(g,.08,.08,.14,12,s*w*.42,t.f+1.25,b-.1,Bu);K.rod(g,V(s*.28+.3,t.f+1.35,t.a),V(s*.28+.3,t.f+1.35,b),.06,St);});for(let i=0;i<9;i++)K.rod(g,V(.02,t.f+1.35,t.a+.2+i*l/9.5),V(.58,t.f+1.35,t.a+.2+i*l/9.5),.03,St,true);K.cyl(g,.07,.05,.8,12,-.5,t.f+1.45,(t.a+b)/2,Dk,"z");},
};
/* ───────── 重機（作業車両のつづき） ───────── */
const MACH={
 dozer(g,x,K){const Y=K.col(0xE3A914),Dk=K.mat(C.dk),Gl=K.mat(C.gl),St=K.mat(0x9AA3AE),w=x.w;const t=new THREE.Group();t.position.z=.45;g.add(t);tracks(t,K,1.65,.5,2.9,.42,Y);K.ext(g,[[-1.3,.6],[-1.3,1.45],[.1,1.6],[.1,1.15],[1.6,1.15],[1.6,.6]],1.05,0,0,0,Y,.05);for(let i=0;i<5;i++)K.box(g,.8,.05,.02,0,.8+i*.13,-1.31,Dk);K.cyl(g,.06,.06,.7,12,.25,1.9,-.6,Dk);
  K.ext(g,[[.15,0],[.3,1.35],[1.3,1.35],[1.45,0]],1.25,0,1.15,0,Gl,.03);K.rbox(g,1.4,.1,1.35,0,2.56,.8,Y,.04);S2.forEach(s=>{[.18,.85,1.42].forEach((z,i)=>K.rod(g,V(s*.64,1.15,z),V(s*.64,2.5,[.32,.85,1.3][i]),.07,Y));K.rod(g,V(s*1.02,.5,.3),V(s*1.0,.45,-1.75),.14,Y,false,.2);K.rod(g,V(s*.45,1.2,-1.2),V(s*.5,.75,-1.75),.09,St,true);});
  K.ext(g,[[-2.28,.05],[-2.0,.12],[-1.86,.5],[-1.95,1.0],[-2.1,1.08],[-2.05,1.08],[-1.78,1.0],[-1.72,.5],[-1.85,.05]],w,0,0,0,Y,0);K.box(g,w,.1,.06,0,.07,-2.27,St);},
 carrier(g,x,K){const Y=K.col(0xE3A914),Dk=K.mat(C.dk),So=K.mat(0x7A6247);tracks(g,K,1.6,.5,3.6,.38,Y);K.rbox(g,1.2,.35,3.6,0,.95,0,Dk,.03);const a=-.75,b=2.1;K.ext(g,[[a,1.15],[b-.35,1.15],[b,1.75],[a,1.85]],.07,1.0,0,0,Y,0);K.ext(g,[[a,1.15],[b-.35,1.15],[b,1.75],[a,1.85]],.07,-1.0,0,0,Y,0);K.box(g,2.0,.08,b-a-.35,0,1.18,(a+b-.35)/2,Y);K.rod(g,V(0,1.18,b-.35),V(0,1.75,b),2.0,Y,false,.06);K.box(g,2.05,.85,.07,0,1.55,a,Y);const s=K.ball(g,1,0,1.5,.55,So,1);s.scale.set(.9,.45,1.15);
  K.rbox(g,.95,.6,1.1,.5,1.35,-1.45,Y,.05);const q=new THREE.Group();q.position.set(-.5,0,-1.35);g.add(q);seat(q,K,1.3,0);rops(g,K,1.9,-2.0,-.85,1.1,2.33,Dk);[.5,.62,.74].forEach(y=>K.box(g,.7,.03,.02,.5,y+.7,-2.01,Dk));},
 finisher(g,x,K){const O=K.col(0xE8751A),Dk=K.mat(C.dk),St=K.mat(0x9AA3AE),Bk=K.mat(0x1E2024),w=x.w;tracks(g,K,1.75,.34,2.9,.36,Dk);K.rbox(g,1.9,1.0,2.6,0,1.15,.1,O,.06);S2.forEach(s=>{K.ext(g,[[-2.85,.4],[-1.2,.4],[-1.2,1.1],[-2.85,.95]],.07,s*w*.49,0,0,O,0);K.rod(g,V(s*w*.49,.55,-2.0),V(s*.55,.45,-2.0),1.55,O,false,.05);K.rod(g,V(s*1.1,.75,-.7),V(s*1.1,.45,2.1),.12,Dk,false,.18);K.rod(g,V(s*.9,1.6,-.6),V(s*.9,2.7,-.6),.06,Dk);K.rod(g,V(s*.9,1.6,1.3),V(s*.9,2.7,1.3),.06,Dk);K.rbox(g,.06,.7,.8,s*w*.5,.4,2.3,O,.01);});K.box(g,1.3,.06,1.6,0,.45,-2.05,Bk);const m=K.ball(g,1,0,.62,-2.05,Bk,1);m.scale.set(.95,.35,.7);
  K.rbox(g,2.2,.1,2.3,0,2.75,.35,O,.04);const q=new THREE.Group();q.position.set(.5,.55,.2);g.add(q);seat(q,K,1.3,.3);K.rbox(g,.5,.4,.25,.5,1.95,-.45,Dk,.04);K.rbox(g,w*.99,.42,.75,0,.32,2.35,St,.03);K.box(g,w*.99,.05,.45,0,.5,2.72,Dk);[1,1.2,1.4].forEach(y=>K.box(g,1.3,.03,.02,0,y,-1.22,Dk));K.box(g,w*.96,.02,1.0,0,.03,2.2,Bk);},
 breaker(g,x,K){const Or=K.col(0xD9641E),Dk=K.mat(C.dk),Gl=K.mat(C.gl),St=K.mat(0xA9B1BB),z0=1.9;const t=new THREE.Group();t.position.z=z0;g.add(t);tracks(t,K,2.2,.6,4.2,.45,Dk);K.cyl(t,.75,.8,.25,26,0,1.0,0,Dk);K.rbox(t,2.6,.35,3.6,0,1.28,.55,Dk,.04);K.rbox(t,1.5,1.0,2.0,.5,1.95,.9,Or,.07);K.rbox(t,2.6,1.05,.75,0,1.9,2.15,Or,.14);K.ext(t,[[-1.25,0],[-1.15,1.7],[.35,1.7],[.45,0]],.95,-.8,1.42,0,Or,.05);K.box(t,.8,1.0,.03,-.8,2.5,-1.2,Gl);S2.forEach(s=>K.ext(t,[[-.98,.7],[-.95,1.5],[.2,1.5],[.25,.7]],.03,-.8+s*.49,1.42,0,Gl));
  for(let i=0;i<7;i++)K.rod(t,V(-1.2+i*.13,2.0,-1.26),V(-1.2+i*.13,3.1,-1.22),.025,Dk);
  const A=V(.35,1.7,z0-.9),B=V(.35,4.9,z0-2.9),D=V(.35,3.7,z0-5.3),E=V(.35,2.6,z0-5.5);K.rod(g,A,B,.34,Or,false,.5);K.rod(g,B,D,.28,Or,false,.4);[A,B,D].forEach(p=>K.cyl(g,.18,.18,.46,16,p.x,p.y,p.z,Dk,"x"));S2.forEach(s=>K.rod(g,V(.35+s*.26,1.7,z0-1.4),V(.35+s*.26,3.4,z0-2.1),.13,St,true));K.rod(g,V(.35,5.15,z0-2.5),V(.35,4.6,z0-4.3),.13,St,true);
  K.cyl(g,.26,.26,.3,18,.35,3.45,D.z-.03,Dk);K.rbox(g,.5,.8,.6,.35,3.0,D.z-.05,Or,.05);[[-1,.62],[1,.5]].forEach(([s,q])=>K.ext(g,[[s*.08,0],[s*q,-.35],[s*q*.95,-.95],[s*.18,-1.35],[s*.3,-.8],[s*.02,-.45]].map(p=>[p[0]+D.z-.05,p[1]+2.75]),.38,.35,0,0,Dk,.02));},
};
/* ───────── 街の車・人 ───────── */
function scaled(f,W,D,H){return (g,c,sz,x,K)=>{const t=new THREE.Group();t.scale.set(x.w/W,nv(sz.h,H)/H,x.d/D);g.add(t);f(t,c,{h:H},Object.assign({},x,{w:W,d:D,h:H}),K);return t;};}
const tint=(K,col,f)=>{const o=K.col;K.col=()=>o(col);try{return f();}finally{K.col=o;}};
const CITY={
 taxi(g,c,sz,x,K){tint(K,0x1F2E4A,()=>scaled(van,1.7,4.7,2.0)(g,c,sz,x,K));K.rbox(g,.5,.16,.2,0,nv(sz.h,1.75)+.07,-.25,K.mat(0xFFE9A8),.03);S2.forEach(s=>K.box(g,.02,.1,x.d*.7,s*(x.w/2+.012),.82,.1,K.mat(0xE3A914)));},
 keicar(g,c,sz,x,K){tint(K,0xC9B8A0,()=>scaled(van,1.7,4.7,2.0)(g,c,sz,x,K));},
 ambul(g,c,sz,x,K){scaled(van,1.7,4.7,2.0)(g,c,sz,x,K);const h=nv(sz.h,2.5),R=K.mat(C.red),B=K.mat(0xFF3B30);S2.forEach(s=>K.box(g,.02,.16,x.d*.9,s*(x.w/2+.014),1.15,.1,R));K.rbox(g,1.5,.2,.32,0,h+.07,-x.d/2+1.5,B,.05);K.rbox(g,1.2,.18,.22,0,h+.06,x.d/2-.3,B,.05);},
 patrol(g,c,sz,x,K){tint(K,0xF1F3F5,()=>scaled(car,1.75,4.4,1.5)(g,c,Object.assign({},sz,{h:1.5}),x,K));const Bk=K.mat(0x17191D);S2.forEach(s=>K.box(g,.02,.34,x.d*.84,s*(x.w/2+.006),.5,0,Bk));K.rbox(g,1.15,.12,.28,0,1.56,.15,K.mat(0xE0261C),.04);},
 bike(g,c,sz,x,K){const Bl=K.mat(0x2E6FB0),Dk=K.mat(C.dk),St=K.mat(C.st);[-.55,.55].forEach(z=>{const o=new THREE.Mesh(new THREE.TorusGeometry(.32,.02,8,28),Dk);o.rotation.y=Math.PI/2;o.position.set(0,.34,z);g.add(o);for(let i=0;i<6;i++){const a=i*Math.PI/6;K.rod(g,V(0,.34+Math.sin(a)*.31,z+Math.cos(a)*.31),V(0,.34-Math.sin(a)*.31,z-Math.cos(a)*.31),.006,St);}});
  [[0,.34,.55,0,.36,.08],[0,.36,.08,0,.82,.22],[0,.34,.55,0,.72,.2],[0,.36,.08,0,.78,-.36],[0,.74,.2,0,.8,-.36],[0,.34,-.55,0,.98,-.34]].forEach(p=>K.rod(g,V(p[0],p[1],p[2]),V(p[3],p[4],p[5]),.035,Bl,true));K.rbox(g,.16,.06,.26,0,.86,.25,Dk,.02);K.rod(g,V(-.27,1.0,-.28),V(.27,1.0,-.28),.03,Dk,true);K.rbox(g,.32,.22,.26,0,.82,-.62,St,.02);K.cyl(g,.09,.09,.02,18,.05,.36,.08,Dk,"x");},
};
function person(g,c,sz,x,K){ // 作業員・歩行者
 const wk=c.size==="worker",Top=K.mat(wk?0x5B7FA6:0xB9784E),Leg=K.mat(wk?0x4A5E78:0x3A4250),Sk=K.mat(0xE6BE9C),Hr=K.mat(0x2A2420),Dk=K.mat(C.dk);S2.forEach(s=>{K.rod(g,V(s*.09,.82,0),V(s*.1,.06,s*.14),.15,Leg,true);K.rbox(g,.11,.08,.26,s*.1,.04,s*.14-.04,Dk,.02);K.rod(g,V(s*.22,1.34,0),V(s*.27,1.05,-s*.1),.1,Top,true);K.rod(g,V(s*.27,1.05,-s*.1),V(s*.25,.82,-s*.2),.08,wk?Top:Sk,true);});K.rbox(g,.4,.58,.23,0,1.12,0,Top,.07);K.cyl(g,.055,.06,.1,12,0,1.43,0,Sk);K.ball(g,.115,0,1.56,0,Sk,1.15);
 if(wk){const Y=K.mat(0xF2C21A),W=K.mat(C.wh);const h=new THREE.Mesh(new THREE.SphereGeometry(.15,18,9,0,Math.PI*2,0,Math.PI/2),W);h.position.set(0,1.59,0);g.add(h);K.cyl(g,.18,.18,.02,20,0,1.6,-.02,W);S2.forEach(s=>K.rod(g,V(s*.12,.85,-.12),V(s*.15,1.4,-.1),.045,Y,false,.02));K.rbox(g,.43,.07,.26,0,.88,0,Dk,.02);}else{const h=new THREE.Mesh(new THREE.SphereGeometry(.13,18,10,0,Math.PI*2,0,Math.PI*.55),Hr);h.position.set(0,1.6,.015);g.add(h);K.rbox(g,.12,.3,.28,.3,.78,-.2,K.mat(0x7A4B2E),.03);}
}
const BUILD={mixer,guard:(g,c,sz,x,K)=>c.size==="worker"||c.size==="ped"?person(g,c,sz,x,K):false,truck:(g,c,sz,x,K)=>(c.size==="semi"?semi:dump)(g,c,sz,x,K),komalift:koma,
 mcrane:(g,c,sz,x,K)=>({at100:at,unic4:unic,kani3:kani,crawler55:crawler})[sz.key](g,c,sz,x,K),aerial:(g,c,sz,x,K)=>(sz.key==="scissor8"?scissor:aerialTruck)(g,c,sz,x,K),
 works:(g,c,sz,x,K)=>{const k=sz.key,y=Object.assign({},x,{h:sz.h});return TRK[k]?TRK[k](g,y,K):MACH[k]?MACH[k](g,y,K):({flat,fork,loader,roller})[k](g,c,sz,x,K);},general:(g,c,sz,x,K)=>{const k=sz.key;if(TRK[k])return TRK[k](g,Object.assign({},x,{h:sz.h}),K);CITY[k]?CITY[k](g,c,sz,x,K):({car,van,ladder,bus})[k](g,c,sz,x,K);},gear:(g,c,sz,x,K)=>GEAR[sz.key](g,x,K),
 obstacle:(g,c,sz,x,K)=>{const f={tree,signal,padmount}[c.size];if(!f)return false;f(g,c,sz,x,K);}};

/* 同じ色の部品を1つにまとめる（描画を軽くする） */
function bake(g){
 g.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),by=new Map(),rm=[];
 g.traverse(o=>{if(!o.isMesh||o.material.map||/Ring|Plane/.test(o.geometry.type))return;const k=o.material.uuid;if(!by.has(k))by.set(k,{m:o.material,s:false,l:[]});const e=by.get(k);e.s=e.s||o.castShadow;e.l.push(o);rm.push(o);});
 const M=new THREE.Matrix4(),N=new THREE.Matrix3(),v=new THREE.Vector3();
 by.forEach(e=>{let n=0;const G=e.l.map(o=>{const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry;n+=q.attributes.position.count;return q;}),P=new Float32Array(n*3),Q=new Float32Array(n*3);let i=0;
  e.l.forEach((o,j)=>{M.multiplyMatrices(inv,o.matrixWorld);N.getNormalMatrix(M);const p=G[j].attributes.position,q=G[j].attributes.normal;for(let k=0;k<p.count;k++,i+=3){v.fromBufferAttribute(p,k).applyMatrix4(M);P[i]=v.x;P[i+1]=v.y;P[i+2]=v.z;v.fromBufferAttribute(q,k).applyMatrix3(N).normalize();Q[i]=v.x;Q[i+1]=v.y;Q[i+2]=v.z;}if(G[j]!==o.geometry)G[j].dispose();o.geometry.dispose();});
  const b=new THREE.BufferGeometry();b.setAttribute("position",new THREE.BufferAttribute(P,3));b.setAttribute("normal",new THREE.BufferAttribute(Q,3));const r=new THREE.Mesh(b,e.m);r.castShadow=e.s;g.add(r);});
 rm.forEach(o=>o.parent.remove(o));
}
const prev=window.cobjModel;
window.cobjModel=(cg,c,sz,ctx)=>{
 const f=c&&BUILD[c.type];
 if(f&&sz){const t=new THREE.Group();try{if(f(t,c,sz,ctx,parts(ctx))!==false){bake(t);cg.add(t);return "own";}}catch(e){console.warn("[fleet] fallback",c.type,c.size,e);}}
 const t=new THREE.Group(),r=prev(t,c,sz,ctx);if(r!=="own")return prev(cg,c,sz,ctx);
 if(c.type!=="asagao")bake(t);cg.add(t);return r;
};
const prevR=window.cobjReach;
window.cobjReach=c=>{
 if(c&&(c.type==="mcrane"||c.type==="aerial")){const sz=cobjSize(c.type,c.size);if(!sz||!sz.boomMin)return null;const G=geo(c,sz,nv(c.d,sz.d)),o=c.type==="aerial"?.55:0;return {reach:Math.max(0,-G.tz+o),height:G.ty,len:G.bl,max:sz.work};}
 return prevR(c);
};
})();
