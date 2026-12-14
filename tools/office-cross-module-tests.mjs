// Synthetic composition fixture only, no real payload hash or authorization validation. Supply the four reviewed exports from the pinned source versions listed in the audit handoff. No I/O or production execution.
async function integrationCases(mod){
 const {resolveOfficeIdentity,preflightLuca,hattatPreflight,checkOfficeApproval}=mod;
 const base=(source="LUCA")=>{
  const target={tenantId:"TEST-A",periodId:"2026-12",from:"2026-12-01",to:"2026-12-31"};
  const item={tenantId:"TEST-A",authority:"GIB",type:"KDV1",period:"2026-11",reference:"TEST-REF",dueDate:"2026-12-28",amount:"100.10",evidenceId:"TEST-DOC"};
  return {source,identity:{now:2000,maxAgeMs:1000,event:{source,accountId:"TEST-OFFICE",externalId:"TEST-EXT",observedTaxId:"0000000001",evidenceId:"TEST-EVENT"},registry:{complete:true,evidenceId:"TEST-REG",observedAt:1500,tenants:[{id:"TEST-A",taxId:"0000000001",active:true},{id:"TEST-B",taxId:"0000000002",active:true}],links:[{source,accountId:"TEST-OFFICE",externalId:"TEST-EXT",tenantId:"TEST-A",evidenceId:"TEST-LINK",active:true}]}},luca:{target,observed:{...target,open:true,evidenceId:"TEST-OPEN"},history:{tenantId:"TEST-A",periodId:"2026-12",complete:true,evidenceId:"TEST-HISTORY",sourceIds:[],voucherKeys:[]},accountPlan:{tenantId:"TEST-A",periodId:"2026-12",complete:true,evidenceId:"TEST-PLAN",postableCodes:["100","600"]},vouchers:[{tenantId:"TEST-A",periodId:"2026-12",sourceId:"TEST-SRC",number:"1",date:"2026-12-12",evidenceId:"TEST-VOUCHER",currency:"TRY",lines:[{id:"1",account:"100",debit:"100.10",credit:"0"},{id:"2",account:"600",debit:"0",credit:"100.10"}]}]},hattat:{tenantId:"TEST-A",observedTenantId:"TEST-A",reportPeriod:"2026-12",evidenceId:"TEST-REPORT",declaredTotal:"100.10",items:[item],history:{tenantId:"TEST-A",complete:true,evidenceId:"TEST-HISTORY",items:[]}}};
 };
 // This fixture does not claim to hash or authenticate payloads. The approval flags are synthetic.
 function draft(x){
  const i=resolveOfficeIdentity(x.identity);
  const p=x.source==="LUCA"?preflightLuca(x.luca):hattatPreflight(x.hattat);
  if(i.source!==x.source||i.tenantId!==p.tenantId)throw Error("CROSS_SOURCE_IDENTITY_MISMATCH");
  if(x.source==="HATTAT"&&p.drafts.some(r=>r.status!=="NEW_DRAFT"))throw Error("REVISION_OR_EXISTING_REVIEW");
  return {id:"TEST-DRAFT",tenantId:i.tenantId,operation:x.source==="LUCA"?"LUCA_VOUCHER_IMPORT":"HATTAT_ACCRUAL_PLAN",period:p.periodId||p.reportPeriod,amountKurus:p.debitKurus||p.totalKurus,payloadDigest:"a".repeat(64),evidenceId:"TEST-DRAFT-EVIDENCE"};
 }
 function approvalArgs(d){return {draft:d,approval:{...d,id:"TEST-APPROVAL",draftId:d.id,decision:"APPROVE",authorityVerified:true,ownerId:"TEST-OWNER",evidenceId:"TEST-APPROVAL-EVIDENCE",approvedAt:1000,expiresAt:3000},identity:{tenantId:d.tenantId,independentlyVerified:true,evidenceId:"TEST-IDENTITY"},now:2000,ledger:{complete:true,evidenceId:"TEST-LEDGER",usedApprovalIds:[],executedDraftIds:[],unknownDraftIds:[]}}}
 const out=[];
 function test(name,fn){try{out.push({name,pass:fn()===true})}catch(e){out.push({name,pass:false,error:e.message})}}
 function reject(name,fn,reason){test(name,()=>{try{fn();return false}catch(e){return e.message===reason}})}
 test("LUCA exact synthetic draft through approval",()=>{const r=checkOfficeApproval(approvalArgs(draft(base())));return r.requiresAtomicClaim&&!r.postingAllowed&&!r.sendAllowed});
 test("HATTAT exact synthetic draft through approval",()=>{const d=draft(base("HATTAT"));return d.amountKurus==="10010"&&!checkOfficeApproval(approvalArgs(d)).postingAllowed});
 reject("wrong taxpayer tax id",()=>{const x=base();x.identity.event.observedTaxId="0000000002";draft(x)},"TAX_ID_CONFLICT");
 reject("valid but different taxpayer registry",()=>{const x=base();x.identity.registry.links[0].tenantId="TEST-B";x.identity.event.observedTaxId="0000000002";draft(x)},"CROSS_SOURCE_IDENTITY_MISMATCH");
 reject("cross-module source mismatch",()=>{const x=base();x.identity.event.source="HATTAT";x.identity.registry.links[0].source="HATTAT";draft(x)},"CROSS_SOURCE_IDENTITY_MISMATCH");
 reject("LUCA unbalanced voucher",()=>{const x=base();x.luca.vouchers[0].lines[1].credit="100.09";draft(x)},"UNBALANCED_VOUCHER");
 reject("HATTAT declared total mismatch",()=>{const x=base("HATTAT");x.hattat.declaredTotal="100.11";draft(x)},"TOTAL_MISMATCH");
 reject("HATTAT reissued revision not fresh draft",()=>{const x=base("HATTAT");x.hattat.history.items=[{...x.hattat.items[0],amount:"99.99"}];draft(x)},"REVISION_OR_EXISTING_REVIEW");
 reject("HATTAT unchanged historical draft not replayed",()=>{const x=base("HATTAT");x.hattat.history.items=[{...x.hattat.items[0]}];draft(x)},"REVISION_OR_EXISTING_REVIEW");
 reject("approval amount changed after draft",()=>{const d=draft(base());const a=approvalArgs(d);a.draft={...d,amountKurus:"10011"};checkOfficeApproval(a)},"APPROVAL_SCOPE_MISMATCH");
 reject("approval source operation swapped",()=>{const a=approvalArgs(draft(base()));a.approval.operation="HATTAT_ACCRUAL_PLAN";checkOfficeApproval(a)},"APPROVAL_SCOPE_MISMATCH");
 reject("unknown execution status cannot retry",()=>{const a=approvalArgs(draft(base()));a.ledger.unknownDraftIds=["TEST-DRAFT"];checkOfficeApproval(a)},"UNKNOWN_RESULT_RECONCILE_FIRST");
 return out;
}
export {integrationCases};
