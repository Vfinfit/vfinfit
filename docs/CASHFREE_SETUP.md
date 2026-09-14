# Cashfree invoice checkout

The client portal creates orders on the server from the outstanding invoice balance. The browser receives only Cashfree's payment session ID. A payment becomes final only after the backend verifies a `PAID` order or a signed success webhook, then it creates the canonical VFinFit receipt and queues its email.

Required server-only environment variables:

```text
CASHFREE_ENABLED=true
CASHFREE_ENV=sandbox
CASHFREE_APP_ID=replace-in-deployment-settings
CASHFREE_SECRET_KEY=replace-in-deployment-settings
WEBSITE_URL=https://www.vfinfit.com
```

Use `sandbox` until checkout, return handling, receipt generation, and webhook delivery pass. Configure the Cashfree webhook URL as `https://www.vfinfit.com/api/webhooks/cashfree`. Enable payment success, failed, and user-dropped events. Whitelist `www.vfinfit.com` in Cashfree and switch both the credentials and `CASHFREE_ENV` to production together.

Never place Cashfree credentials in website source, browser environment variables, Git, support tickets, or chat messages. Rotate any credential exposed through those channels before deployment.
