# WA-AKG notification configuration

The notification worker sends email and WA-AKG independently. Configure these server-side environment variables on the Vercel project running the FinFit API:

```text
WA_AKG_BASE_URL=https://<your-wa-akg-host>
WA_AKG_SESSION_ID=<connected-wa-akg-session-id>
WA_AKG_API_KEY=<wa-akg-user-api-key>
```

WA-AKG uses `POST /api/messages/{sessionId}/{jid}/send`, the `X-API-Key` header, and this JSON body:

```json
{"message":{"text":"..."}}
```

The worker normalizes Indian 10-digit numbers to `91XXXXXXXXXX`, reports provider acceptance separately from email, and never blocks email delivery when WA-AKG is unavailable or not configured.
