// Offline prototype, no I/O, no ERP posting. All supplied evidence, declared total and history must be independently validated by a future adapter. Total must cover exactly the same tax/SGK item population. No real data.
function hattatPreflight(input){
 const fail=x=>{throw Error(x)};
 const nonempty=x=>typeof x==="string"&&x.trim()===x&&x.length>0;
 const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x+"T00:00:00Z"))&&new Date(x+"T00:00:00Z").toISOString().slice(0,10)===x;
 const period=x=>typeof x==="string"&&/^\d{4}-(0[1-9]|1[0-2])$/.test(x);
 const money=x=>{if(typeof x!=="string"||!/^(0|[1-9]\d{0,12})(\.\d{1,2})?$/.test(x))fail("INVALID_AMOUNT");const [a,b=""]=x.split(".");return BigInt(a)*100n+BigInt(b.padEnd(2,"0"))};
 const key=x=>JSON.stringify([x.tenantId,x.authority,x.type,x.period,x.reference]);
 const {tenantId,observedTenantId,reportPeriod,evidenceId,declaredTotal,items,history}=input||{};
 if(!nonempty(tenantId)||tenantId!==observedTenantId)fail("TENANT_MISMATCH");
 if(!period(reportPeriod)||!nonempty(evidenceId))fail("REPORT_UNVERIFIED");
 if(!history||history.tenantId!==tenantId||history.complete!==true||!nonempty(history.evidenceId)||!Array.isArray(history.items))fail("HISTORY_UNVERIFIED");
 if(!Array.isArray(items)||!items.length)fail("NO_ITEMS");
 const valid=x=>{if(!x||x.tenantId!==tenantId||!["GIB","SGK"].includes(x.authority)||!nonempty(x.type)||!period(x.period)||!nonempty(x.reference)||!date(x.dueDate)||!nonempty(x.evidenceId)||money(x.amount)<=0n)fail("INVALID_ITEM");};
 const prior=new Map();
 for(const x of history.items){valid(x);const k=key(x);if(prior.has(k))fail("HISTORY_DUPLICATE");prior.set(k,x);}
 const seen=new Set(), drafts=[];let total=0n;
 for(const x of items){valid(x);const k=key(x);if(seen.has(k))fail("DUPLICATE_ITEM");seen.add(k);const n=money(x.amount);total+=n;const old=prior.get(k);const status=!old?"NEW_DRAFT":money(old.amount)===n&&old.dueDate===x.dueDate?"UNCHANGED":"REVISION_REVIEW";drafts.push({identity:k,amountKurus:String(n),dueDate:x.dueDate,evidenceId:x.evidenceId,status,paymentStatus:"UNKNOWN",postingAllowed:false});}
 if(total!==money(declaredTotal))fail("TOTAL_MISMATCH");
 return {status:"OFFLINE_ONLY",tenantId,reportPeriod,evidenceId,totalKurus:String(total),drafts,postingAllowed:false};
}

function testHattat(){
 const item={tenantId:"TEST-A",authority:"GIB",type:"KDV1",period:"2026-11",reference:"TEST-001",dueDate:"2026-12-28",amount:"100.10",evidenceId:"SYNTHETIC-ROW"};
 const base=()=>({tenantId:"TEST-A",observedTenantId:"TEST-A",reportPeriod:"2026-12",evidenceId:"TEST-REPORT",declaredTotal:"100.10",items:[{...item}],history:{tenantId:"TEST-A",complete:true,evidenceId:"TEST-HISTORY",items:[]}});
 const out=[];function check(n,f){try{out.push({n,pass:f()===true})}catch(e){out.push({n,pass:false,error:String(e)})}}
 function reject(n,mut,msg){check(n,()=>{const x=base();mut(x);try{hattatPreflight(x);return false}catch(e){return e.message===msg}})}
 check("draft unpaid unknown",()=>{const r=hattatPreflight(base());return r.totalKurus==="10010"&&r.drafts[0].paymentStatus==="UNKNOWN"&&!r.postingAllowed});
 check("reissued document unchanged",()=>{const x=base();x.history.items=[{...item,evidenceId:"OLD"}];return hattatPreflight(x).drafts[0].status==="UNCHANGED"});
 check("amount revision",()=>{const x=base();x.history.items=[{...item,amount:"99.99"}];return hattatPreflight(x).drafts[0].status==="REVISION_REVIEW"});
 check("due revision",()=>{const x=base();x.history.items=[{...item,dueDate:"2026-12-29"}];return hattatPreflight(x).drafts[0].status==="REVISION_REVIEW"});
 reject("wrong tenant",x=>x.observedTenantId="B","TENANT_MISMATCH");
 reject("wrong history",x=>x.history.tenantId="B","HISTORY_UNVERIFIED");
 reject("missing history",x=>x.history.complete=false,"HISTORY_UNVERIFIED");
 reject("wrong row tenant",x=>x.items[0].tenantId="B","INVALID_ITEM");
 reject("invalid date",x=>x.items[0].dueDate="2026-02-30","INVALID_ITEM");
 reject("duplicate",x=>x.items.push({...item}),"DUPLICATE_ITEM");
 reject("one kurus mismatch",x=>x.declaredTotal="100.11","TOTAL_MISMATCH");
 reject("invalid amount",x=>x.items[0].amount="1.001","INVALID_AMOUNT");
 reject("missing reference",x=>x.items[0].reference="","INVALID_ITEM");
 reject("missing evidence",x=>x.items[0].evidenceId="","INVALID_ITEM");
 reject("invalid period",x=>x.reportPeriod="2026-13","REPORT_UNVERIFIED");
 return out;
}
export {hattatPreflight,testHattat};
