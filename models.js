/* BimGen v69 models.js — 重機・仮設のカタログ寸法ベース詳細モデル
 * app.js の rebuild から window.cobjModel(cg,c,sz,ctx) として呼ばれる。
 *  戻り値: false … 従来モデルで描く / "own" … 描画済み（干渉ガイドも自前で描画）
 * 寸法の出典は COBJ_TYPES / CRANE_SPECS の src に記載。出典のない寸法（マスト径・キャブ形状など）は見た目用の目安。
 * 座標: 車両前方 = -z、幅 = x、上 = y（m）。旋回・伸縮・起伏は c のパラメータで動く：
 *   rough  : boomRy 旋回 / boomPct 伸縮 / boomAngle 起伏 / outPct アウトリガー
 *   pump   : boomRy 旋回 / boomPct 展開 / boomAngle 1段目起伏 / outPct アウトリガー
 *   towercrane : jibRy 旋回 / jibAng ジブ起伏 / h 設置高さ
 *   backhoe: boomRy 旋回 / boomAngle ブーム上げ / armPct アームを伸ばす
 */
(function(){
"use strict";
const D2R=Math.PI/180;
const nv=(v,d)=>{v=parseFloat(v);return isFinite(v)?v:d;};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const ZAX=new THREE.Vector3(0,0,1);

function kit(ctx){
 const L=!!ctx.L, cache={};
 const mat=(col,o)=>{if(L)return ctx.baseMat;const k=col+"|"+(o?JSON.stringify(o):"");return cache[k]||(cache[k]=new THREE.MeshLambertMaterial(Object.assign({color:col},o||{})));};
 const fin=o=>{o.castShadow=!L;return o;};
 const box=(p,w,h,d,x,y,z,m)=>{const o=fin(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m));o.position.set(x,y,z);p.add(o);return o;};
 const cyl=(p,r1,r2,h,seg,x,y,z,m,axis)=>{const o=fin(new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg||12),m));if(axis==="x")o.rotation.z=Math.PI/2;else if(axis==="z")o.rotation.x=Math.PI/2;o.position.set(x,y,z);p.add(o);return o;};
 // a→b を結ぶ角材（round=true で丸棒）
 const rod=(p,a,b,t,m,round,t2)=>{const dir=V(b.x-a.x,b.y-a.y,b.z-a.z),len=dir.length();if(len<1e-4)return null;
  const g=round?new THREE.CylinderGeometry(t/2,t/2,len,8).rotateX(Math.PI/2):new THREE.BoxGeometry(t,t2||t,len);
  const o=fin(new THREE.Mesh(g,m));o.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);o.quaternion.setFromUnitVectors(ZAX,dir.normalize());p.add(o);return o;};
 // +z 方向へ長さ len のラチス（四角断面、先端 taper 倍に細る）
 const lattice=(p,len,bw,bh,mc,md,step,taper)=>{const g=new THREE.Group();p.add(g);const tp=taper==null?1:taper;
  const sw=z=>bw*(1-(1-tp)*z/len)/2, sh=z=>bh*(1-(1-tp)*z/len)/2;
  const cr=Math.max(.045,bw*.09),dr=Math.max(.025,bw*.045);
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([sx,sy])=>rod(g,V(sx*sw(0),sy*sh(0),0),V(sx*sw(len),sy*sh(len),len),cr,mc));
  const n=Math.max(2,Math.round(len/(step||1.2)));
  for(let i=0;i<n;i++){const z0=len*i/n,z1=len*(i+1)/n,f=i%2?1:-1;
   rod(g,V(f*sw(z0),sh(z0),z0),V(-f*sw(z1),sh(z1),z1),dr,md);   // 上面
   rod(g,V(f*sw(z0),-sh(z0),z0),V(-f*sw(z1),-sh(z1),z1),dr,md); // 下面
   rod(g,V(sw(z0),f*sh(z0),z0),V(sw(z1),-f*sh(z1),z1),dr,md);   // 側面
   rod(g,V(-sw(z0),f*sh(z0),z0),V(-sw(z1),-f*sh(z1),z1),dr,md);
  }
  return g;};
 const ring=(p,r,col,op,x,z,wd)=>{if(r<=.05)return null;const o=new THREE.Mesh(new THREE.RingGeometry(Math.max(.02,r-(wd||.3)),r,72),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,side:THREE.DoubleSide,depthWrite:false}));o.rotation.x=-Math.PI/2;o.position.set(x||0,.06,z||0);o.renderOrder=5;p.add(o);return o;};
 const rect=(p,w,d,x,z,col)=>{const pl=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.10,side:THREE.DoubleSide,depthWrite:false}));pl.rotation.x=-Math.PI/2;pl.position.set(x,.05,z);p.add(pl);
  const e=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w,d)),new THREE.LineBasicMaterial({color:col}));e.rotation.x=-Math.PI/2;e.position.set(x,.055,z);p.add(e);};
 const hook=(p,x,topY,botY,z,mR,mD)=>{const drop=Math.max(.3,topY-botY);
  [-.06,.06].forEach(dx=>rod(p,V(x+dx,topY,z),V(x+dx,botY+.35,z),.022,mD,true));
  box(p,.42,.5,.26,x,botY+.12,z,mR);
  const hk=fin(new THREE.Mesh(new THREE.TorusGeometry(.12,.035,6,12,Math.PI*1.4),mD));hk.position.set(x,botY-.22,z);hk.rotation.z=Math.PI*.8;p.add(hk);return drop;};
 return {L,mat,box,cyl,rod,lattice,ring,rect,hook};
}

window.modelKit=kit;
/* ───────── 寸法計算（モデルとパネル表示で共用） ───────── */
function roughGeo(c,sz,w,d,h){
 const tyR=nv(sz.tyreR,clamp(h*.19,.5,.75)), deckTop=tyR*2+.12;
 const bmin=nv(sz.boomMin,8), bmax=Math.max(bmin,nv(sz.boomMax,bmin*3));
 const pct=clamp(nv(c.boomPct,55),0,100)/100, boomL=bmin+(bmax-bmin)*pct;
 const ang=clamp(nv(c.boomAngle,42),nv(sz.angMin,0),nv(sz.angMax,80))*D2R;
 const upL=Math.min(4.2,d*.36), footZ=upL*.48, footY=Math.max(1.0,h-deckTop-.55), zc=d*.05;
 const tipZ=footZ-boomL*Math.cos(ang), tipY=footY+boomL*Math.sin(ang);
 return {tyR,deckTop,boomL,ang,upL,footZ,footY,zc,tipZ,tipY,reach:Math.max(0,-tipZ),height:deckTop+tipY};
}
function pumpGeo(c,sz,w,d,h){
 const n=nv(sz.segs,4), total=nv(sz.boomMax,nv(sz.work,20));
 const ratios=n===5?[.24,.21,.20,.18,.17]:[.29,.26,.24,.21];
 const p=clamp(nv(c.boomPct,62),0,100)/100;
 const fold=[176,-175,174,-173], open=[-6,-8,-12,-28];
 const zT=-d/2+2.55, pivY=Math.max(2.6,h-.45);
 let phi=clamp(nv(c.boomAngle,48),0,90), y=pivY, z=0; const pts=[[z,y]], angs=[];
 ratios.forEach((r,i)=>{if(i>0)phi+=lerp(fold[(i-1)%4],open[(i-1)%4],p);angs.push(phi);const len=total*r;z+=Math.cos(phi*D2R)*len;y+=Math.sin(phi*D2R)*len;pts.push([z,y]);});
 return {zT,pivY,pts,angs,ratios,total,reach:Math.abs(z),height:y};
}
function tcGeo(c,spec,hgt){
 const mastH=Math.max(spec.minH||spec.selfH||8,Math.min(spec.maxInstallH||63,hgt)), k=spec.k||1;   // k=小型機の機械部分の縮尺
 const a=clamp(nv(c.jibAng,30),15,80)*D2R, footX=.75*k, footY=.75*k;
 const tipX=footX+spec.jib*Math.cos(a), tipY=footY+spec.jib*Math.sin(a);
 return {mastH,a,footX,footY,tipX,tipY,reach:tipX,height:mastH+.35+tipY};
}
function bhDims(sz,w,d,h){
 const crawlerL=nv(sz.crawlerL,d*.5), tumbler=nv(sz.tumbler,crawlerL*.79), gauge=nv(sz.gauge,w*.8), shoe=nv(sz.shoe,clamp(w*.19,.25,.6));
 const boomL=nv(sz.boomL,d*.62), armL=nv(sz.armL,boomL*.5);
 return {crawlerL,tumbler,gauge,shoe,boomL,armL,r:clamp((crawlerL-tumbler)/2,.22,.45)};
}
function bhGeo(c,sz,w,d,h){
 const k=bhDims(sz,w,d,h), up=k.r*2+.05;
 const beta=clamp(nv(c.boomAngle,25),-20,60), p=clamp(nv(c.armPct,55),0,100)/100;
 const a1=beta+28, a2=beta-14, a3=a2-lerp(150,38,p), a4=a3-72;
 const foot=[-.72,1.0]; // [z,y] 上部旋回体ローカル
 const P=(o,a,l)=>[o[0]-Math.cos(a*D2R)*l,o[1]+Math.sin(a*D2R)*l];
 const b1=P(foot,a1,k.boomL*.55), b2=P(b1,a2,k.boomL*.45), b3=P(b2,a3,k.armL), bl=clamp(k.boomL*.21,.55,1.1), b4=P(b3,a4,bl);
 return Object.assign(k,{up,a1,a2,a3,a4,foot,b1,b2,b3,b4,bl,reach:Math.max(-b3[0],-b4[0]),depth:-(up+Math.min(b3[1],b4[1]))});
}

/* ───────── ラフテレーンクレーン ───────── */
function buildRough(cg,c,sz,ctx,K){
 const {w,d,warn}=ctx, h=nv(sz.h,ctx.hgt||3.4), G=roughGeo(c,sz,w,d,h);
 const Y=K.mat(warn?0xD64545:0xE8B820),Y2=K.mat(warn?0xB83A3A:0xD6A516),Y3=K.mat(warn?0xC24848:0xEBCB5A),Dk=K.mat(0x2A2F36),Gy=K.mat(0x5E6772),St=K.mat(0xD3D8DE),Gl=K.mat(0x2C4760,{transparent:true,opacity:.86}),Ty=K.mat(0x1A1D21),Rim=K.mat(0xAEB6C0),Rd=K.mat(0xC8372D),Wh=K.mat(0xF2F4F6);
 const tyR=G.tyR,tyW=tyR*.62,track=nv(sz.track,w*.83),deckTop=G.deckTop,frameY=tyR+.1;
 let axZ=sz.axleZ;if(!axZ){const n=d<12?2:d<14.5?3:4,span=d*.56;axZ=[];for(let i=0;i<n;i++)axZ.push(-span/2+span*i/(n-1));}
 // キャリア：フレーム・デッキ・タイヤ
 K.box(cg,w*.56,.55,d*.84,0,frameY+.12,0,Dk);
 K.box(cg,w*.98,.28,d*.90,0,deckTop-.14,0,Y);
 K.box(cg,w*.94,.5,1.0,0,frameY+.25,-d/2+.5,Y2);  // 前部
 K.box(cg,w*.94,.5,1.0,0,frameY+.25, d/2-.5,Y2);  // 後部
 K.box(cg,w*.8,.16,.12,0,frameY+.1,-d/2+.02,Dk); K.box(cg,w*.8,.16,.12,0,frameY+.1,d/2-.02,Dk);
 [-1,1].forEach(sx=>{K.box(cg,.12,.1,.18,sx*w*.36,frameY+.35,-d/2-.01,Wh);K.box(cg,.12,.1,.12,sx*w*.36,frameY+.35,d/2+.01,Rd);});
 axZ.forEach(z=>[-1,1].forEach(sx=>{const x=sx*track/2;
  K.cyl(cg,tyR,tyR,tyW,20,x,tyR,z,Ty,"x");K.cyl(cg,tyR*.58,tyR*.58,tyW+.02,14,x,tyR,z,Rim,"x");K.cyl(cg,tyR*.2,tyR*.2,tyW+.06,8,x,tyR,z,Dk,"x");
  K.box(cg,tyW+.12,.08,tyR*2.3,x,tyR*2+.04,z,Y2);}));
 // アウトリガー（H型：前後2か所、左右へ張出し＋ジャッキ）
 const outMax=Math.max(w,nv(sz.out,w)), op=clamp(nv(c.outPct,70),0,100)/100, span=w+(outMax-w)*op;
 const zO=[-(d/2-1.0),d/2-1.0];
 zO.forEach(z=>{K.box(cg,w*.96,.42,.5,0,frameY+.3,z,Y2);
  [-1,1].forEach(sx=>{const xe=sx*span/2,xi=sx*(w/2-.55);
   K.box(cg,Math.abs(xe-xi)+.3,.3,.32,(xe+xi)/2,frameY+.3,z,Y);
   K.box(cg,.36,.36,.38,xe,frameY+.3,z,Y2);
   K.cyl(cg,.11,.11,frameY+.15,10,xe,(frameY+.15)/2+.06,z,St);
   K.cyl(cg,.3,.32,.08,16,xe,.04,z,Dk);});});
 // 乗降ステップ・手すり
 [-1,1].forEach(sx=>{for(let i=0;i<2;i++)K.box(cg,.12,.04,.45,sx*(w/2-.02),.55+i*.38,-d*.22,Dk);
  K.rod(cg,V(sx*w*.47,deckTop+.5,-d*.42),V(sx*w*.47,deckTop+.5,d*.42),.035,Wh,true);});
 // 上部旋回体
 const up=new THREE.Group();up.position.set(0,deckTop,G.zc);up.rotation.y=nv(c.boomRy,0)*D2R;cg.add(up);
 K.cyl(up,w*.31,w*.31,.22,24,0,.11,0,Dk);
 const upL=G.upL;K.box(up,w*.66,.34,upL,0,.38,upL*.12,Y);
 const bw=clamp(w*.27,.45,.82),bh=bw*1.18;
 const cwH=Math.max(.5,G.footY-bh*.5-.6),cwZ=G.footZ+.8;K.box(up,w*.9,cwH,1.0,0,.55+cwH/2,cwZ,Dk);
 K.box(up,w*.9,.08,1.01,0,.55+cwH+.04,cwZ,Y);
 // キャブ（ラフターは上部に1つの運転室）
 const cabH=clamp(h-deckTop-.5,1.0,1.5),cabW=clamp(w*.33,.7,.92),cabX=bw/2+cabW/2+.08,cabL=Math.min(2.1,upL*.55),cabZ=-upL*.18;
 K.box(up,cabW,cabH,cabL,cabX,.4+cabH/2,cabZ,Y);
 K.box(up,cabW*.86,cabH*.55,.04,cabX,.4+cabH*.62,cabZ-cabL/2-.01,Gl);
 K.box(up,.04,cabH*.5,cabL*.7,cabX+cabW/2+.01,.4+cabH*.62,cabZ,Gl);
 K.box(up,cabW+.04,.06,cabL+.04,cabX,.4+cabH+.03,cabZ,Wh);
 K.box(up,.05,.22,.14,cabX+cabW/2+.12,.4+cabH*.7,cabZ-cabL/2+.1,Dk); // ミラー
 // ブーム（多段伸縮）
 const bp=new THREE.Group();bp.position.set(0,G.footY,G.footZ);bp.rotation.x=G.ang;up.add(bp);
 const n=Math.max(3,nv(sz.secs,5)),bmin=nv(sz.boomMin,8),e=G.boomL-bmin;
 K.box(bp,bw,bh,bmin+.4,0,0,-(bmin/2)+.2,Y);
 K.box(bp,bw*.4,bh*.08,bmin*.8,0,-bh/2-.01,-bmin*.5,Dk);
 const secCol=[Y3,Y2];
 for(let k=1;k<n;k++){const f=1-.09*k,len=bmin-.25*k,s=k*e/(n-1)+.25*k;K.box(bp,bw*f,bh*f,len,0,-bh*(1-f)*.3,-(s+len/2),secCol[k%2]);}
 // ブームヘッド＋シーブ
 K.box(bp,bw*.62,bh*.7,.55,0,0,-G.boomL+.1,Y2);
 [-.12,.12].forEach(dx=>K.cyl(bp,.24,.24,.08,16,dx,bh*.2,-G.boomL-.05,Dk,"x"));
 // 起伏シリンダ（上部前方→ブーム中間）
 const s=bmin*.42,A=V(0,.5,-upL*.22),B=V(0,G.footY-bh/2*Math.cos(G.ang)+s*Math.sin(G.ang),G.footZ-bh/2*Math.sin(G.ang)-s*Math.cos(G.ang));
 const mid=V(lerp(A.x,B.x,.58),lerp(A.y,B.y,.58),lerp(A.z,B.z,.58));
 K.rod(up,A,mid,bw*.42,Y2,true);K.rod(up,mid,B,bw*.24,St,true);
 // フック
 const tipY=G.tipY+bh*.2,tipZ=G.tipZ-.05,hookY=Math.max(-deckTop+1.2,tipY-clamp((deckTop+tipY)*.45,1.2,10));
 K.hook(up,0,tipY-.2,hookY,tipZ,Rd,Dk);
 // ガイド
 if(ctx.seld&&!K.L&&!U._exporting){
  K.rect(cg,span+.6,(zO[1]-zO[0])+.7,0,0,0xE8731A);
  K.ring(cg,nv(sz.tail,3),0xD64545,.5,0,G.zc,.22);
  K.ring(cg,nv(sz.work,20),0x3B82C4,.18,0,G.zc,.2);
  K.ring(cg,G.reach,0x2F6FE0,.55,0,G.zc,.35);
 }
 return "own";
}

/* ───────── トラック共通（キャブ・シャーシ・タイヤ） ───────── */
// キャブ・シャーシ・タイヤは fleet.js の生コン車などと共通
function truckBase(cg,w,d,ctx,o){return window.fleetTruckBase(cg,w,d,ctx,o);}

/* ───────── コンクリートポンプ車（屈折ブーム） ───────── */
function buildPump(cg,c,sz,ctx,K){
 const {w,d,warn}=ctx,h=nv(sz.h,3.5),G=pumpGeo(c,sz,w,d,h);
 const B=K.mat(warn?0xD64545:0x4F7CC4),B2=K.mat(warn?0xB83A3A:0x3E68AC),Dk=K.mat(0x262B31),St=K.mat(0xD3D8DE),Gy=K.mat(0x7A8592),Wh=K.mat(0xF2F4F6);
 const T=truckBase(cg,w,d,ctx,{cab:0xF2F4F6,rearAxles:d>9.4?2:1,frontAxles:d>11?2:1,rearOH:1.6});
 // 架装：ボックス・水タンク・ホッパー
 K.box(cg,w*.92,1.0,d-T.cabL-3.0,0,T.deckY+.5,(-d/2+T.cabL+1.4+d/2-1.6)/2,B2);
 K.cyl(cg,.42,.42,w*.85,14,0,T.deckY+1.25,d*.05,St,"x");
 K.box(cg,w*.7,.75,.9,0,T.deckY+.35,d/2-.55,Gy);
 K.box(cg,w*.8,.12,1.0,0,T.deckY+.78,d/2-.55,Dk);
 // 旋回台（キャブ直後）
 const tg=new THREE.Group();tg.position.set(0,0,G.zT);cg.add(tg);
 K.box(cg,w*.8,1.0,1.3,0,T.deckY+.5,G.zT,B2);
 const rot=new THREE.Group();rot.rotation.y=nv(c.boomRy,0)*D2R;tg.add(rot);
 K.cyl(rot,.62,.62,.3,20,0,T.deckY+1.15,0,Dk);
 K.box(rot,.9,G.pivY-T.deckY-1.2,.9,0,(G.pivY+T.deckY+1.2)/2,0,B);
 // アウトリガー：前X型（張出し可変）・後
 const outF=Math.max(w,nv(sz.out,w)),outR=Math.max(w*.9,nv(sz.outRear,w)),p=clamp(nv(c.outPct,85),0,100)/100;
 const fy=T.tyR+.35;
 [-1,1].forEach(sx=>{
  const fx=sx*(w/2+(outF-w)/2*p),fz=G.zT-.3-1.4*p;
  K.rod(cg,V(sx*w*.3,fy,G.zT),V(fx,fy,fz),.28,B,false,.24);
  K.cyl(cg,.1,.1,fy,10,fx,fy/2,fz,St);K.cyl(cg,.28,.3,.08,14,fx,.04,fz,Dk);
  const rx=sx*(outR>w*1.2?(w/2+(outR-w)/2*p):outR/2),rz=d/2-1.3;
  K.rod(cg,V(sx*w*.3,fy,rz),V(rx,fy,rz),.26,B,false,.22);
  K.cyl(cg,.1,.1,fy,10,rx,fy/2,rz,St);K.cyl(cg,.28,.3,.08,14,rx,.04,rz,Dk);});
 // 屈折ブーム（rot 内、ブーム方向 = +z）
 const th=[.42,.36,.31,.27,.24];
 G.pts.forEach((pt,i)=>{if(i===G.pts.length-1)return;const a=V(0,pt[1],pt[0]),b=V(0,G.pts[i+1][1],G.pts[i+1][0]);const t=th[i]||.24;
  K.rod(rot,a,b,t,i%2?B2:B,false,t*1.15);
  K.cyl(rot,t*.55,t*.55,t+.08,12,0,a.y,a.z,Dk,"x");
  // 配管
  const off=V(t*.62,0,0);K.rod(rot,a.clone().add(off),b.clone().add(off),.1,St,true);});
 const tip=G.pts[G.pts.length-1];
 K.rod(rot,V(.0,tip[1],tip[0]),V(0,Math.max(.4-T.deckY,tip[1]-3.0),tip[0]),.13,Dk,true);
 if(ctx.seld&&!K.L&&!U._exporting){
  K.rect(cg,outF+.6,(d/2-1.3)-(G.zT-1.7)+.6,0,((d/2-1.3)+(G.zT-1.7))/2,0xE8731A);
  K.ring(cg,nv(sz.work,20),0x3B82C4,.18,0,G.zT,.2);
  K.ring(cg,G.reach,0x2F6FE0,.55,0,G.zT,.35);
 }
 return "own";
}

/* ───────── タワークレーン（自立ポール型・起伏ジブ） ───────── */
function buildTower(cg,c,sz,ctx,K){
 const spec=(typeof craneSpec==="function")?craneSpec(c.size):null;
 if(!spec||(spec.mast==="mini"&&!spec.k))return false;
 const G=tcGeo(c,spec,ctx.hgt),warn=ctx.warn;
 const O=K.mat(warn?0xD64545:0xF2A33C),O2=K.mat(warn?0xB83A3A:0xD98A22),Dk=K.mat(0x2B3037),Gy=K.mat(0x8A939E),Cn=K.mat(0xB9B4AA),St=K.mat(0xD8DEE6),Gl=K.mat(0x2C4760,{transparent:true,opacity:.86}),Rd=K.mat(0xC8372D),Wh=K.mat(0xF2F4F6);
 const bw=clamp(nv(spec.base,nv(sz.w,2.4)),1.6,3.4),tube=spec.mast==="tube",col=spec.mast==="column",mini=spec.mast==="mini",k=spec.k||1,mr=mini?.11:nv(spec.dia,.6)/2,Zn=K.mat(0xC2CAD3);
 const mastTop=G.mastH;
 if(mini){ // 枠組足場の上に立つ小型機：足場の塔＋細いポール＋控え
  const st=Math.max(1.8,mastTop-3.2),n=Math.round(st/1.8),sh=st/n,q=bw/2-.05;
  [-q,q].forEach(x=>[-q,q].forEach(z=>{K.cyl(cg,.0215,.0215,st,8,x,st/2,z,Zn);K.box(cg,.15,.03,.15,x,.015,z,Dk);}));
  for(let i=0;i<n;i++){const y=i*sh;[-q,q].forEach(z=>{K.rod(cg,V(-q,y+sh*.96,z),V(q,y+sh*.96,z),.043,Zn,true);K.rod(cg,V(-q,y+sh*.5,z),V(q,y+sh*.5,z),.034,Zn,true);});[-q,q].forEach(x=>{K.rod(cg,V(x,y+.1,-q),V(x,y+sh*.9,q),.027,Zn,true);K.rod(cg,V(x,y+.1,q),V(x,y+sh*.9,-q),.027,Zn,true);});if(i===n-1||i%2)K.box(cg,bw-.1,.04,bw-.1,0,y+sh*.98,0,K.mat(0xA9B1BB));}
  K.cyl(cg,mr,mr,mastTop-st+1.6,18,0,st-1.6+(mastTop-st+1.6)/2,0,O);[st-1.5,st+.05].forEach(y=>{[0,Math.PI/2].forEach(r=>{const b=K.box(cg,bw*1.02,.1,.1,0,y,0,O2);b.rotation.y=r;});});
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([a,b])=>K.rod(cg,V(a*q,st,b*q),V(0,st+1.9,0),.05,Zn,true));
 }else{
  // 基礎・ベース
  K.box(cg,bw+.8,.3,bw+.8,0,.15,0,Cn);
  [0,Math.PI/2].forEach(r=>{const b=K.box(cg,bw*1.35,.32,.3,0,.46,0,O2);b.rotation.y=r+Math.PI/4;});
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([sx,sz2])=>K.box(cg,.42,.14,.42,sx*bw*.48,.37,sz2*bw*.48,Dk));
  if(tube||col){const r=mr,mc=col?Zn:O,jt=col?4.5:3;
   if(col){K.box(cg,r*2,mastTop-.6,r*2,0,.6+(mastTop-.6)/2,0,mc);K.box(cg,r*2+.3,.5,r*2+.3,0,.75,0,O2);}else{K.cyl(cg,r+.12,r+.2,.5,24,0,.75,0,O2);K.cyl(cg,r,r,mastTop-.6,28,0,.6+(mastTop-.6)/2,0,mc);}
   for(let y=.6+jt;y<mastTop-1;y+=jt){if(col)K.box(cg,r*2+.12,.1,r*2+.12,0,y,0,O2);else{K.cyl(cg,r+.06,r+.06,.09,28,0,y,0,O2);for(let i=0;i<8;i++){const a=i*Math.PI/4;K.box(cg,.05,.16,.05,Math.cos(a)*(r+.04),y,Math.sin(a)*(r+.04),Dk);}}} // 継手とボルト
   [-.2,.2].forEach(dx=>K.rod(cg,V(dx,.8,r+.2),V(dx,mastTop-1.2,r+.2),.035,Gy));
   for(let y=1;y<mastTop-1.3;y+=.4)K.rod(cg,V(-.2,y,r+.2),V(.2,y,r+.2),.022,Gy);
   for(let y=6;y<mastTop-2;y+=6){K.box(cg,1.1,.06,.8,0,y,r+.45,Gy);[-.53,.53].forEach(x=>{K.rod(cg,V(x,y,r+.83),V(x,y+1,r+.83),.03,Zn);K.rod(cg,V(x,y+1,r+.1),V(x,y+1,r+.83),.03,Zn);});K.rod(cg,V(-.53,y+1,r+.83),V(.53,y+1,r+.83),.03,Zn);}
  }else{const s=clamp(bw*.62,1.1,1.8);const lg=new THREE.Group();lg.position.y=.6;lg.rotation.x=-Math.PI/2;cg.add(lg);K.lattice(lg,mastTop-.6,s,s,O,O2,1.6,1);}
 }
 // 昇降装置（クライミングフレーム）
 if(!mini){const cf=tube||col?mr*2+.55:1.9,ch=3*Math.min(1,k+.1);K.box(cg,cf,.12,cf,0,mastTop-ch,0,O2);K.box(cg,cf,.12,cf,0,mastTop-.3,0,O2);K.box(cg,cf,.1,cf,0,mastTop-ch*.55,0,O2);
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([sx,sz2])=>K.rod(cg,V(sx*cf/2,mastTop-ch,sz2*cf/2),V(sx*cf/2,mastTop-.3,sz2*cf/2),.08,O2));K.rod(cg,V(cf/2-.1,mastTop-ch,-cf/2),V(cf/2-.1,mastTop-.4,-cf/2),.11,St,true);}
 // 旋回体
 const tr=mini?.2:Math.max(.62*k,mr+.14);K.cyl(cg,tr,tr,.3,24,0,mastTop+.15,0,Dk);
 const up=new THREE.Group();up.position.y=mastTop+.35;up.rotation.y=nv(c.jibRy,0)*D2R;cg.add(up);
 const mc=new THREE.Group();mc.scale.setScalar(k);up.add(mc);
 const tail=Math.max(1.6,nv(spec.tail,2.4)/k);
 K.box(mc,tail+1.3,.3,.18,-(tail+1.3)/2+.9,.18,.7,O);K.box(mc,tail+1.3,.3,.18,-(tail+1.3)/2+.9,.18,-.7,O);K.box(mc,tail+1.25,.06,1.5,-(tail+1.3)/2+.9,.34,0,K.mat(0x9BA4AF));
 K.box(mc,1.1,.3,1.1,-tail*.45,.5,0,O2);K.cyl(mc,.3,.3,.8,18,-tail*.45-.2,.92,0,Dk,"z");K.cyl(mc,.24,.24,.7,18,-tail*.45+.42,.86,0,Dk,"z");[-.44,.44].forEach(z=>K.cyl(mc,.37,.37,.05,20,-tail*.45-.2,.92,z,O2,"z"));K.box(mc,.5,.4,.35,-tail*.45-.2,.88,.68,Gy); // 巻上・起伏ウインチ
 for(let i=0;i<3;i++)K.box(mc,.3,1.0,1.3,-tail+.2+i*.34,.88,0,i%2?Gy:Dk); // カウンターウエイト
 for(let x=-tail+.1;x<.8;x+=.9)[-.76,.76].forEach(z=>K.rod(mc,V(x,.34,z),V(x,1.35,z),.035,Zn,true));[-.76,.76].forEach(z=>[.85,1.35].forEach(y=>K.rod(mc,V(-tail+.1,y,z),V(.5,y,z),.03,Zn,true))); // 手すり
 if(spec.jib>=25){K.box(mc,1.05,1.45,.95,.45,1.08,1.28,O);K.box(mc,.04,.7,.8,.98,1.25,1.28,Gl);K.box(mc,.9,.65,.04,.45,1.25,1.76,Gl);K.box(mc,1.09,.06,.99,.45,1.83,1.28,Wh);}
 else{K.box(mc,.55,.8,.3,-.2,.78,.56,Wh);K.box(mc,.4,.5,.02,-.2,.82,.72,Gy);} // 小型機は地上からの無線・押しボタン操作（運転室なし）→ 制御盤
 // Aフレーム
 const apex=V(-.35*k,3.0*k,0),L1=(x,y,z)=>V(x*k,y*k,z*k);
 [-.65,.65].forEach(zz=>{K.rod(up,L1(.35,.36,zz),V(apex.x,apex.y,zz*k*.25),.13*k,O2);K.rod(up,L1(-tail+.6,.36,zz),V(apex.x,apex.y,zz*k*.25),.11*k,O2);K.rod(up,L1(.1,1.3,zz*.9),L1(-tail*.55,1.3,zz*.9),.07*k,O2);});
 K.cyl(up,.2*k,.2*k,.5*k,14,apex.x,apex.y,0,Dk,"z");
 // 起伏ジブ（ラチス）：footから +x 方向、jibAngで起伏
 const jp=new THREE.Group();jp.position.set(G.footX,G.footY,0);jp.rotation.z=G.a;up.add(jp);
 const jl=new THREE.Group();jl.rotation.y=Math.PI/2;jp.add(jl);
 const js=mini?.24:clamp(spec.jib*.045,k<1?.4:.55,.95);K.lattice(jl,spec.jib,js,js,O,O2,mini?.5:1.25*Math.max(.7,k),.55);
 K.cyl(jp,.18*Math.sqrt(k),.18*Math.sqrt(k),.36*k,14,spec.jib,0,0,Dk,"z");
 // 起伏ロープ（Aフレーム頂部→ジブ先端）
 const tip=V(G.tipX,G.tipY,0);[-.08,.08].forEach(zz=>K.rod(up,V(apex.x,apex.y,zz),V(tip.x,tip.y,zz),.03,Dk,true));
 // フック
 const hookY=Math.max(-(mastTop+.35)+1.5,tip.y-clamp((mastTop+tip.y)*.32,2.5,16));
 K.hook(up,tip.x,tip.y-.2,hookY,0,Rd,Dk);
 if(ctx.seld&&!K.L&&!U._exporting){
  K.ring(cg,spec.work,0x3B82C4,.18,0,0,.25);
  K.ring(cg,G.reach,0x2F6FE0,.55,0,0,.35);
  K.ring(cg,tail*k,0xD64545,.5,0,0,.2);
 }
 return "own";
}

/* ───────── バックホウ ───────── */
function buildBackhoe(cg,c,sz,ctx,K){
 const {w,d,warn}=ctx,h=nv(sz.h,ctx.hgt||2.8),G=bhGeo(c,sz,w,d,h);
 const Or=K.mat(warn?0xD64545:0xE8B820),Or2=K.mat(warn?0xB83A3A:0xC99A12),Dk=K.mat(0x262A30),Tr=K.mat(0x1C1F23),St=K.mat(0xD3D8DE),Gl=K.mat(0x2C4760,{transparent:true,opacity:.86}),Gy=K.mat(0x59626D);
 // 下部走行体
 [-1,1].forEach(sx=>{const x=sx*G.gauge/2;
  K.box(cg,G.shoe,G.r*2,G.tumbler,x,G.r,0,Tr);
  K.cyl(cg,G.r,G.r,G.shoe,16,x,G.r,-G.tumbler/2,Tr,"x");K.cyl(cg,G.r,G.r,G.shoe,16,x,G.r,G.tumbler/2,Tr,"x");
  K.cyl(cg,G.r*.55,G.r*.55,G.shoe+.02,10,x,G.r,G.tumbler/2,Gy,"x");
  K.box(cg,G.shoe*.5,G.r*.9,G.tumbler*.9,x-sx*.01,G.r,0,Gy);});
 K.box(cg,Math.max(.4,G.gauge-G.shoe),.35,1.1,0,G.r+.05,0,Dk);
 // 排土板
 const bz=-(G.crawlerL/2+.28);K.box(cg,w*.97,.42,.1,0,.28,bz,Or);
 [-1,1].forEach(sx=>K.rod(cg,V(sx*w*.32,.3,bz+.05),V(sx*G.gauge*.3,G.r,-G.tumbler*.3),.12,Or2));
 // 上部旋回体
 const up=new THREE.Group();up.position.y=G.up;up.rotation.y=nv(c.boomRy,0)*D2R;cg.add(up);
 K.cyl(up,.62,.62,.14,20,0,.07,0,Dk);
 const tail=nv(sz.tail,w*.6),bodyW=Math.min(w*.98,tail*2);
 K.box(up,bodyW,.6,1.4,0,.45,-.35,Or);
 const cw=new THREE.Mesh(new THREE.CylinderGeometry(tail,tail,.85,28,1,false,-Math.PI/2,Math.PI),K.L?ctx.baseMat:Or2);cw.castShadow=!K.L;cw.scale.x=Math.min(1,bodyW/2/tail);cw.position.set(0,.58,.35);up.add(cw);
 K.box(up,bodyW*.44,.5,.9,bodyW*.24,.9,.1,Or);                         // エンジンフード（右）
 const cabTop=Math.max(1.6,h-G.up),cabH=cabTop-.7,cabX=-bodyW*.24;
 K.box(up,.95,cabH,1.45,cabX,.7+cabH/2,-.25,Or);
 K.box(up,.85,cabH*.62,.04,cabX,.7+cabH*.58,-.985,Gl);
 K.box(up,.04,cabH*.6,1.2,cabX-.49,.7+cabH*.6,-.25,Gl);
 K.box(up,.99,.06,1.49,cabX,.7+cabH+.03,-.25,Dk);
 // 作業機：ブーム（2折）・アーム・バケット
 const P=a=>V(.12,a[1],a[0]);
 const tB=clamp(G.boomL*.075,.22,.4),tA=tB*.8;
 K.rod(up,P(G.foot),P(G.b1),tB,Or,false,tB*1.25);K.rod(up,P(G.b1),P(G.b2),tB*.92,Or,false,tB*1.15);
 K.rod(up,P(G.b2),P(G.b3),tA,Or,false,tA*1.2);
 [G.foot,G.b1,G.b2,G.b3].forEach(p=>K.cyl(up,tB*.42,tB*.42,tB+.1,10,.12,p[1],p[0],Dk,"x"));
 // ブームシリンダ・アームシリンダ
 const bc0=V(.12,.55,-.95),bc1=V(.12,lerp(G.foot[1],G.b1[1],.62)-tB*.6,lerp(G.foot[0],G.b1[0],.62));
 const bcm=bc0.clone().lerp(bc1,.55);K.rod(up,bc0,bcm,.16,Or2,true);K.rod(up,bcm,bc1,.09,St,true);
 const ac0=V(.12,G.b1[1]+tB*.7,G.b1[0]),ac1=V(.12,G.b2[1]+(G.b2[1]-G.b3[1])*.18+tB*.4,G.b2[0]+(G.b2[0]-G.b3[0])*.18);
 const acm=ac0.clone().lerp(ac1,.55);K.rod(up,ac0,acm,.14,Or2,true);K.rod(up,acm,ac1,.08,St,true);
 // バケット
 const bwid=clamp(w*.3,.45,1.0),b3=P(G.b3),b4=P(G.b4);
 const pl1=K.rod(up,b3,b4,bwid*.5,Dk,false,.08);if(pl1)pl1.scale.x=2;
 const tipDir=V(0,b4.y-b3.y,b4.z-b3.z).normalize();
 const back=V(0,-tipDir.z,tipDir.y).multiplyScalar(G.bl*.55);
 const pl2=K.rod(up,b3,b3.clone().add(back),bwid*.5,Dk,false,.08);if(pl2)pl2.scale.x=2;
 for(let i=0;i<4;i++){const x=.12-bwid/2+bwid*(i+.5)/4;K.rod(up,V(x,b4.y,b4.z),V(x,b4.y+tipDir.y*.16,b4.z+tipDir.z*.16),.06,St);}
 if(ctx.seld&&!K.L&&!U._exporting){
  K.ring(cg,tail,0xD64545,.5,0,0,.2);
  K.ring(cg,nv(sz.work,6),0x3B82C4,.18,0,0,.2);
  K.ring(cg,G.reach,0x2F6FE0,.55,0,0,.3);
 }
 return "own";
}

/* ───────── 朝顔（防護棚）：外壁の面に沿って、設置高さ elev・出幅 d・角度 ang ───────── */
function buildAsagao(cg,c,sz,ctx,K){
 const L=Math.max(1,nv(c.w,nv(sz.w,12))),P=Math.max(.5,nv(c.d,nv(sz.d,2))),ang=clamp(nv(c.ang,20),0,60)*D2R,y=Math.max(.3,nv(c.elev,5));
 const warn=ctx.warn||P<2-1e-6||ang<20*D2R-1e-6;
 const Pl=K.mat(warn?0xD98A86:0xA9B2BC),Br=K.mat(0x4E5966),Ed=K.mat(warn?0xD64545:0xE8B820),Sc=K.mat(0x7A8592,{transparent:true,opacity:.35});
 const rise=P*Math.tan(ang),slope=P/Math.cos(ang);
 // 棚板（外へ向かって上がる）
 const pl=K.box(cg,L,.05,slope,0,y+rise/2,P/2,Pl);pl.rotation.x=-ang;
 // 先端の立上り（つま先板）
 K.box(cg,L,.35,.04,0,y+rise+.15,P,Ed);
 // ブラケット（約1.8mピッチ）：腕木＋方杖
 const n=Math.max(2,Math.round(L/1.8)+1);
 for(let i=0;i<n;i++){const x=-L/2+L*i/(n-1);
  K.rod(cg,V(x,y,0),V(x,y+rise,P),.07,Br);
  K.rod(cg,V(x,y-1.4,0),V(x,y+rise*.55,P*.55),.06,Br);
  K.rod(cg,V(x,y-1.6,0),V(x,y+.5,0),.06,Br); // 足場の建地（取付け部）
 }
 // 足場面の目安（半透明）
 K.box(cg,L,1.0,.02,0,y-.4,-.02,Sc);
 if(ctx.seld&&!K.L&&!U._exporting){
  // 地面からの高さを示す縦線と、真下の投影
  K.rod(cg,V(0,.05,P),V(0,y+rise,P),.04,K.mat(0x2F6FE0),true);
  K.rect(cg,L,P,0,P/2,0x2F6FE0);
 }
 return "own";
}
/* ───────── 建物の外壁：面ごとの種類（block.faces）───────── */
window.FACE_KINDS=[["balcony","バルコニー"],["corridor","外廊下"],["window","窓"],["curtain","ガラス張り"],["wall","壁（窓なし）"]];
window.facadeFaces=(g,pts,faces,o)=>{
 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),UP=V(0,1,0),ONE=V(1,1,1),area=pts.reduce((s,p,i)=>{const q=pts[(i+1)%pts.length];return s+p.x*q.z-q.x*p.z;},0);
 pts.forEach((a,i)=>{
  const b=pts[(i+1)%pts.length],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz),kind=faces[i]||"window";if(L<.6)return;
  const ux=dx/L,uz=dz/L,s=area>0?1:-1,nx=uz*s,nz=-ux*s;Q.setFromAxisAngle(UP,-Math.atan2(dz,dx));
  // at: [辺に沿った位置(中央=0), 高さ, 外壁からの出]
  const put=(w,h,d,col,at,op)=>{if(!at.length||w<=0)return;const im=new THREE.InstancedMesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:col,transparent:!!op,opacity:op||1}),at.length);
   at.forEach((p,k)=>im.setMatrixAt(k,M.compose(V(o.ox+(a.x+b.x)/2+ux*p[0]+nx*p[2],o.y0+p[1],o.oz+(a.z+b.z)/2+uz*p[0]+nz*p[2]),Q,ONE)));im.castShadow=true;g.add(im);};
  const fl=Array.from({length:o.nF},(_,k)=>k),up=fl.filter(k=>o.f1+k>1),bays=(p)=>{const n=Math.max(1,Math.floor((L-.6)/p));return Array.from({length:n},(_,k)=>(k+.5-n/2)*((L-.6)/n));},grid=(p,y,out,F)=>(F||fl).flatMap(k=>bays(p).map(x=>[x,k*o.fh+y,out]));
  if(kind==="balcony"||kind==="corridor"){
   const D=kind==="balcony"?1.5:1.35;
   put(L*.98,.16,D,0xE2E5E9,up.map(k=>[0,k*o.fh,D/2]));
   put(L*.98,1.1,.08,kind==="balcony"?0xF0F2F5:0xC6CDD5,up.map(k=>[0,k*o.fh+.6,D-.04]));
   if(kind==="balcony"){put(L*.94,o.fh*.66,.06,0x3A587A,fl.map(k=>[0,k*o.fh+o.fh*.42,.04]));const n=Math.max(1,Math.round(L/6));put(.07,o.fh*.82,D-.1,0xD9DEE4,up.flatMap(k=>Array.from({length:n+1},(_,j)=>[(j/n-.5)*L*.97,k*o.fh+o.fh*.45,D/2])));}
   else{put(.95,2.05,.06,0x5E4B3C,grid(5,1.1,.04));put(1.0,.9,.06,0x3A587A,grid(5,1.6,.04).map(p=>[p[0]+1.6,p[1],p[2]]));}
  }else if(kind==="window")put(1.5,o.fh*.48,.06,0x3A587A,grid(2.5,o.fh*.55,.04));
  else if(kind==="curtain"){put(L*.98,o.fh*.86,.06,0x4F7397,fl.map(k=>[0,k*o.fh+o.fh*.5,.04]));put(.07,o.fh*.9,.1,0xD3DAE2,grid(1.6,o.fh*.5,.08));}
  else put(L*.98,.05,.03,0xB4BCC6,up.map(k=>[0,k*o.fh,.02]));
 });
};
window.defaultFaces=(b,norms)=>{const apt=String(U.p.use||"").startsWith("共同住宅"),glass=U.p.use==="事務所"||U.p.use==="店舗";
 return norms.map(f=>f.nz>.6?(apt?"balcony":glass?"curtain":"window"):f.nz<-.6?(apt?"corridor":"window"):"wall");};
/* ───────── 小物：詰所・ゲート・警備員・杭打機（寸法は一覧の値、形は見た目用の目安） ───────── */
function buildHut(cg,c,sz,ctx,K){
 const {w,d}=ctx,h=nv(sz.h,2.8),Wl=K.mat(0xEEF1F4),Rf=K.mat(0x4C6A92),Gl=K.mat(0x3A587A),Dk=K.mat(0x4E5966),Dr=K.mat(0xC9D2DC);
 K.box(cg,w,.18,d,0,.09,0,Dk);K.box(cg,w-.1,h-.45,d-.1,0,.18+(h-.45)/2,0,Wl);K.box(cg,w+.3,.16,d+.4,0,h-.16,0,Rf);
 [-1,0,1].forEach(k=>K.box(cg,.06,h-.45,.05,k*w*.33,.18+(h-.45)/2,d/2-.03,Dr));
 K.box(cg,.85,1.9,.06,-w*.33+.6,1.13,d/2-.02,Dk);[.05,.36].forEach(x=>K.box(cg,w*.24,.85,.06,w*x,1.6,d/2-.02,Gl));K.box(cg,w*.5,.8,.06,0,1.6,-d/2+.02,Gl);
 K.box(cg,1.1,.18,.7,-w*.33+.6,.09,d/2+.35,Dk);return "own";
}
function buildGate(cg,c,sz,ctx,K){
 const {w}=ctx,h=nv(sz.h,3),St=K.mat(0x7A8592),Pn=K.mat(0xE4E8ED),Yl=K.mat(0xE8B820);
 [-1,1].forEach(s=>K.box(cg,.22,h+.25,.22,s*(w/2-.11),(h+.25)/2,0,St));K.box(cg,w,.18,.22,0,h+.16,0,St);
 const n=4,pw=w*.2/n;[-1,1].forEach(s=>{for(let i=0;i<n;i++){const p=K.box(cg,pw*1.5,h-.35,.05,s*(w/2-.3-pw*(i+.5)),h/2,0,Pn);p.rotation.y=(i%2?1:-1)*.75;}});
 K.box(cg,w*.42,.12,.05,0,h+.16,.13,Yl);return "own";
}
function buildGuard(cg,c,sz,ctx,K){
 const Nv=K.mat(0x27406B),Vs=K.mat(0xF0C420),Sk=K.mat(0xE6BE9C),Wh=K.mat(0xF5F6F8),Rd=K.mat(0xD9382E);
 [-.1,.1].forEach(x=>K.cyl(cg,.075,.085,.82,10,x,.41,0,Nv));K.box(cg,.4,.58,.24,0,1.1,0,Nv);K.box(cg,.42,.42,.26,0,1.14,0,Vs);
 K.rod(cg,V(-.24,1.34,0),V(-.3,.86,.05),.1,Nv,true);K.rod(cg,V(.24,1.34,0),V(.42,1.05,.3),.1,Nv,true);K.rod(cg,V(.42,1.05,.3),V(.5,1.5,.42),.05,Rd,true);
 const hd=new THREE.Mesh(new THREE.SphereGeometry(.13,14,10),Sk);hd.position.set(0,1.53,0);hd.castShadow=true;cg.add(hd);
 const hm=new THREE.Mesh(new THREE.SphereGeometry(.16,14,8,0,Math.PI*2,0,Math.PI/2),Wh);hm.position.set(0,1.55,0);hm.castShadow=true;cg.add(hm);K.cyl(cg,.19,.19,.02,16,0,1.56,.02,Wh);return "own";
}
function buildRig(cg,c,sz,ctx,K){
 const {w,d}=ctx,h=nv(sz.h,18),Or=K.mat(ctx.warn?0xD64545:0xD9641E),Dk=K.mat(0x2B3038),Gy=K.mat(0x9AA5B2),Gl=K.mat(0x2F4660),St=K.mat(0x6E7884),r=.45;
 [-1,1].forEach(s=>{const x=s*(w/2-.4);K.box(cg,.75,r*1.7,d*.72,x,r,d*.08,Dk);[-1,1].forEach(t=>K.cyl(cg,r*.85,r*.85,.75,16,x,r,d*.08+t*d*.36,Dk,"x"));});
 K.cyl(cg,.95,.95,.3,24,0,1.05,d*.08,St);K.box(cg,w*.72,1.5,d*.5,0,1.95,d*.17,Or);K.box(cg,w*.7,1.1,.7,0,1.85,d*.46,Dk);
 K.box(cg,1.05,1.7,1.5,-w*.36+.3,2.1,-d*.2,Or);K.box(cg,.9,.9,.05,-w*.36+.3,2.45,-d*.2-.77,Gl);
 const z=-d/2+.45,m=new THREE.Group();m.position.set(0,.5,z);m.rotation.x=-Math.PI/2;cg.add(m);K.lattice(m,h-.7,.75,.75,Gy,Gy,1.3,1);
 [-1,1].forEach(s=>K.rod(cg,V(s*.7,2.6,d*.05),V(s*.3,h*.55,z+.35),.16,St,true));K.box(cg,1.1,.5,.9,0,h-.05,z-.1,Dk);
 K.box(cg,1.0,.9,.7,0,h*.62,z-.7,Or);K.cyl(cg,.16,.16,h*.62,12,0,h*.31,z-.72,St);
 for(let y=.4;y<h*.45;y+=.5){const f=K.cyl(cg,.55,.55,.06,18,0,y,z-.72,Dk);f.rotation.z=.16;}return "own";
}
window.cobjModel=(cg,c,sz,ctx)=>{
 try{
  if(!c||!sz||typeof THREE==="undefined")return false;
  const K=kit(ctx);
  if(c.type==="rough")return buildRough(cg,c,sz,ctx,K);
  if(c.type==="pump")return buildPump(cg,c,sz,ctx,K);
  if(c.type==="towercrane")return buildTower(cg,c,sz,ctx,K);
  if(c.type==="backhoe")return buildBackhoe(cg,c,sz,ctx,K);
  if(c.type==="asagao")return buildAsagao(cg,c,sz,ctx,K);
  if(c.type==="guard")return buildGuard(cg,c,sz,ctx,K);
  if(c.type==="found")return buildRig(cg,c,sz,ctx,K);
  if(c.type==="temp"&&c.size==="hut")return buildHut(cg,c,sz,ctx,K);
  if(c.type==="temp"&&c.size==="gate")return buildGate(cg,c,sz,ctx,K);
 }catch(e){console.warn("[models] fallback",c&&c.type,e);while(cg.children.length)cg.remove(cg.children[0]);}
 return false;
};
// パネル表示用：現在の作業半径・高さ（モデルと同じ計算）
window.cobjReach=(c)=>{
 try{if(!c||typeof cobjSize!=="function")return null;const sz=cobjSize(c.type,c.size);if(!sz)return null;
  const w=+c.w||sz.w,d=+c.d||sz.d,h=+sz.h||3;
  if(c.type==="rough"){const g=roughGeo(c,sz,w,d,h);return {reach:g.reach,height:g.height,len:g.boomL,max:sz.work};}
  if(c.type==="pump"){const g=pumpGeo(c,sz,w,d,h);return {reach:g.reach,height:g.height,len:g.total,max:sz.work,maxH:sz.maxH};}
  if(c.type==="towercrane"){const sp=craneSpec(c.size);const g=tcGeo(c,sp,+c.h||sp.selfH||20);return {reach:g.reach,height:g.height,len:sp.jib,max:sp.work};}
  if(c.type==="backhoe"){const g=bhGeo(c,sz,w,d,h);return {reach:g.reach,depth:g.depth,max:sz.work};}
 }catch(e){}
 return null;
};
})();
