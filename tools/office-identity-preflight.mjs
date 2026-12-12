// Offline identity candidate only; no I/O. Registry/evidence/scope/freshness must be independently authenticated by the adapter. Tax ID format check is not official validation. No message access, posting or queue writes.
function resolveOfficeIdentity(input){
 const fail=code=>{throw Error(code)};
 const str=x=>typeof x==="string"&&x.length>0&&x.trim()===x;
 const sources=new Set(["LUCA","HATTAT","WHATSAPP","BANK"]);
 const validTax=x=>typeof x==="string"&&/^(?:[0-9]{10}|[0-9]{11})$/.test(x);
 const {event,registry,now,maxAgeMs}=input||{};
 if(!event||!sources.has(event.source)||!str(event.accountId)||!str(event.externalId)||!str(event.evidenceId))fail("INVALID_EVENT");
 if(!registry||registry.complete!==true||!str(registry.evidenceId)||!Array.isArray(registry.tenants)||!Array.isArray(registry.links))fail("REGISTRY_UNVERIFIED");
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<=0||!Number.isSafeInteger(registry.observedAt)||registry.observedAt>now||now-registry.observedAt>maxAgeMs)fail("STALE_REGISTRY");
 const tenants=new Map(), taxIds=new Set();
 for(const t of registry.tenants){
  if(!t||!str(t.id)||!validTax(t.taxId)||typeof t.active!=="boolean"||tenants.has(t.id)||taxIds.has(t.taxId))fail("INVALID_OR_DUPLICATE_TENANT");
  tenants.set(t.id,t);taxIds.add(t.taxId);
 }
 const k=x=>JSON.stringify([x.source,x.accountId,x.externalId]);
 const links=new Map();
 for(const l of registry.links){
  if(!l||!sources.has(l.source)||!str(l.accountId)||!str(l.externalId)||!str(l.evidenceId)||!tenants.has(l.tenantId)||typeof l.active!=="boolean")fail("INVALID_LINK");
  const id=k(l);if(links.has(id))fail("AMBIGUOUS_LINK");links.set(id,l);
 }
 const link=links.get(k(event));
 if(!link||!link.active)fail("UNMAPPED_SOURCE");
 const tenant=tenants.get(link.tenantId);
 if(!tenant.active)fail("INACTIVE_TENANT");
 if(["LUCA","HATTAT"].includes(event.source)&&!validTax(event.observedTaxId))fail("TAX_ID_REQUIRED");
 if(event.observedTaxId!==undefined&&event.observedTaxId!==tenant.taxId)fail("TAX_ID_CONFLICT");
 if(event.source==="WHATSAPP"&&event.officeScopeVerified!==true)fail("OFFICE_SCOPE_UNVERIFIED");
 if(event.expectedTenantId!==undefined&&event.expectedTenantId!==tenant.id)fail("EXPECTED_TENANT_CONFLICT");
 return {status:"IDENTITY_CANDIDATE_ONLY",tenantId:tenant.id,source:event.source,evidenceRefs:[registry.evidenceId,link.evidenceId,event.evidenceId],approvalRequired:true,postingAllowed:false,sendAllowed:false};
}

function testIdentity(){
 const base=()=>({now:2000,maxAgeMs:1000,event:{source:"LUCA",accountId:"OFFICE-A",externalId:"L-1",observedTaxId:"0000000001",evidenceId:"EVENT"},registry:{complete:true,evidenceId:"REG",observedAt:1500,tenants:[{id:"TEST-A",taxId:"0000000001",active:true},{id:"TEST-B",taxId:"0000000002",active:true}],links:[{source:"LUCA",accountId:"OFFICE-A",externalId:"L-1",tenantId:"TEST-A",evidenceId:"LINK",active:true}]}});
 const out=[];function test(name,f){try{out.push({name,pass:f()===true})}catch(e){out.push({name,pass:false,error:String(e)})}}
 function reject(name,mut,code){test(name,()=>{const x=base();mut(x);try{resolveOfficeIdentity(x);return false}catch(e){return e.message===code}})}
 test("exact identity candidate no write",()=>{const r=resolveOfficeIdentity(base());return r.tenantId==="TEST-A"&&r.approvalRequired&&!r.postingAllowed&&!r.sendAllowed});
 test("same external id on separate account",()=>{const x=base();x.registry.links.push({...x.registry.links[0],accountId:"OFFICE-B",tenantId:"TEST-B"});return resolveOfficeIdentity(x).tenantId==="TEST-A"});
 test("whitelisted office conversation",()=>{const x=base();x.event.source="WHATSAPP";x.event.officeScopeVerified=true;delete x.event.observedTaxId;x.registry.links[0].source="WHATSAPP";return resolveOfficeIdentity(x).tenantId==="TEST-A"});
 reject("tax mismatch",x=>x.event.observedTaxId="0000000002","TAX_ID_CONFLICT");
 reject("tax missing",x=>delete x.event.observedTaxId,"TAX_ID_REQUIRED");
 reject("name only cannot match",x=>{x.event.name="TEST-A";delete x.event.externalId},"INVALID_EVENT");
 reject("stale registry",x=>x.registry.observedAt=500,"STALE_REGISTRY");
 reject("future registry",x=>x.registry.observedAt=2001,"STALE_REGISTRY");
 reject("incomplete registry",x=>x.registry.complete=false,"REGISTRY_UNVERIFIED");
 reject("ambiguous link",x=>x.registry.links.push({...x.registry.links[0],tenantId:"TEST-B"}),"AMBIGUOUS_LINK");
 reject("duplicate tax identifier",x=>x.registry.tenants[1].taxId="0000000001","INVALID_OR_DUPLICATE_TENANT");
 reject("unknown account",x=>x.event.accountId="OFFICE-B","UNMAPPED_SOURCE");
 reject("disabled link",x=>x.registry.links[0].active=false,"UNMAPPED_SOURCE");
 reject("inactive tenant",x=>x.registry.tenants[0].active=false,"INACTIVE_TENANT");
 reject("expected tenant mismatch",x=>x.event.expectedTenantId="TEST-B","EXPECTED_TENANT_CONFLICT");
 reject("personal scope blocked",x=>{x.event.source="WHATSAPP";x.registry.links[0].source="WHATSAPP";delete x.event.observedTaxId},"OFFICE_SCOPE_UNVERIFIED");
 reject("missing link evidence",x=>x.registry.links[0].evidenceId="","INVALID_LINK");
 return out;
}
export {resolveOfficeIdentity,testIdentity};
