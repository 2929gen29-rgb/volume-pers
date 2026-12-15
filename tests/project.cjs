const test=require("node:test"),assert=require("node:assert/strict");
const core=require("../project.js");
const createDrafts=require("../drafts.js");
const rect=(dx,dz,w=10,d=10,extra={})=>({dx,dz,w,d,f1:1,f2:3,...extra});
const polygon=(...pts)=>pts.map(([x,z])=>({x,z}));
const site={poly:polygon([0,0],[20,0],[20,10],[0,10])};
test("reject crossed edges, collapsed rings and backtracking, accept concave polygons",()=>{
 for(const pts of [polygon([0,0],[3,3],[0,3],[4,0]),polygon([0,0],[1,1],[2,2]),
 polygon([0,0],[3,0],[2,0],[3,3],[0,3])])assert.equal(core.validRing(pts),false);
 assert.ok(core.validRing(polygon([0,0],[4,0],[4,2],[2,2],[2,4],[0,4])));
});
test("floor bands account for overlap only on shared stories",()=>{
 const g=core.geometry(site,[rect(0,0),rect(5,0,10,10,{f1:2,f2:4})],4);
 assert.equal(g.site,200);assert.equal(g.building,100);assert.equal(g.floor,500);assert.equal(g.overlap,100);
});
test("duplicate rotated blocks, edge contact and holes",()=>{
 const square=rect(0,0,10,10,{ry:37});
 assert.equal(core.geometry(site,[square,square],3).floor,300);
 assert.equal(core.geometry(site,[rect(-5,0),rect(5,0)],3).building,200);
 const frame=[rect(0,4,10,2),rect(0,-4,10,2),rect(-4,0,2,10),rect(4,0,2,10)];
 assert.equal(core.geometry(site,frame,3).building,64);
});
test("edge crossings between rotated squares and concave polygons",()=>{
 const diamond=rect(0,0,10,10,{ry:45});
 assert.ok(Math.abs(core.geometry(site,[rect(0,0),diamond],1).building-(200-200*(Math.SQRT2-1)))<1e-6);
 const L=polygon([0,0],[4,0],[4,2],[2,2],[2,4],[0,4]);
 assert.equal(core.unionArea([L,polygon([1,1],[3,1],[3,3],[1,3])]),13);
});
test("area memoization invalidates on vertex change; input has precedence; mode independent",()=>{
 const measure=core.measure(),u={site,blocks:[rect(0,0,15,10)],p:{floors:3},tw:{mode:"demo"}};
 assert.equal(measure(u).far,225);assert.equal(measure(u).bcr,75);
 u.p.tArea=600;assert.equal(measure(u).metrics[2].delta,150);
 u.p.tArea="";u.blocks[0].w=12;assert.equal(measure(u).floor,360);
 u.blocks=[];assert.equal(measure(u).bcr,null);assert.equal(measure(u).far,null);
});
test("random union vs independent grid occupancy for 100 deterministic plans",()=>{
 let seed=39;function rand(max){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed%max;}
 for(let n=0;n<100;n++){
  const blocks=[],occupied=new Set();
  for(let i=0;i<6;i++){
   const x=rand(15),z=rand(15),w=1+rand(8),d=1+rand(8);
   blocks.push(rect(x+w/2,z+d/2,w,d));
   for(let a=x;a<x+w;a++)for(let b=z;b<z+d;b++)occupied.add(a+","+b);
  }
  assert.equal(core.geometry(site,blocks,3).building,occupied.size);
 }
});
test("road width input keeps values up to 40m and trace gives open length",()=>{
 assert.equal(core.roadWidth(30.5),30.5);assert.equal(core.roadWidth(50),40);
 assert.deepEqual(core.traceStats(polygon([0,0],[3,0],[3,4])),{last:4,length:7,area:6});
});
test("failed write restores the previous backup, retry succeeds",()=>{
 const m=new Map();let full=false;
 const db={getItem:k=>m.get(k),setItem(k,v){if(full&&k==="bimgen_draft")throw Error("quota");m.set(k,v)},removeItem:k=>m.delete(k)};
 const d=createDrafts(()=>db,()=>{});
 for(const name of ["A","B"]){d.begin(name);d.save(()=>name,name);}
 d.begin("C");full=true;assert.equal(d.save(()=>"C","C"),false);
 assert.equal(d.read().name,"B");assert.equal(d.read(d.backup).name,"A");assert.equal(d.state().status,"error");
 full=false;d.save(()=>"C","C");assert.equal(d.read(d.backup).name,"B");assert.equal(d.state().status,"saved");
});
test("quantity CSV includes numeric areas, tsubo and road length; neutralizes formula-like names",()=>{
 const csv=require("../quantities.js");
 const state={site,p:{name:' =test,"確認"',floors:3,addr:"NOT_IN_EXPORT"},tw:{mode:"build"},blocks:[rect(0,0,15,10)],roads:[{w:7,pts:polygon([0,0],[3,0],[3,4])}]};
 const content=csv(state,core.measure()(state),[],new Map([["生コン車",2]]),core);
 assert.equal(content.charCodeAt(0),0xfeff);
 assert.ok(content.includes('\' =test,""確認""'));
 assert.ok(content.includes('"延床面積",450,"㎡"')&&content.includes('"延床面積",136.125,"坪"'));
 assert.ok(content.includes('"中心線延長",7,"m"')&&content.includes('"外周長",60,"m"'));
 assert.ok(content.includes('"生コン車",2,"件"')&&!content.includes("NOT_IN_EXPORT"));
});
