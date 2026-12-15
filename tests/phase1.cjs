// Run with node --test tests/phase1.cjs. Exercise production scripts with
// in-memory storage, PDF renderer and download controls. No network or DOM required.
const test=require("node:test"), assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=name=>fs.readFileSync(path.join(__dirname,"..",name),"utf8");
const src=read("app.js"), flow=read("flow.js");
function section(start,end){
 const i=src.indexOf(start),j=src.indexOf(end,i+start.length);
 assert.ok(i>=0&&j>i,start);return src.slice(i,j);
}
const line=start=>section(start,"\n");
function harness(){
 const noop=()=>{}, mem=new Map(),downloads=[],messages=[];
 const png="data:image/png;base64,AA==";
 const ctx={BimProject:require("../project.js"),createDrafts:require("../drafts.js"),
  console,Blob,png,downloads,messages,mem,answers:[],prompt:()=>ctx.answers.shift(),
  URL:{createObjectURL:b=>b,revokeObjectURL:noop},toast:s=>messages.push(s),
  document:{addEventListener:noop,querySelector:()=>null,body:{classList:{contains:()=>false,add:noop}},
   getElementById:()=>({value:"10000"}),createElement:()=>({click(){downloads.push(this.href)},
   toDataURL:()=>png,getContext:()=>({drawImage:noop})})},
  localStorage:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},
  FileReader:class{readAsText(s){ctx.loaded=this.onload({target:{result:s}})}},
  THREE:{TextureLoader:class{async loadAsync(url){return {url,dispose:noop}}},
   CanvasTexture:class{constructor(image){this.image=image} dispose(){}}},
  pdfjsLib:{getDocument:()=>({promise:Promise.resolve({numPages:30,async getPage(n){
   ctx.pageRendered=n;return {getViewport:()=>({width:100,height:100}),render:()=>({promise:Promise.resolve()})};
  }})})},
  addEventListener:noop,setTimeout:noop,clearTimeout:noop,setInterval:noop,
  snapshot:noop,rebuild:noop,renderPanel:noop,renderBar:noop,setUnderMoveMode:noop,
  migrateLegacyVehicles:noop,closeStart:noop,ctrl:{},renderer:{domElement:{clientHeight:900,clientWidth:1440}},
  camera:{fov:45},innerWidth:1440,matchMedia:()=>({matches:false}),
  _hist:[],_underOrig:null,ROADCLEAR_SKIP:new Set(),cobjVisibleInPhase:()=>true,cobjSize:()=>null,
  roadworkVehDims:()=>({mix:{w:2.5,d:7},pmp:{w:2.5,d:8}})
 };
 ctx.window=ctx;vm.createContext(ctx);
 const run=s=>vm.runInContext(s,ctx);
 run([line("const APP_VER="),line("const numv="),line("const posv="),section("const U={","const _U_DEFAULT="),line("const _U_DEFAULT="),
  section("function siteArea()","function roadworkVehDims()"),line("function rotPts("),section("function roadClearance()","\n}\n")+"\n}",
  section("function collectChecks()","window.collectChecks="),section("function saveProjectJSON()","window.saveProjectJSON="),
  section("function needsScale()","function loadPhotoFile("),section("window.setPage=","\n};")+"\n};",
  line("const _SNAP_SKIP="),section("const DRAFT_KEY=",'document.addEventListener("keydown"'),
  section("function resetToDefault()","function deepMerge(")].join("\n"));
 // Suppress DOM paint and the 3D map pin. Use both scripts in their actual load order.
 run(flow.replace("function drawPin(){","function drawPin(){return;").replace("function renderFlow(force){","function renderFlow(force){return;"));
 run(read("pages.js"));ctx.U=run("U");ctx.run=run;
 return ctx;
}
test("1F footprint, measured override and 75% check",()=>{
 const c=harness(),u=c.U;
 u.p.siteArea=200;u.p.bcrLimit=60;
 u.blocks=[{shape:"poly",poly:[{x:0,z:0},{x:15,z:0},{x:15,z:10},{x:0,z:10}],w:10,d:10},
  {f1:2,w:20,d:10}];
 assert.equal(c.buildingArea(),150);
 
 const r=c.collectChecks().find(a=>a.label.startsWith("建蔽率"));
 assert.equal(r.val,"75%");assert.equal(r.lv,"ng");
 u.blocks[0].poly.reverse();assert.equal(c.buildingArea(),150);
 u.blocks.push({w:3,d:4,dx:20});assert.equal(c.buildingArea(),162);
 u.p.bldgArea="110";assert.equal(c.buildingArea(),110);
 assert.match(section("function exportSheet()","window.exportSheet="),/bcArea=buildingArea\(\)/);
});
test("road edges agree across both calculators",()=>{
 const c=harness(),u=c.U;
 for(const [w,expected,lv] of [[5.46,2.96,"ng"],[5.5,3,"warn"],[6.46,3.96,"warn"],[6.5,4,"ok"],[6.51,4.01,"ok"]]){
  u.road.w=w;u.roads=[{w,pts:[{x:0,z:-10},{x:0,z:10}]}];
  u.cobj=[{x:(w-2.5)/2,z:0,w:2.5,d:7,type:"mixer"}];
  const r=c.roadClearance()[0],s=c.roadworkCalc();
  assert.equal(r.remain,expected);assert.equal(r.lv,lv);
  assert.equal(s.remain,expected);assert.equal(s.emgOK,lv==="ok");assert.equal(s.passOK,lv!=="ng");
 }
});
test("startup, demo, previous draft, restore, quota and disabled storage",()=>{
 const c=harness(),u=c.U;
 u.p.name="A";c.beginDraft();c.saveDraft();c.stopDraft();u.p.name="";
 c.saveDraft();assert.equal(c.readDraft().name,"A");
 c.stopDraft(true);c.saveDraft();assert.equal(c.readDraft().name,"A");
 c.beginDraft();u.p.name="B";c.saveDraft();c.restoreDraft(true);
 assert.equal(u.p.name,"A");c.saveDraft();assert.equal(c.readDraft("bimgen_previous_draft").name,"B");
 c.localStorage.setItem=()=>{throw Error("quota")};u.p.name="C";c.saveDraft();
 assert.match(c.messages.at(-1),/自動退避に失敗/);assert.equal(c.readDraft().name,"A");
});
test("cancel, missing or failing encryption never download plaintext",()=>{
 const c=harness();c.answers=[null,"pw","   ","pw"];
 for(let i=0;i<3;i++)c.saveProjectJSON();
 c.CryptoJS={AES:{encrypt(){throw Error()}}};c.saveProjectJSON();
 assert.equal(c.downloads.length,0);
});
test("save with drawing, reload and load a file without its drawing",async()=>{
 const c=harness(),u=c.U;
 Object.assign(u.under,{tex:{image:{width:10,height:20},dispose(){}},sourceName:"a.pdf",sourcePage:7,scaleOK:true});
 c.answers=["","1","","2","",null];for(let i=0;i<3;i++)c.saveProjectJSON();
 assert.equal(c.downloads.length,2);
 const [a,b]=await Promise.all(c.downloads.map(x=>x.text()));
 assert.equal(JSON.parse(a)._meta.underPNG,c.png);assert.ok(!b.includes(c.png));
 c.loadProjectJSON(a);await c.loaded;assert.equal(u.under.tex.url,c.png);assert.equal(u.under.sourcePage,7);
 c.loadProjectJSON(b);await c.loaded;assert.equal(u.under.tex,null);assert.equal(u.under.raw,null);
});
test("PDF page 25 after pages.js, failure keeps current drawing",async()=>{
 const c=harness(),u=c.U;
 assert.match(read("index.html"),/flow\.js[\s\S]*pages\.js/);
 assert.match(flow,/onclick="flowSelectPdfPage\(/);
 await c.loadUnderFile({type:"application/pdf",name:"a.pdf",arrayBuffer:async()=>new ArrayBuffer(1)},true);
 u.under.scaleOK=true;await c.flowSelectPdfPage(25);
 assert.equal(c.pageRendered,25);assert.equal(u.under.page,25);assert.equal(c.needsScale(),true);
 const tex=u.under.tex;await c.flowSelectPdfPage(31);
 assert.equal(u.under.tex,tex);assert.equal(u.under.page,25);assert.equal(c.FLOW.busy,false);
});
test("map detour and re-entry cannot skip scale, map-only still works",()=>{
 const c=harness(),u=c.U;
 u.under.tex={};c.flowStart(1);c.flowGo(5);assert.equal(c.FLOW.step,2);
 c.flowStart(6);assert.equal(c.FLOW.step,2);
 c.FLOW.cal.pts=[{x:0,z:0},{x:5,z:0}];c.flowCalApply();assert.equal(c.needsScale(),false);
 c.flowGo(6);assert.equal(c.FLOW.step,6);
 u.under.tex=null;c.flowStart(6);assert.equal(c.FLOW.step,6);
});
test("sheet output uses the same area and blocks unscaled images",async()=>{
 const c=harness(),u=c.U;
 Object.assign(c,{_shot:()=>"png",slopeInfo:()=>({diff:0,gradeX:0,gradeZ:0}),CRANE_SPECS:{},OJT_CHECKS:{}});
 c.run(section("const _esc=(s)=>","window.exportSheet="));
 u.p.siteArea=200;u.p.bcrLimit=60;
 u.blocks=[{shape:"poly",poly:[{x:0,z:0},{x:15,z:0},{x:15,z:10},{x:0,z:10}]}];
 u.under.tex={};c.exportSheet();assert.equal(c.downloads.length,0);
 u.under.scaleOK=true;u.under.sourceName="A&B.pdf";u.under.sourcePage=2;
 c.exportSheet();const html=await c.downloads[0].text();
 assert.match(html,/150\.0 m²/);assert.match(html,/75%/);assert.match(html,/A&amp;B\.pdf/);
});
test("turning off drafts removes both slots and suppresses future writes",()=>{
 const c=harness();c.beginDraft();c.saveDraft();c.stopDraft();c.U.p.name="B";c.beginDraft();c.saveDraft();
 assert.ok(c.readDraft("bimgen_previous_draft"));c.setDraftEnabled(false);c.saveDraft();
 assert.equal(c.readDraft(),null);assert.equal(c.readDraft("bimgen_previous_draft"),null);
});
test("polygon frontage is unknown until entered, including exact fit",()=>{
 const c=harness(),u=c.U;
 u.site.active=true;u.site.w=25;u.site.poly=[[0,0],[10,0],[0,10]];
 assert.equal(c.roadworkCalc().fitFront,null);
 u.roadwork.frontage=16.99;assert.equal(c.roadworkCalc().fitFront,false);
 u.roadwork.frontage=17;assert.equal(c.roadworkCalc().fitFront,true);
});
test("failed sheet capture restores grid and closes temporary tab",()=>{
 const c=harness();let closed=false;
 c.run(section("const _esc=(s)=>","window.exportSheet="));
 c.open=()=>({close(){closed=true}});
 c.U.grid.show=true;c._shot=()=>{throw Error("capture")};
 c.exportSheet();
 assert.equal(c.U.grid.show,true);assert.equal(c.U._exporting,false);
 assert.equal(closed,true);assert.match(c.messages.at(-1),/画像を作成できません/);
});
