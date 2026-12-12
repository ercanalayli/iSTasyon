# ALKAM live read-only audit · 2026-12-12 18:03 TRT
Source: existing Supabase ErpaltH iSTasyon; project status ACTIVE_HEALTHY. Only metadata and aggregate SELECT queries, no row-level personal details, no writes.

| Metric | Observed |
|---|---:|
| istasyon_mukellefler rows | 81 |
| Blank/null TCKN/VKN | 31 |
| Nonblank IDs with non-10/11-digit format | 0 |
| Duplicate nonblank tax ID groups (trimmed) | 0 |
| Duplicate nonempty normalized title groups | 0 |
| istasyon_cari_hareketleri rows | 3924 |
| Movement rows without normalized exact title in master | 229 |
| Distinct unmatched normalized titles | 4 |
| Unmatched rows exactly matching ek_unvan | 0 |
| Empty unmatched title rows | 0 |
| aperion_hattat_ham rows | 948 |
| Last Hattat raw timestamp (TRT) | 2026-11-26 11:19:13 |
| aperion_hattat_belge rows | 12 |
| finance_calendar_items rows with source_type='hattat_pdf' | 0 |
| Last aperion_vps_nabiz timestamp (TRT) | 2026-11-26 11:33:20 |

Method: lower(btrim(unvan)) = lower(btrim(mukellef)); alternate title tested only as exact normalized ek_unvan. Missing tax uses nullif(btrim(tckn_vkn),''). Format is syntax only, not official identity verification. Raw Hattat row count is not document or obligation count. Zero Hattat-tagged calendar rows does not exclude other source labels. Old timestamps indicate stale evidence in these specific tables, not proof VPS or Hattat is offline. No LUCA account login or live posting was tested.

Priority: reconcile four unmatched title groups and missing identity data against authoritative Hattat/LUCA master; no automatic mapping. Independently verify actual VPS/collector health and source freshness before making any live-status claims. Do not import Hattat historical entries until scope, identity and duplicate history are checked. Reuse existing master/queue; no new live schema or production deploy. No names or identifiers in this handoff.