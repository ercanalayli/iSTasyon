// Offline consistency checker only. Caller must independently verify payload hash, signed owner authorization, evidence and complete ledger; this code does not authenticate claims. Atomic claim, expiry policy, source readback and execution are not implemented. No I/O, posting, messaging or declarations.
function checkOfficeApproval(input){
 const fail=c=>{throw Error(c)};
 const str=x=>typeof x==="string"&&x.trim()===x&&x.length>0;
 const hash=x=>typeof x==="string"&&/^[0-9a-f]{64}$/.test(x);
 const money=x=>typeof x==="string"&&/^(0|[1-9][0-9]{0,14})$/.test(x);
 const {draft,approval,identity,now,ledger}=input||{};
 const allowed=["LUCA_VOUCHER_IMPORT","HATTAT_ACCRUAL_PLAN","OFFICE_REPLY"];
 if(!draft||!str(draft.id)||!str(draft.tenantId)||!allowed.includes(draft.operation)||!str(draft.period)||!hash(draft.payloadDigest)||!money(draft.amountKurus)||!str(draft.evidenceId))fail("INVALID_DRAFT");
 if(!identity||identity.tenantId!==draft.tenantId||identity.independentlyVerified!==true||!str(identity.evidenceId))fail("IDENTITY_UNVERIFIED");
 if(!ledger||ledger.complete!==true||!str(ledger.evidenceId)||!Array.isArray(ledger.usedApprovalIds)||!Array.isArray(ledger.executedDraftIds)||!Array.isArray(ledger.unknownDraftIds))fail("LEDGER_UNVERIFIED");
 if(!approval||approval.decision!=="APPROVE"||approval.authorityVerified!==true||!str(approval.id)||!str(approval.ownerId)||!str(approval.evidenceId))fail("APPROVAL_UNVERIFIED");
 for(const k of ["tenantId","operation","period","payloadDigest","amountKurus"])if(approval[k]!==draft[k])fail("APPROVAL_SCOPE_MISMATCH");
 if(approval.draftId!==draft.id)fail("APPROVAL_SCOPE_MISMATCH");
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(approval.approvedAt)||!Number.isSafeInteger(approval.expiresAt)||approval.approvedAt>now||approval.expiresAt<=now||approval.expiresAt<=approval.approvedAt)fail("APPROVAL_TIME_INVALID");
 if(ledger.usedApprovalIds.includes(approval.id)||ledger.executedDraftIds.includes(draft.id))fail("REPLAY_BLOCKED");
 if(ledger.unknownDraftIds.includes(draft.id))fail("UNKNOWN_RESULT_RECONCILE_FIRST");
 return {status:"PREFLIGHT_MATCH_ONLY",draftId:draft.id,approvalId:approval.id,tenantId:draft.tenantId,evidenceRefs:[draft.evidenceId,approval.evidenceId,identity.evidenceId,ledger.evidenceId],requiresAtomicClaim:true,postingAllowed:false,sendAllowed:false};
}

function testOfficeApproval(){
 const d={id:"D1",tenantId:"SYNTHETIC-A",operation:"LUCA_VOUCHER_IMPORT",period:"2026-12",payloadDigest:"a".repeat(64),amountKurus:"10010",evidenceId:"D-E"};
 const base=()=>({draft:{...d},approval:{id:"A1",draftId:d.id,tenantId:d.tenantId,operation:d.operation,period:d.period,payloadDigest:d.payloadDigest,amountKurus:d.amountKurus,decision:"APPROVE",authorityVerified:true,ownerId:"TEST-OWNER",evidenceId:"A-E",approvedAt:1000,expiresAt:3000},identity:{tenantId:d.tenantId,independentlyVerified:true,evidenceId:"I-E"},now:2000,ledger:{complete:true,evidenceId:"L-E",usedApprovalIds:[],executedDraftIds:[],unknownDraftIds:[]}});
 const results=[];function test(n,f){try{results.push({name:n,pass:f()===true})}catch(e){results.push({name:n,pass:false,error:String(e)})}}
 function reject(n,mut,code){test(n,()=>{const x=base();mut(x);try{checkOfficeApproval(x);return false}catch(e){return e.message===code}})}
 test("exact match only no execution",()=>{const r=checkOfficeApproval(base());return r.requiresAtomicClaim&&!r.postingAllowed&&!r.sendAllowed});
 reject("wrong tenant",x=>x.approval.tenantId="B","APPROVAL_SCOPE_MISMATCH");
 reject("wrong amount",x=>x.approval.amountKurus="10011","APPROVAL_SCOPE_MISMATCH");
 reject("changed payload",x=>x.draft.payloadDigest="b".repeat(64),"APPROVAL_SCOPE_MISMATCH");
 reject("wrong period",x=>x.approval.period="2026-11","APPROVAL_SCOPE_MISMATCH");
 reject("wrong operation",x=>x.approval.operation="OFFICE_REPLY","APPROVAL_SCOPE_MISMATCH");
 reject("wrong draft",x=>x.approval.draftId="D2","APPROVAL_SCOPE_MISMATCH");
 reject("expired",x=>x.approval.expiresAt=2000,"APPROVAL_TIME_INVALID");
 reject("future approval",x=>x.approval.approvedAt=2001,"APPROVAL_TIME_INVALID");
 reject("unverified authority",x=>x.approval.authorityVerified=false,"APPROVAL_UNVERIFIED");
 reject("denied",x=>x.approval.decision="DENY","APPROVAL_UNVERIFIED");
 reject("unverified identity",x=>x.identity.independentlyVerified=false,"IDENTITY_UNVERIFIED");
 reject("incomplete ledger",x=>x.ledger.complete=false,"LEDGER_UNVERIFIED");
 reject("approval replay",x=>x.ledger.usedApprovalIds=["A1"],"REPLAY_BLOCKED");
 reject("draft replay",x=>x.ledger.executedDraftIds=["D1"],"REPLAY_BLOCKED");
 reject("unknown prior result",x=>x.ledger.unknownDraftIds=["D1"],"UNKNOWN_RESULT_RECONCILE_FIRST");
 reject("declaration submission not supported",x=>x.draft.operation="SUBMIT_DECLARATION","INVALID_DRAFT");
 return results;
}
export {checkOfficeApproval,testOfficeApproval};
