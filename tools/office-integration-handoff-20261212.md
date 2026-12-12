# ALKAM office integration — handoff 2026-12-12
Status: isolated offline prototypes, not deployed. No real taxpayer records or messages used; no financial postings or new subscriptions. Do not auto-merge.

## Existing infrastructure to reuse
At inspected revision 47ebab5a64fb1793c9b86ac210efdefb61cfa8fb:
- functions/api/istasyon.js uses istasyon_mukellefler, istasyon_cari_ozet and istasyon_cari_hareketleri; detail lookup uses taxpayer title. Replace title-as-key only after stable IDs, duplicate audit and verified crosswalk. Do not expose VKN/TCKN or office content to public pages/logs.
- migrations/0004_universal_connector_fabric.sql defines connector_registry and canonical_events. Reuse these and their evidence references.
- functions/shared/retail-sales-protocol.js uses approval_queue and idempotency_key. Reuse existing queue after verifying live schema and permissions.

## Offline test evidence
- LUCA: https://github.com/ercanalayli/aperion-vps/tree/feature/luca-offline-preflight-20261212 (28)
- HATTAT: tools/hattat-offline-preflight.mjs (15)
- Office receipt: https://github.com/ercanalayli/aperion-vps/tree/feature/office-receipt-audit-20261212 (14)
- Office identity: tools/office-identity-preflight.mjs (17)
- Office approval: tools/office-approval-preflight.mjs (17)
91/91 synthetic assertions across separate JS runs, not integration or VPS tests. Each code file read back after commit. No main branch changes by these commits.

## Live acceptance gates
1. Verify current schemas, permissions, tenant identities, authority, evidence freshness and stable source/account/external-ID links to existing taxpayer master. Block ambiguity. Tax ID syntax alone is not official verification.
2. Authorized operator signs into LUCA/HATTAT manually; read only first. Verify taxpayer, period, current Excel template, full account plan, source counts/pagination and comparable totals. No verification bypass.
3. WhatsApp: authorized office scope only. No personal collection, media access or outgoing messages without permission. Independently verify persisted event IDs and payload digest; no HTTP 200/count-only success. Durable atomic outbox required.
4. Bind proposed action to verified canonical digest, tenant, period, operation, amount. Genuine authenticated owner approval, not untrusted flags or message text. Atomically claim and consume once; unknown result requires reconciliation, not blind retry. No declaration submission.
5. Accounting is interactive review, not a verified programmable API. Claude is the selected central brain; deterministic checks need no model call. No extra subscription or autonomous external AI calls assumed.
6. Integrate existing cockpit after read-only tests; separate approval for production rollout. VPS main is automatically pulled, so keep feature branches isolated until acceptance.

No live runtime change or 24/7 availability proof.