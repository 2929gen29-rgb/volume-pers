// Pure geometry and project quantities. No camera, renderer or storage dependencies.
(function(root){
"use strict";
const number=(v,d=0)=>Number.isFinite(parseFloat(v))?parseFloat(v):d;
const positive=(v,d=0)=>number(v)>0?number(v):d;
const EPS=1e-9;
function polygonArea(points){
 let twice=0;
 for(let i=0;i<points.length;i++){
  const p=points[i],q=points[(i+1)%points.length];
  twice+=p.x*q.z-q.x*p.z;
 }
 return Math.abs(twice)/2;
}
function validRing(pts){
 if(!Array.isArray(pts)||pts.length<3||pts.some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)))return false;
 const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
 const sign=v=>Math.abs(v)<EPS?0:Math.sign(v);
 for(let i=0;i<pts.length;i++){
  const a=pts[i],b=pts[(i+1)%pts.length],prev=pts[(i+pts.length-1)%pts.length];
  if(Math.hypot(b.x-a.x,b.z-a.z)<EPS)return false;
  if(!sign(cross(prev,a,b))&&(prev.x-a.x)*(b.x-a.x)+(prev.z-a.z)*(b.z-a.z)>0)return false;
  for(let j=i+2;j<pts.length;j++){
   if(i===0&&j===pts.length-1)continue;
   const c=pts[j],d=pts[(j+1)%pts.length];
   if(["x","z"].some(k=>Math.max(a[k],b[k])<Math.min(c[k],d[k])-EPS||Math.max(c[k],d[k])<Math.min(a[k],b[k])-EPS))continue;
   if(sign(cross(a,b,c))*sign(cross(a,b,d))<=0&&sign(cross(c,d,a))*sign(cross(c,d,b))<=0)return false;
  }
 }
 return polygonArea(pts)>EPS;
}
function blockRing(b){
 let pts=b.poly;
 if(b.shape!=="poly"){
  const area=positive(b.area,200),ratio=positive(b.ratio,1.5);
  const x=positive(b.w,Math.sqrt(area*ratio))/2,z=positive(b.d,Math.sqrt(area/ratio))/2;
  pts=[{x:-x,z:-z},{x,z:-z},{x,z},{x:-x,z}];
 }
 if(!Array.isArray(pts))return [];
 const r=number(b.ry)*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
 return pts.map(p=>({x:p.x*c+p.z*s+number(b.dx),z:p.z*c-p.x*s+number(b.dz)}));
}
// Slice at vertices and edge crossings. Between adjacent cuts the merged
// vertical span is linear, so midpoint integration gives its exact area.
function unionArea(rings){
 if(!rings.length)return 0;
 if(rings.length===1)return polygonArea(rings[0]);
 const cuts=new Set(),edges=[];
 const groups=rings.map((ring,id)=>{
  const group=[];
  ring.forEach((a,i)=>{
   cuts.add(a.x);
   const b=ring[(i+1)%ring.length];
   if(Math.abs(b.x-a.x)<EPS)return;
   const slope=(b.z-a.z)/(b.x-a.x);
   const e={id,left:Math.min(a.x,b.x),right:Math.max(a.x,b.x),slope,base:a.z-a.x*slope};
   for(const p of edges){
    if(p.id===id||p.slope===slope)continue;
    const x=(p.base-e.base)/(e.slope-p.slope);
    if(x>Math.max(e.left,p.left)&&x<Math.min(e.right,p.right))cuts.add(x);
   }
   edges.push(e);group.push(e);
  });
  return group;
 });
 const xs=[...cuts].sort((a,b)=>a-b);
 let area=0;
 for(let i=1;i<xs.length;i++){
  const w=xs[i]-xs[i-1];if(w<EPS)continue;
  const x=xs[i-1]+w/2, intervals=[];
  for(const group of groups){
   const z=group.filter(e=>e.left<x&&x<e.right).map(e=>e.slope*x+e.base).sort((a,b)=>a-b);
   for(let j=1;j<z.length;j+=2)intervals.push([z[j-1],z[j]]);
  }
  let end=-Infinity;
  for(const [lo,hi] of intervals.sort((a,b)=>a[0]-b[0])){
   area+=w*Math.max(0,hi-Math.max(end,lo));end=Math.max(end,hi);
  }
 }
 return area;
}
function traceStats(pts){
 let length=0,last=0;
 for(let i=1;i<pts.length;i++){
  last=Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);length+=last;
 }
 return {length,last,area:pts.length>=3?polygonArea(pts):0};
}
function geometry(site,blocks,floors){
 const hasSite=site.active!==false, poly=hasSite&&Array.isArray(site.poly)&&site.poly.length>=3;
 const badSite=poly&&!validRing(site.poly);
 const plot=!hasSite||badSite?0:poly?polygonArea(site.poly):positive(site.w,30)*positive(site.d,18);
 const cap=Math.max(1,Math.min(60,Math.round(positive(floors,14))));
 const bands=new Set([1,cap+1]);
 let invalid=false,maxFloors=0;
 const shapes=blocks.map(b=>{
  const from=Math.max(1,Math.round(positive(b.f1,1)));
  const to=Math.min(cap,Math.max(from,Math.round(positive(b.f2,from))));
  const pts=blockRing(b);
  if(!validRing(pts)||to<from){invalid=true;return null;}
  bands.add(from);bands.add(to+1);maxFloors=Math.max(maxFloors,to);
  return {from,to,pts};
 }).filter(Boolean);
 const levels=[...bands].sort((a,b)=>a-b);
 let floor=0,building=0,overlap=0;
 for(let i=1;i<levels.length;i++){
  const level=levels[i-1],count=levels[i]-level;
  const rings=shapes.filter(b=>b.from<=level&&level<=b.to).map(b=>b.pts);
  const a=unionArea(rings);
  if(level===1)building=a;
  floor+=a*count;
  overlap+=Math.max(0,rings.reduce((sum,r)=>sum+polygonArea(r),0)-a)*count;
 }
 const round=n=>Math.round(n*1e8)/1e8;
 return {site:round(plot),building:invalid?0:round(building),floor:invalid?0:round(floor),maxFloors,overlap:round(overlap),badSite,invalid};
}
function quantities(p,g){
 const metrics=[["site","敷地面積","siteArea"],["building","建築面積","bldgArea"],["floor","延床面積","tArea"]].map(([key,label,field])=>{
  const input=positive(p[field]),model=g[key],value=input||model;
  return {key,label,field,input,model,value,delta:input&&model?input-model:null};
 });
 const [site,building,floor]=metrics.map(m=>m.value);
 const ratio=v=>v&&site?+(v/site*100).toFixed(8):null;
 return {metrics,site,building,floor,bcr:ratio(building),far:ratio(floor),geometry:g};
}
function measure(){
 let previous=null,cached;
 return state=>{
  const {site,blocks,p}=state;
  const signature=JSON.stringify([site.active,site.w,site.d,site.poly,p.floors,blocks]);
  if(signature!==previous){cached=geometry(site,blocks,p.floors);previous=signature;}
  return quantities(p,cached);
 };
}
function roadWidth(v){return Math.min(40,Math.max(3,number(v,6)));}
function clearance(m){
 const lv=m>=4?"ok":m>=3?"warn":"ng";
 return {lv,remain:Math.floor(m*100+1e-9)/100};
}
const api=Object.freeze({polygonArea,blockRing,validRing,traceStats,unionArea,measure,geometry,quantities,clearance,roadWidth});
if(typeof module!=="undefined"&&module.exports)module.exports=api;
else root.BimProject=api;
})(globalThis);
