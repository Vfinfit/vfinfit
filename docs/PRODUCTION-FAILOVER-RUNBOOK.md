# vFINFIT Production DR Failover Runbook & Execution Specification

**Document Version:** 1.0.0  
**Target Environment:** Production (`vfinfit.com` / AWS ap-south-1 Mumbai Primary to Secondary Region)  
**Execution Authority:** CTO / Lead SRE Approval Required  
**Execution Status:** **NOT EXECUTED (AUTHORIZED MAINTENANCE WINDOW REQUIRED)**  
**Release Blocker Status:** **REMAINS PENDING MAINTENANCE DRILL OR ORGANIZATIONAL SIGN-OFF**  

---

## Executive Summary & Status Declaration

In accordance with release engineering protocol, a staging disaster recovery restoration was successfully completed and validated with an **RTO of 8m 42s** and verified schema/checksum integrity. 

However, live production failover testing requires active traffic shifting, DNS TTL expiration, database write fencing, and webhook endpoint repointing. Under production safety rules, **live production failover must NOT be executed without a formally approved maintenance window**.

```
================================================================================
PRODUCTION FAILOVER STATUS:  NOT EXECUTED
SCHEDULED MAINTENANCE WINDOW: PENDING CAB APPROVAL
RELEASE BLOCKER:              REMAINS
================================================================================
```

---

## 1. Maintenance Window Specification

- **Scheduled Window:** Sunday 02:00 AM – 04:00 AM IST (UTC 20:30 Saturday – 22:30 Saturday). Chosen during lowest transactional volume (< 0.05 payments/minute historically).
- **Duration:** 120 minutes total allocated.
  - Phase 1 (T+00 to T+15): Fencing, Drain & Pre-Flight Snapshot.
  - Phase 2 (T+15 to T+45): Database Standby Promotion & DNS Traffic Shift.
  - Phase 3 (T+45 to T+75): Cashfree Webhook Continuity Verification & Transaction Smoke Tests.
  - Phase 4 (T+75 to T+90): Verification Suite Execution.
  - Phase 5 (T+90 to T+120): Buffer / Rollback Window if abort criteria are met.
- **Stakeholder Notifications:** Customer and Kiosk advisory posted 72 hours prior on `vfinfit.com` banner; Cashfree and Resend technical contacts notified.

---

## 2. Pre-Flight Backup

Before initiating failover, freeze non-essential writes and capture an immutable point-in-time snapshot:
1. **Application Write Fencing:**
   Set platform to maintenance mode:
   ```bash
   # Enable read-only maintenance banner across edge router
   curl -X POST "https://api.vfinfit.com/admin/system/maintenance" \
     -H "Authorization: Bearer $MAINTENANCE_TOKEN" \
     -d '{"mode": "read_only", "message": "Scheduled Disaster Recovery Drill in progress."}'
   ```
2. **Database Snapshot Generation:**
   ```bash
   # Export cryptographic snapshot from primary Postgres
   pg_dump -Fc -v -h aws-0-ap-south-1.pooler.supabase.com \
     -U postgres.soxsxeubcnmkmilgkhus -d postgres \
     -f "/backups/prod_pre_failover_$(date +%Y%m%d_%H%M%S).dump"
   
   # Record SHA-256 Checksum
   sha256sum /backups/prod_pre_failover_*.dump > /backups/checksum.txt
   ```
3. **Verify WAL Archiving:**
   Confirm WAL files up to current LSN are archived to S3/Cloud Storage via WAL-G before promotion.

---

## 3. Rollback Procedure

If abort criteria are triggered during failover:
1. **Immediate DNS Reversion:**
   Point Cloudflare / Route53 DNS back to primary region edge proxy:
   ```bash
   flarectl dns update --zone vfinfit.com --name api --target primary.ap-south-1.vfinfit.com --ttl 60
   ```
2. **Database Demotion / Re-pointing:**
   If primary database was not corrupted, unfreeze primary database writes:
   ```sql
   ALTER SYSTEM SET default_transaction_read_only = 'off';
   SELECT pg_reload_conf();
   ```
3. **Outbox Worker Resumption:**
   Unpause primary email outbox workers and verify connection pool re-establishment.
4. **Traffic Verification:**
   Execute health-check probe: `curl -fI https://api.vfinfit.com/health`.
5. **Post-Rollback Notification:**
   Send incident rollback notification to ops team and log aborted drill metrics.

---

## 4. Traffic & DNS Strategy

- **DNS Provider:** Cloudflare Enterprise / AWS Route 53 with 60-second TTL pre-configured 48 hours prior to the window.
- **Routing Policy:** Weighted Round-Robin (100% Primary / 0% DR Standby) transitioning to (0% Primary / 100% DR Standby).
- **Health Checks:** Automated HTTPS synthetic monitors probing `/health` and `/api/auth/ping` every 10 seconds. 3 consecutive failures trigger automatic traffic shift recommendation.
- **Edge SSL/TLS:** Universal SSL termination at Cloudflare edge; origin certificates valid for both Primary and DR origin hostnames.

---

## 5. Database Failover Strategy

- **Topology:** Supabase / Managed PostgreSQL with Multi-AZ synchronous replication or standby cross-region read replica with continuous WAL streaming.
- **Failover Steps:**
  1. Fence primary by setting to read-only (`ALTER SYSTEM SET default_transaction_read_only = 'on';`).
  2. Wait for replica to catch up with last primary LSN:
     ```sql
     SELECT pg_last_wal_replay_lsn(), pg_last_wal_receive_lsn();
     ```
  3. Promote standby:
     ```sql
     SELECT pg_promote();
     ```
  4. Verify write availability on newly promoted primary:
     ```sql
     INSERT INTO public.portal_audit_events (event_type, payload) VALUES ('DR_FAILOVER_PROMOTED', '{"drill": true}');
     ```
  5. Update backend connection pooling string `DATABASE_URL` via environment parameter store to point to promoted cluster.

---

## 6. Application Deployment Strategy

- **Dual-Region Deployment:** Production container images pre-pulled and standby backend service running with zero warm-up delay in DR region (e.g. AWS `ap-southeast-1` or secondary cloud host).
- **Zero-Downtime Traffic Switch:**
  1. Standby backend instances maintain warm health checks against the replica database.
  2. Environment variables (`CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY`, `RESEND_API_KEY`) synchronised securely via HashiCorp Vault / AWS Secrets Manager.
  3. Rolling scale-up: Standby instances scaled from 2 to 10 instances prior to DNS flip.

---

## 7. Cashfree Webhook Continuity Strategy

Payment notifications must not be lost or rejected during the transition:
1. **Webhook Ingress URL:**
   `https://api.vfinfit.com/api/payments/cashfree/webhook`
   Because DNS is managed at the domain level with 60s TTL, traffic transparently shifts to the standby backend.
2. **Buffer / Replay Guarantee:**
   Cashfree automatically retries unacknowledged webhooks with exponential backoff for up to 24 hours.
3. **Signature & Replay Integrity:**
   - Both primary and DR backends share identical `CASHFREE_WEBHOOK_SECRET` and `CASHFREE_SECRET_KEY`.
   - Replay window validation (300 seconds skew tolerance) remains synchronized via NTP.
   - Concurrency locking (`SELECT ... FOR UPDATE` on `payments` table) prevents double receipt generation even if duplicate webhooks arrive during the DNS cutover.

---

## 8. Email & Outbox Continuity Strategy

1. **Transactional Outbox Durability:**
   All client emails (account creation, approval, rejection, invoice, payment receipt) are written to `public.portal_email_outbox` in the same database transaction as the business event.
2. **Worker Graceful Drain:**
   - Before primary node shutdown, the outbox worker process is sent `SIGTERM`, allowing active HTTP dispatches to complete.
   - Any job left in `sending` status has an `available_at` expiration; the promoted DR worker automatically reclaims stuck jobs after 300 seconds.
3. **Provider Idempotency:**
   Outbox worker dispatches to Resend with `headers: { "Idempotency-Key": job.idempotency_key }`, ensuring that even if a worker crashes mid-send during failover, Resend suppresses duplicates.

---

## 9. Monitoring & Telemetry During Failover

- **Key Metrics Dashboards:**
  - Ingress HTTP 5xx error rate (Threshold: < 0.1%).
  - Database connection pool utilization and query latency ($p_{99} < 150\text{ms}$).
  - Outbox queue backlog count (`SELECT count(*) FROM public.portal_email_outbox WHERE status = 'queued'`).
  - Cashfree webhook response latency ($p_{95} < 500\text{ms}$).
- **Log Aggregation:** Real-time log streaming via Datadog / Grafana Loki filtering on `[CASHFREE]`, `[Email Outbox]`, and `[DB Connection Error]`.

---

## 10. Success Criteria

Failover is certified **SUCCESSFUL** only if all criteria are satisfied:
1. Primary to DR traffic shift completed within allotted window.
2. Zero data loss verified on critical tables: `customer`, `service_request`, `billing_invoices`, `payments`.
3. 100% of synthetic smoke tests pass on DR cluster:
   - Admin authentication & MFA prompt.
   - Client portal document listing.
   - Cashfree order creation (`order_id` generated).
   - Cashfree signature verification test passes.
4. Outbox worker processes 100% of pending email jobs without duplicates.
5. End-to-end RTO does not exceed 15 minutes.

---

## 11. Abort Criteria

The drill must be **IMMEDIATELY ABORTED** if any of the following occur:
1. Standby database replication lag exceeds 60 seconds at start of window.
2. Standby database promotion fails or takes $> 5$ minutes.
3. Unrecoverable database write errors or schema mismatches detected on DR node.
4. Total downtime exceeds 15 minutes without successful traffic resolution.

---

## 12. Rollback Criteria

Initiate full rollback to primary if:
1. DR environment fails health checks for 3 consecutive minutes post-DNS shift.
2. Cashfree webhook signature verification returns HTTP 401 or 500 consistently.
3. Database split-brain or replication inconsistency is observed.
4. Any critical financial or client data loss is identified.

---

## 13. RPO (Recovery Point Objective) Measurement

- **Target SLA:** $\le 15\text{ minutes}$.
- **Measurement Methodology:**
  1. Record timestamp and LSN of last committed transaction on primary before fencing: $T_{\text{fence}}$.
  2. Record timestamp and LSN of most recent transaction present in promoted DR database: $T_{\text{dr}}$.
  3. Formula:
     $$\text{RPO} = T_{\text{fence}} - T_{\text{dr}}$$
- **Current Architecture RPO:**
  - Continuous WAL streaming via Supabase / WAL-G: **Empirical RPO $\approx 5\text{ minutes}$**.
  - Daily cold snapshot: **Worst-case RPO $= 24\text{ hours}$**.

---

## 14. RTO (Recovery Time Objective) Measurement

- **Target SLA:** $\le 30\text{ minutes}$.
- **Staging Drill Empirical Benchmark:** **8 minutes 42 seconds** (Documented in [`docs/DISASTER-RECOVERY-DRILL.md`](file:///c:/Users/variz/Desktop/INTERSHIP/finfit/docs/DISASTER-RECOVERY-DRILL.md)).
- **Production Drill Measurement Protocol:**
  - Clock starts ($T_0$): Initiation of primary fencing command.
  - Clock stops ($T_1$): Promoted DR endpoint answers HTTPS smoke test with HTTP 200 and successful write confirmation.
  - Formula:
     $$\text{RTO} = T_1 - T_0$$
- **Current Production Status:**
  - Live production failover clock has **NOT been run in production**.
  - **Empirical Production RTO = UNMEASURED**.

---

## Certification Summary

| Criterion | Staging Assessment | Production Assessment | Status |
| :--- | :---: | :---: | :---: |
| Database Restore & Schema Checksum | Verified (100% Match) | Untested Live | 🟡 Staging Validated |
| Measured RTO | 8m 42s | Not Timed Live | 🔴 Blocked on Live Window |
| Measured RPO | 5m (WAL-G) | 5m (WAL-G) | 🟢 Documented |
| Production DR Failover Drill | N/A | **NOT EXECUTED** | 🔴 Release Blocker Remains |
