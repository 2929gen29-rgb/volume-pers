// DOM integration only. See tests/README.md for optional dependencies.
import {fileURLToPath} from 'node:url'
const {parseHTML}=await import(process.env.BIMGEN_DOM_MODULE||'linkedom/worker')
import fs from 'node:fs'
import vm from 'node:vm'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const THREE={...require(process.env.BIMGEN_THREE_MODULE||'three')}
const root=fileURLToPath(new URL('../',import.meta.url))
const read=p=>fs.readFileSync(root+'/'+p,'utf8')
const {document}=parseHTML(read('index.html'))
const noop=()=>{},_store=new Map()
const ctx2=new Proxy({measureText:s=>({width:String(s).length*9}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(t,p)=>p in t?t[p]:noop})
const proto=document.createElement('canvas').constructor.prototype;proto.getContext=()=>ctx2;proto.toDataURL=()=>"data:image/png;base64,AAAA"
THREE.WebGLRenderer=class {constructor(){this.domElement=document.createElement("canvas");this.shadowMap={}} setSize(w,h){this.domElement.width=w;this.domElement.height=h}setPixelRatio(){}render(s,c){s.updateMatrixWorld();c.updateMatrixWorld()}}
const ctx={screen:{width:1440,height:900},WebGLRenderingContext:class{},MouseEvent:document.defaultView.Event,console,document,THREE,pdfjsLib:{GlobalWorkerOptions:{}},navigator:{userAgent:""},performance,devicePixelRatio:1,innerWidth:1440,innerHeight:900,location:{hash:"",search:""},matchMedia:q=>({matches:false,addEventListener:noop}),getComputedStyle:()=>({getPropertyValue:()=>""}),requestAnimationFrame:noop,cancelAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,addEventListener:noop,removeEventListener:noop,ResizeObserver:class{observe(){}},MutationObserver:class{observe(){}},localStorage:{getItem:k=>_store.get(k),setItem:(k,v)=>_store.set(k,v),removeItem:k=>_store.delete(k)},URL,Blob,TextDecoder,confirm:()=>true,prompt:()=>null,alert:console.log}
ctx.window=ctx;vm.createContext(ctx)
const run=(s,name="smoke")=>vm.runInContext(s,ctx,{filename:name})
for(const el of document.querySelectorAll("script[src]")){const src=el.getAttribute("src");if(!src.includes("/")&&!src.startsWith("vendor"))run(read(src),src)}
const U=run('U')
import assert from 'node:assert/strict'
const mobile=process.argv[2]==='mobile'
if(mobile){ctx.innerWidth=390;ctx.innerHeight=844;ctx.matchMedia=q=>({matches:!q.includes('landscape')&&/pointer:coarse|max-width:820/.test(q)})}
const panel=()=>document.querySelector('#flowpanel')
const q=s=>document.querySelector(s)
const call=s=>{const e=q(s);assert.ok(e,s);run(e.getAttribute("onclick"))}
let handlers=0
function check(){
 assert.ok(panel())
 assert.ok(!panel().textContent.includes("表示できませんでした"))
 for(const e of document.querySelectorAll('#flowpanel *,#flowbar *,#bg-dock *')){
  for(const a of e.attributes)if(/^on/.test(a.name)){
   try{new Function("event",a.value);handlers++}catch(error){throw Error(a.value+' '+error)}
  }
 }
}
ctx.openStart();ctx.v4NewProject();check()
assert.equal(U.p.tArea,"")
ctx.flowSetCase('name','事務所 <仮>');ctx.flowSetCase('floors',3)
ctx.flowGoSub(0,'area');check();ctx.flowGoSub(2,'main');check()
ctx.flowGo(4);check()
if(!mobile){call('#bg-dock .bg-fold');assert.equal(document.querySelectorAll('#bg-dock button').length,1);call('#bg-dock .bg-fold')}
else assert.ok(q(".bg-jump")&&!q("#bg-dock"))
function square(x,z){return [{x:0,z:0},{x,z:0},{x,z},{x:0,z}]}
U.polyInput.pts=square(20,10);ctx.renderFlow(true);assert.ok(q('.bg-live').textContent.includes("200.0"))
ctx.flowFinishTrace();check()
U.polyInput.pts=square(15,10);ctx.flowFinishTrace();check()
assert.equal(ctx.projectMetrics().floor,450)
ctx.flowRedoTrace("block");assert.equal(U.blocks.length,1);U.polyInput.pts=square(10,10);ctx.flowStopTrace()
assert.equal(ctx.buildingArea(),150)
ctx.flowRedoTrace("block");U.polyInput.pts=square(10,10);ctx.flowFinishTrace();assert.equal(ctx.buildingArea(),100)
ctx.flowBackOne();assert.equal(ctx.buildingArea(),150)
ctx.flowTrace("road");ctx.flowRoadW(6.46);U.polyInput.pts=[{x:0,z:13},{x:20,z:13}]
ctx.flowFinishTrace();check();assert.equal(U.roads[0].w,6.46)
for(const t of ['bldg','site','road','nb','main']){ctx.flowSub(t);check()}
ctx.flowGo(5);ctx.flowPlaceTool("mixer",10,13);check();assert.equal(U.cobj.length,1)
ctx.flowView("top");ctx.flowView("bird");check()
for(const t of ['phase','under','tools','main']){ctx.flowSub(t);check()}
ctx.flowGo(6);check()
assert.equal(ctx.projectMetrics().far,225)
for(const t of ['law','road','main']){ctx.flowSub(t);check()}
ctx.flowGoSub(0,"area");ctx.pgCase("bldgArea","129");check()
ctx.flowGo(6);check();assert.equal(ctx.projectMetrics().bcr,64.5)
assert.ok(q('.bg-areas').textContent.includes('129.0'))
const meta=run('buildBIMMeta()');assert.equal(meta.building.totalFloorArea_m2,450)
const downloads=[]
ctx.URL={createObjectURL:b=>{downloads.push(b);return 'blob:download'},revokeObjectURL:noop}
ctx.exportSheet();assert.equal(downloads.length,1)
const html=await downloads[0].text();assert.ok(html.includes("129.0 m²")&&html.includes('事務所 &lt;仮&gt;')&&html.includes('概要のみ印刷'))
assert.ok(!html.includes('undefined')&&!html.includes('NaN'))
ctx.exportQuantities();assert.equal(downloads.length,2);assert.ok((await downloads[1].text()).includes("129"))
ctx.saveDraft();ctx.flowHome();assert.equal(ctx.FLOW.on,false);ctx.restoreDraft();assert.equal(U.p.name,'事務所 <仮>')
ctx.v4NewProject();ctx.flowGoSub(4,'site');check();assert.equal(U.site.active,false)
ctx.restoreSite();ctx.renderFlow(true);check()
ctx.flowGoSub(4,'bldg');ctx.addB();ctx.renderFlow(true);check();assert.equal(U.blocks.length,1)
console.log("PASS",mobile?"mobile":"desktop",handlers,"handler checks",html.length,"sheet characters")
