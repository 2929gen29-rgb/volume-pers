// Excel-compatible quantity and review export. Coordinates, client name,
// address and drawing contents are deliberately excluded.
(function(root){
"use strict";
const rounded=n=>Number.isFinite(n)?+n.toFixed(3):"";
function csvCell(value){
 if(typeof value==="number")return String(rounded(value));
 const text=String(value??"");
 const safe=/^[\s\u0000-\u001f]*[=+@\-＝＋＠－]/u.test(text)?"'"+text:text;
 return '"'+safe.replace(/"/g,'""')+'"';
}
function csv(state,metrics,checks,objects,geometry){
 const rows=[["区分","項目","値","単位","根拠・判定","備考"]];
 const p=state.p;
 rows.push(["案件","案件名",p.name||"未入力","","","初期検討用"]);
 rows.push(["案件","工程",({plan:"完成",build:"躯体",steel:"鉄骨",pile:"杭",retain:"山留め・掘削",demo:"解体"})[state.tw.mode]||"未設定"]);
 for(const metric of metrics.metrics){
  const source=metric.input?"入力値":metric.model?"図形":"未設定";
  const note=metric.key==="building"?"図形は１階の投影面積":metric.key==="floor"?"各階の重複を除いた図形面積":"";
  rows.push(["採用面積",metric.label,metric.value||"","㎡",source,note]);
  rows.push(["坪換算",metric.label,metric.value?rounded(metric.value*0.3025):"","坪",source,"㎡ × 0.3025"]);
  rows.push(["照合",metric.label,metric.model||"","㎡","図形"]);
  if(metric.delta!=null)rows.push(["照合",metric.label+"の差",rounded(metric.delta),"㎡","入力値 − 図形"]);
 }
 for(const [label,ratio,key] of [["建蔽率",metrics.bcr,"bcrLimit"],["容積率",metrics.far,"farLimit"]]){
  rows.push(["概算",label,ratio??"","%",ratio==null?"未判定":"単純面積比",+p[key]>0?"入力した上限 "+Number(p[key])+"%":"上限未入力"]);
 }
 const site=state.site;
 if(metrics.geometry.site>0){
  const ring=site.poly?.length>=3?site.poly:geometry.blockRing({w:site.w,d:site.d});
  rows.push(["敷地","外周長",rounded(geometry.traceStats([...ring,ring[0]]).length),"m","図形","開口控除なし"]);
 }
 for(const [i,road] of (state.roads||[]).entries()){
  const k="道路"+(i+1),length=geometry.traceStats(road.pts||[]).length;
  rows.push([k,"中心線延長",rounded(length),"m","作図"]);
  rows.push([k,"幅員",geometry.roadWidth(road.w),"m","設定値"]);
 }
 for(const [label,count] of objects)rows.push(["仮設・車両",label,count,"件","選択工程","配置オブジェクトのみ"]);
 for(const c of checks){
  rows.push([c.cat,c.label,c.val,"",({ng:"要検討",warn:"注意",ok:"OK",na:"未判定"})[c.lv]||"未判定",c.note]);
 }
 return "\uFEFF"+rows.map(row=>Array.from({length:6},(_,i)=>csvCell(row[i])).join(",")).join("\r\n")+"\r\n";
}
if(typeof module!=="undefined"&&module.exports)module.exports=csv;
else root.exportQuantities=()=>{
 if(needsScale()||root.FLOW?.busy){toast("図面の読み込みと寸法合わせを完了してください","err");return;}
 const counts=new Map();
 for(const c of U.cobj||[]){
  if(!cobjVisibleInPhase(c,U.tw.mode))continue;
  const label=[COBJ_TYPES[c.type]?.label||c.type,cobjSize(c.type,c.size)?.label||c.size].filter(Boolean).join(" ／ ");
  counts.set(label,(counts.get(label)||0)+1);
 }
 const data=csv(U,projectMetrics(),collectChecks(),counts,BimProject);
 const a=document.createElement("a");
 a.download=(U.p.name||"BimGen").replace(/[\\/:*?"<>|]/g,"_")+"_数量・検討.csv";
 a.href=URL.createObjectURL(new Blob([data],{type:"text/csv;charset=utf-8"}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
};
})(globalThis);
