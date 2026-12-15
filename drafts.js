// Browser-local drafts. Compatible with the original "bimgen_draft" record.
// Keep the previous project when a different one takes the active slot.
(function(root){
"use strict";
function createDrafts(storage,notify){
 const active="bimgen_draft",backup="bimgen_previous_draft",off="bimgen_draft_off";
 let id=null,last="",status="idle",time=0;
 function update(next){
  status=next;
  notify({status,time});
 }
 function read(key=active){
  try{return JSON.parse(storage().getItem(key)||"null");}catch{return null;}
 }
 function enabled(){
  try{return storage().getItem(off)!=="1";}catch{return false;}
 }
 function stop(demo=false){
  id=null;last="";time=0;update(demo?"demo":"idle");
 }
 function begin(key){
  id=key||Date.now()+"-"+Math.random().toString(36).slice(2);
  last="";time=0;update(enabled()?"pending":"off");
 }
 function save(serialize,name){
  if(!id)return false;
  try{
   const db=storage();
   if(db.getItem(off)==="1"){update("off");return false;}
   const data=serialize();
   if(data===last){if(status!=="saved")update("saved");return false;}
   const savedAt=Date.now(),next=JSON.stringify({id,name,savedAt,data});
   const previous=read();
   if(previous&&previous.id!==id&&previous.data!==data){
    const old=db.getItem(backup);
    db.setItem(backup,JSON.stringify(previous));
    try{db.setItem(active,next);}
    catch(error){
     if(old==null)db.removeItem(backup);else db.setItem(backup,old);
     throw error;
    }
   }else db.setItem(active,next);
   last=data;time=savedAt;update("saved");return true;
  }catch{update("error");return false;}
 }
 function clear(){
  const db=storage();
  db.removeItem(active);db.removeItem(backup);
  last="";time=0;
 }
 function setEnabled(on){
  const db=storage();
  if(on)db.removeItem(off);
  else{db.setItem(off,"1");clear();}
  if(id)update(on?"pending":"off");
 }
 return {read,enabled,stop,begin,save,clear,setEnabled,backup,
  state:()=>({status,time}),canStart:()=>status==="idle"};
}
if(typeof module!=="undefined"&&module.exports)module.exports=createDrafts;
else root.createDrafts=createDrafts;
})(globalThis);
