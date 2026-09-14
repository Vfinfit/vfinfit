# VFinFit support desk integration guide

The production portal handles support and callback requests through its protected backend. The optional n8n workflow in `docs/n8n_support_desk_workflow.json` can relay a support ticket to OpenAI and WhatsApp when a separate support-desk deployment is required.

## Required n8n environment variables

Configure these in the n8n host or secret manager. Never paste credentials into workflow JSON or node fields.

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Creates the short support-ticket summary |
| `WHATSAPP_ACCESS_TOKEN` | Authenticates the Meta Cloud API request |
| `WHATSAPP_PHONE_NUMBER_ID` | Selects the approved WhatsApp sender |
| `WHATSAPP_ADMIN_NUMBER` | Receives the alert in international format without `+` |

The workflow reads values with n8n expressions such as `{{ $env.OPENAI_API_KEY }}`. Import the workflow only after all four variables are present.

## Webhook payload

Send a `POST` request to the active n8n `support-ticket` webhook:

```json
{
  "ticketId": "TKT-2026-8942",
  "createdAt": "2026-09-14T10:00:00.000Z",
  "employeeName": "Example Employee",
  "whatsappNumber": "+91 90000 00000",
  "employeeRole": "EMPLOYEE",
  "requestCategory": "TECHNICAL_SUPPORT",
  "priority": "HIGH",
  "roleCustomization": "Optional request details",
  "issueDescription": "A clear description of the problem",
  "status": "SUBMITTED"
}
```

Do not expose this webhook directly from a browser. Route requests through an authenticated backend, validate every field, apply a rate limit, and keep the production webhook URL private.

## Production checklist

1. Import `docs/n8n_support_desk_workflow.json`.
2. configure the four environment variables on the n8n host.
3. Add an authentication check to the webhook for the calling backend.
4. Activate the workflow and send a non-sensitive test ticket.
5. Confirm that the OpenAI node succeeds and the approved WhatsApp sender delivers the alert.
6. Review n8n execution logs and confirm that headers and credentials are redacted.

WhatsApp delivery also depends on the Meta system user having the required WABA tasks and on the message type or template being approved.
