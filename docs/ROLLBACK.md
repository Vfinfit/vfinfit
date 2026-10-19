# vFINFIT Production Rollback & Incident Response Runbook

**Document Version:** 1.0.0  
**Effective Date:** October 19, 2026  
**Audience:** Site Reliability Engineers, DevOps, Lead Engineers  
**Guiding Principle:** **Zero Data Loss & Expand/Contract Migration Strategy**

---

## 1. Rollback Decision Triggers (P0 Severity)

Trigger emergency rollback if any of the following occur post-deployment:
1. **Critical Authentication Failure:** Error rate on `/api/auth/login` exceeds 2% or valid sessions are systematically rejected.
2. **Financial / Payment Failure:** Cashfree order generation or webhook reconciliation fails closed with widespread payment drop-offs (> 1%).
3. **Database Corruption / Lock Contention:** Postgres connection pool exhaustion or unhandled lock contention in `finalizePayment` or `portal_issue_invoice`.
4. **Data Leakage / Security Incident:** Unauthenticated access or unauthorized cross-client data exposure.

---

## 2. Component Rollback Runbooks

### A. Application Rollback (Backend & AI Agent)
1. **Vercel / Node Deployment Instant Reversion:**
   ```bash
   # Revert to last certified deployment alias
   vercel alias set dpl_<previous_certified_hash> vfinfit.com
   ```
2. **Containerized Backend Rollback:**
   ```bash
   # Redeploy previous stable Docker image tag
   kubectl set image deployment/vfinfit-backend api=vfinfit-backend:v1.0.4-certified
   kubectl rollout status deployment/vfinfit-backend
   ```

### B. Database Migration Rollback Strategy
> [!CAUTION]
> **Never run destructive SQL (`DROP TABLE`, `DROP COLUMN`) during an emergency rollback.**
> All vFINFIT database migrations follow an **Expand/Contract** design:
> 1. *Expand Phase:* New columns, tables, or RPCs are added as nullable or additive. Old columns remain readable.
> 2. *Contract Phase:* Obsolete structures are removed only after the subsequent release has operated successfully in production for $\ge$ 14 days.

If a migration must be reverted:
1. Do NOT run `prisma migrate reset`.
2. Apply the backwards-compatible compensation script:
   ```bash
   psql "$DATABASE_URL" -f prisma/migrations/compensation/revert_patch.sql
   ```
3. Re-verify database triggers and sequences:
   ```sql
   SELECT last_value FROM public.billing_number_seq;
   ```

### C. Cashfree Payment Configuration Rollback
If Cashfree returns elevated error rates or connectivity issues:
1. Check Cashfree API status: `https://status.cashfree.com`
2. Temporarily switch environment back to standby gateway or toggle offline bank transfer / UPI fallback:
   ```bash
   # In deployment environment configuration
   CASHFREE_ENABLED="false"
   ```
3. The platform immediately displays: *"Online payment is temporarily undergoing maintenance. Please use Direct Bank Transfer / UPI or contact support."* without crashing.

### D. Transactional Email Outbox Rollback
If Resend API experiences an upstream outage or rate limit:
1. The persistent PostgreSQL outbox (`public.portal_email_outbox`) automatically queues all transactional events.
2. The outbox worker pauses with exponential backoff without dropping notifications.
3. Once Resend restores service or an alternative SMTP gateway is configured, workers resume draining the persistent queue with provider idempotency keys (`prov_idemp_*`).

---

## 3. Post-Incident Review & Evidence Collection

Following any rollback execution:
1. Freeze application logs: `vercel logs vfinfit.com --output incident_raw.log`
2. Query error log summaries from PostgreSQL audit events:
   ```sql
   SELECT * FROM public.portal_audit_events 
   WHERE timestamp > NOW() - INTERVAL '2 hours' 
   ORDER BY timestamp DESC;
   ```
3. File a Post-Mortem within 24 hours documenting root cause, remediation steps, and prevention measures.
