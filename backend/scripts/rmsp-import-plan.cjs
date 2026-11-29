const assert=require('node:assert/strict');
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function planImport(existing,docs){
  const plan=[];
  for(const item of docs){
    assert(!existing.some(d=>slug(d.data.name||'')===item.id&&d.id!==item.id),`Existing municipality under another ID: ${item.id}`);
    const old=existing.find(d=>d.id===item.id);
    if(old){assert.deepEqual(old.data,item.data,`Conflicting document: ${item.id}`);plan.push({id:item.id,action:'skip-identical'});}
    else plan.push({id:item.id,action:'create'});
  }
  assert(existing.length+plan.filter(p=>p.action==='create').length<=100,'Backend region limit');
  assert(existing.every(d=>docs.some(r=>r.id===d.id)),'Unrelated existing regions require review before official coverage replacement');
  return plan;
}
module.exports={planImport};
