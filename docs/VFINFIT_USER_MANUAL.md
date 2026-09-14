# VFinFit user manual

Version 1.0 - 14 September 2026

Production website: https://www.vfinfit.com/new

Secure workspace: https://www.vfinfit.com/dashboard.html

This manual explains the live VFinFit account system and the client, kiosk, employee, and administrator workspaces. It covers sign-in, email verification, OTP access, password recovery, daily work, service requests, documents, billing records, notifications, security rules, and troubleshooting. Payment gateway processing is outside the current release.

## 1. Start here

VFinFit uses one account system. The backend reads the verified account and opens the correct workspace automatically.

| Account | Workspace | Account creation | Main responsibility |
| --- | --- | --- | --- |
| Client | `/client` | Public Create account flow | Request services and access personal records |
| Kiosk operator | `/kiosk` | Administrator invitation | Help assigned clients at one branch |
| Employee | `/employee` | Administrator invitation | Process assigned applications |
| Administrator | `/admin` | Controlled administrator invitation | Manage the whole operating system |

Do not share passwords, sign-in codes, recovery links, or authenticator codes. A tab or URL cannot change your role. If you open the wrong workspace, VFinFit checks your account and sends you to the correct one.

### Quick access

1. Open `https://www.vfinfit.com/new`.
2. Clients choose Client Portal. Staff choose Dashboard Portal Login.
3. Enter the email registered for that person.
4. Use a password or choose email code access.
5. The backend opens `/client`, `/kiosk`, `/employee`, or `/admin` from the stored role.

### Common screen controls

- Refresh reloads authorized data from the backend.
- Sign out ends the managed web session and returns to the website.
- Status labels show saved workflow state, not a browser-only value.
- Error messages remain visible until the failed action is corrected or retried.
- Notifications shows portal messages. Administrators also see email and automation delivery jobs.

## 2. Account access and email workflows

### Password sign-in

1. Open the appropriate sign-in dialog.
2. Enter the registered email and password.
3. Select Sign in.
4. Wait for VFinFit to verify identity, account status, role, assignment, and ownership.
5. The correct workspace opens automatically.

If an account is suspended, disabled, archived, missing its branch or employee profile, or not linked to a client, access is refused. Contact an administrator instead of creating a second account.

### Sign in with an email code

1. Enter the registered email.
2. Choose Sign in with an email code.
3. Select Send sign-in code.
4. Open the newest VFinFit email and copy the code.
5. Return to VFinFit, enter the code, and select Verify code and sign in.

The code expires and is single-use. Request a new code if the old one has expired. OTP does not create staff accounts. Kiosk, employee, and administrator OTP access works only for an existing invited account.

### Forgot password

1. Open sign-in and select Forgot password.
2. Enter the registered email.
3. Select Send reset link.
4. Open the newest reset email and follow its link.
5. Enter the new password twice. Use at least eight characters.
6. Save the new password, then sign in again.

For privacy, the request screen gives a neutral response even when an address is not eligible. Recovery links expire and cannot be reused. Administrator accounts still require MFA after recovery.

### Email delivery checklist

- Check Inbox, Updates, and Spam.
- Use only the newest verification, OTP, or recovery email.
- Confirm the email address was typed correctly.
- Wait one minute before requesting another verification email.
- Never forward a sign-in or recovery email.
- If delivery still fails, give support the account email and approximate request time. Do not send a password or code.

### Signing out

Use Sign out when work is complete, especially on a shared kiosk computer. Closing a tab is not a substitute. Administrators can also revoke sessions for a staff or client account.

<!-- pagebreak -->

## 3. Client guide

### Create a client account

1. Open `https://www.vfinfit.com/new` and choose Client Portal.
2. Select Create account.
3. Enter full name, email, password, and optional Indian mobile number.
4. Select Create account once.
5. Keep the confirmation screen open until the email is checked.
6. Open the verification email and follow its link.
7. Return to VFinFit and sign in.

An unverified registration cannot open the client panel. The client profile is provisioned only after Supabase confirms the email. When the verified email safely matches one existing client record, VFinFit links that record. Conflicting matches are sent to administrator reconciliation.

### Correct an email during registration

If the verification address is wrong:

1. Choose Change email in the registration message.
2. Enter the correct address.
3. Select Send verification to new email.
4. If VFinFit asks you to wait, wait one minute and choose Resend verification.
5. Verify the newest address and sign in with it.

Do not create several accounts to correct a spelling mistake.

### Client navigation

| Area | What the client can do |
| --- | --- |
| Overview | See request count, payment summary, and recent requests |
| Requests | Create and track service requests; open required documents |
| Vault | Download final files delivered by VFinFit |
| Payments | See invoices, receipts, and recorded payment history |
| Notifications | Read account and application updates |
| Account | Review identity details and update permitted profile fields |

### Request a service

1. Open Overview or Requests.
2. Select Request a service.
3. Choose a service from the live catalog.
4. Add the requested note or details.
5. Submit the request.
6. Confirm that the request appears with its saved status.

The request belongs only to the signed-in client. A client cannot choose an employee, impersonate another client, approve documents, or force an internal status.

### Submit requested documents

1. Open Requests and choose Documents for the correct application.
2. Read the saved requirements for that application.
3. Complete every required text, date, number, email, phone, file, or photo field.
4. Upload only PDF, PNG, or JPEG files allowed by the screen.
5. Check the filename and application before submitting.
6. Submit once and wait for confirmation.

Files are checked against the declared file type. If a scanning provider is configured, the file must also pass that scan. A rejected or missing document remains part of the application history; upload a corrected version only to the same application.

### Track an application

The client sees the current state and reason when one is present. The normal sequence is:

| State | Meaning for the client |
| --- | --- |
| Draft | The request has started but is not submitted |
| Submitted | VFinFit has received it |
| Pending | It is waiting for internal handling |
| In review | An employee is checking it |
| Documents required | VFinFit needs a new or corrected document |
| Processing | Work is actively being completed |
| Payment pending | An invoice or confirmed payment action is required |
| Completed | Processing is finished and final delivery can be prepared |
| Delivered | Final documents are available in the vault |
| Rejected | VFinFit declined the request and recorded a reason |
| Cancelled | An authorized user cancelled it and recorded a reason |

### Use the document vault

The Vault contains final company outputs such as filings, certificates, and completed documents. Select Download beside the correct item. Downloads use short-lived authorized links. Do not share a downloaded file unless the document owner permits it.

### Invoices, payments, and receipts

The Payments area shows saved invoice and receipt records. A QR code or payment instruction does not prove payment. VFinFit records a payment only after authorized reconciliation. The payment gateway is intentionally not included in this release.

### Client daily safety

- Check the service name before uploading.
- Read the newest status reason.
- Keep contact details current.
- Use the portal vault for final files.
- Sign out from shared devices.
- Contact support if another person's information ever appears.

<!-- pagebreak -->

## 4. Kiosk operator guide

Kiosk operators use an administrator-invited `AGENT` account. Each account is linked to a saved kiosk or branch. The backend limits data to customers and applications created by or assigned to that kiosk.

### First access

1. Open Dashboard Portal Login from the website.
2. Choose Kiosk / Employee.
3. Enter the invited staff email.
4. Use the invitation flow to set a password, or use an email code.
5. Confirm that the Kiosk workspace opens.
6. Confirm the branch assignment with an administrator before entering client data.

If the branch assignment is missing, the system blocks access instead of inventing a default branch.

### Kiosk navigation

| Area | Kiosk use |
| --- | --- |
| Applications | View the branch application queue and documents |
| Customers | View and create client records for the assigned kiosk |
| Payments | View authorized payment records and billing tools |
| Billing panel | Prepare permitted invoice records for branch clients |

### Register a kiosk client

1. Open Customers.
2. Select the client creation control.
3. Enter verified name, email, and phone information.
4. Save the client once.
5. Search for the client in the kiosk customer list.

Creating a customer record does not create a login password. The client later uses Create account and verifies the same email. If several records share that email, an administrator resolves the link.

### Create an application for a client

1. Select a customer visible to the assigned kiosk.
2. Choose the required service.
3. Add accurate case notes.
4. Create and submit the application.
5. Open Applications and confirm the client, service, source, and status.

The kiosk cannot create an application for an unrelated customer by changing an identifier. The backend rechecks the branch relationship.

### Collect and submit documents

1. Open the correct application and select Documents.
2. Compare the client's files with the saved requirement version.
3. Confirm each document belongs to that client and application.
4. Upload allowed files and enter required field values.
5. Submit and retain the client originals according to VFinFit policy.

Never keep unrelated client documents in a common downloads folder. Never send one client's file through another client's application.

### Application handling limits

Kiosk operators can create assigned work and upload supporting documents. They cannot assign internal employees, grant roles, approve their own permissions, open another branch's queue, or upload final company deliverables. Status controls shown by the UI still require server permission and a valid lifecycle transition.

### Billing at a kiosk

Use only saved client and service information. Review every line item, discount, tax, and total before issuing an invoice. A scan of a QR code is not payment confirmation. Do not issue a receipt until an administrator has reconciled the payment record.

### End-of-shift checklist

1. Refresh Applications and confirm all new records appear.
2. Check for document errors and incomplete client contact details.
3. Confirm no documents remain on the shared desktop.
4. Record any cash or offline payment through the approved reconciliation process.
5. Sign out of VFinFit and the workstation.

<!-- pagebreak -->

## 5. Employee guide

Employees use an administrator-invited `EMPLOYEE` account. The employee profile stores team, skills, assignment rules, active status, and explicit permissions for document review, status updates, and final delivery.

### First access

1. Open Dashboard Portal Login.
2. Choose Kiosk / Employee.
3. Enter the invited employee email.
4. Set a password from the invitation or use an email code.
5. Confirm the Employee workspace opens.
6. If the queue is empty, ask an administrator to check the employee profile and assignments.

An inactive or incomplete employee profile cannot access operations data.

### Employee navigation

| Area | Employee use |
| --- | --- |
| Applications | Work only on assigned applications |
| Payments | View records allowed for operational work |
| Documents | Review submissions and download authorized files |
| History | Read status transitions, actors, reasons, and timestamps |
| Billing panel | Use only when the account has the required operational permission |

### Review an assigned application

1. Open Applications.
2. Confirm the client, service, current status, and assignee.
3. Open History to understand earlier decisions.
4. Open Documents and review every submitted value and file.
5. Record the appropriate review result.
6. If work can continue, update the status with a clear reason.

Never work around an assignment by copying an application ID. The API checks the assignee for every read and write.

### Request missing or corrected documents

1. Identify the exact missing, unreadable, expired, or incorrect item.
2. Change the application to Documents required if permitted.
3. Enter a reason the client or kiosk can understand.
4. Confirm the new status and history entry.
5. Re-review the corrected submission when it arrives.

Useful reasons name the document and the correction. Avoid vague text such as "wrong file".

### Update application status

1. Select the new state from the application.
2. Enter a factual reason when prompted.
3. Confirm the saved state and history entry.
4. If the transition is refused, re-read the current state and use the valid next step.

The backend controls allowed transitions. Every change stores previous state, new state, actor, reason, and time.

### Deliver final documents

Only an employee with Deliver documents permission or an administrator can deliver final files.

1. Complete the application first.
2. Open the correct application.
3. Choose final deliverable upload.
4. Add a clear document label and permitted file.
5. Submit and confirm the application changes to Delivered.
6. Confirm the file is visible in the client's vault.

If upload or storage fails, the system removes partial records. Do not create a duplicate until the first attempt has clearly failed.

### Employee daily checklist

- Work only from the assigned queue.
- Read history before changing state.
- Use specific document and status reasons.
- Never send a final file through an ordinary submitted-document field.
- Escalate billing reconciliation and account access changes to an administrator.
- Sign out at the end of the session.

<!-- pagebreak -->

## 6. Administrator guide

Administrators have the broadest authority and must use authenticator MFA. An administrator account without a verified second factor can sign in but sensitive APIs remain blocked.

### Administrator sign-in and MFA

1. Open Dashboard Portal Login and choose Admin Portal.
2. Enter the administrator email and password, or use an email code.
3. Complete the authenticator challenge.
4. Confirm the Admin workspace opens with applications, customers, payments, users, notifications, and administration tools.

Store authenticator recovery information in the approved business location. Do not share a seed or code. Another administrator can reset a broken MFA enrollment after verifying the person's identity.

### Administrator navigation

| Area | Administrator use |
| --- | --- |
| Applications | View, assign, review, and move all applications |
| Customers | Create and review customer records |
| Payments | Review billing and reconciliation records |
| Users | Invite, role-manage, suspend, archive, reset, and revoke sessions |
| Notifications | Monitor email, WhatsApp, and automation jobs; retry final failures |
| Administration | Services, kiosks, callbacks, offers, knowledge, document schemas, employee profiles, reconciliation, and audit history |

### Invite an account

1. Open Users and find Invite an account.
2. Enter full name, unique email, optional phone, and role.
3. For an Agent, enter kiosk city and branch address.
4. For an Employee, enter team, skills, and permissions.
5. For an Administrator, verify that high-trust access is authorized.
6. Select Send invitation.
7. Confirm the user and assignment appear after acceptance.

The invite operation rolls back partial account data if assignment creation fails. Do not use public client signup for staff.

### Manage account roles and status

- ACTIVE accounts can sign in when their role profile is complete.
- SUSPENDED or DISABLED accounts are blocked.
- ARCHIVED accounts retain history but cannot sign in.
- Role changes are audited.
- The system refuses to remove or disable the final active administrator.

Use Reset password to send recovery. Use Revoke sessions after suspected compromise, role reduction, termination, or a lost device. Use Reset MFA only after identity verification. Archive instead of deleting operational history.

### Assign employees

1. Open Applications.
2. Find the request.
3. Choose an active employee in Assign employee.
4. Confirm the assignee is shown.
5. Ask the employee to refresh their queue.

Review team, skills, permissions, and active status under Employee assignments and permissions.

### Manage services and prices

1. Open Administration, then Services.
2. Add or update name, description, category, base price, and display order.
3. Enable only services ready for clients.
4. Archive a service to stop new selection without deleting history.

Issued invoice snapshots do not change when a catalog price changes.

### Manage document requirements

1. Open Document requirements.
2. Select a service.
3. Add each required document and its fields.
4. Choose field type and Required where appropriate.
5. Save a new requirement version.

Existing applications keep their saved requirement version unless VFinFit deliberately migrates them.

### Reconcile a verified client account

1. Open Account reconciliation.
2. Review the verified email and candidate client records.
3. Confirm ownership outside the system if the match is ambiguous.
4. Select the correct customer.
5. Link the account.

Never choose a record only because the names look similar. The verified email is evidence, not automatic proof when several records conflict.

### Handle callbacks

Callback requests are saved in VFinFit first. The system then attempts configured downstream channels such as Google Sheets and WhatsApp. Update callback state to Pending, Contacted, or Closed. The database is the source of truth if a downstream provider is unavailable.

### Monitor notifications

Email activity shows queued, sending, accepted, delivered, bounced, pending, and failed jobs as available. Automation activity shows sheet, workflow, and WhatsApp attempts. Review the last error before retrying. Retry only final failed jobs; pending jobs already use controlled backoff.

For Meta WhatsApp, the token's system user must have both `MANAGE` and `DEVELOP` tasks on the selected WhatsApp Business Account. Template messages also require an approved template.

### Audit activity

Use Audit activity to review actor, resource, target, time, and before/after values. Investigate unexplained account, role, assignment, status, billing, and reconciliation events promptly.

### Use the administrator assistant

The administrator assistant prepares structured proposals from approved commands. It does not invent missing client details or record identifiers. Supported requests include creating a client, preparing an invoice send, preparing a receipt send, and showing pending documents.

1. Open the administrator assistant.
2. Enter one clear request with the required name, email, application ID, or invoice ID.
3. Review the proposed action and every parameter.
4. Correct missing or incorrect information.
5. Confirm through the normal administrator workflow.

If the AI provider is unavailable, VFinFit uses the same restricted command parser. The assistant cannot bypass MFA, role checks, assignments, billing rules, or audit logging.

### Connect the document browser extension

Kiosk, employee, and administrator accounts can create a short connection code for the VFinFit document extension.

1. Install the unpacked extension from `ai-agent/server/extension` in an approved Chrome or Opera browser.
2. Sign in to the staff workspace.
3. In Browser extension, select Create extension connection code.
4. Open the extension, choose the production VFinFit origin, and paste the code.
5. Select Connect, then choose an authorized application.
6. Inspect or download submitted documents. Authorized employees and administrators can deliver a final file after the application is Completed.
7. Disconnect when finished.

The code expires after 15 minutes, is tied to the current server session and role, and stops working when the user signs out, sessions are revoked, the role changes, or the account is disabled. The extension accepts only its narrow document endpoints.

<!-- pagebreak -->

## 7. Shared application workflow

The normal end-to-end workflow is:

1. A client creates and verifies an account, or a kiosk creates an offline client record.
2. The client or assigned kiosk creates a service application.
3. Required fields and submitted documents are added.
4. An administrator assigns an employee.
5. The employee reviews the application and records reasons for changes.
6. Missing items move the case to Documents required.
7. Valid work moves through In review and Processing.
8. Billing records are prepared when required.
9. Authorized reconciliation confirms a payment and permits a receipt.
10. The employee or administrator completes the application.
11. An authorized employee or administrator uploads final deliverables.
12. The application becomes Delivered and the client downloads files from Vault.

### Ownership and assignment rules

| Action | Client | Kiosk | Employee | Administrator |
| --- | --- | --- | --- | --- |
| Public signup | Own account | No | No | No |
| Create customer record | No | Assigned branch | No | Yes |
| Create service request | Own account | Assigned client | No | Yes |
| View request | Own | Assigned branch | Assigned employee | All |
| Submit supporting document | Own | Assigned branch | As operationally permitted | Yes |
| Change processing status | Limited lifecycle actions | Limited | With permission | Yes |
| Assign employee | No | No | No | Yes |
| Deliver final file | No | No | With permission | Yes |
| Manage users and roles | No | No | No | Yes with MFA |
| Reconcile payment | No | No | No | Yes with MFA |

## 8. Billing and notification rules

### Billing records

- Currency values are stored in integer minor units.
- Invoice line items, discount, tax, and totals are saved snapshots.
- Receipts require authorized reconciliation.
- Refunds reduce net collections.
- Failed or cancelled attempts do not count as collected funds.
- Payment gateway processing is not part of this release.

### Delivery channels

- Auth email: verification, OTP, recovery, and invitations through Supabase Auth and SMTP.
- Transactional email: welcome, request, invoice, receipt, and status events through the durable email outbox.
- Portal inbox: saved notices visible to the authenticated account.
- Google Sheet or workflow: downstream callback relay after the database capture.
- WhatsApp: approved template delivery through the durable delivery outbox.

Provider acceptance is logged separately from the business event. A saved application or callback remains valid even when a notification provider is temporarily unavailable.

## 9. Troubleshooting

| Symptom | What to do |
| --- | --- |
| Wrong workspace opens | Sign out, confirm the invited email, then ask admin to check the stored role |
| Account setup incomplete | Admin checks client link, kiosk assignment, or employee profile |
| Verification email missing | Check spam, wait one minute, resend, or change the pending email |
| Email code rejected | Use the newest code and request another if expired |
| Recovery link expired | Start Forgot password again |
| Admin sees MFA required | Complete authenticator verification; another admin resets enrollment only if needed |
| No applications shown | Refresh, then check kiosk or employee assignment |
| File rejected | Use PDF, PNG, or JPEG and confirm the content matches the extension |
| Status change refused | Refresh and use a valid next state with a reason |
| Final file cannot upload | Complete the application first and verify Deliver documents permission |
| Receipt unavailable | Confirm the invoice and authorized reconciliation record |
| Notification pending | Allow retry backoff; admin checks provider configuration and template status |
| Unexpected data appears | Stop work, sign out, and report the record and time to an administrator |

### Information to include in a support report

- Your account email and role.
- The page and action used.
- Application, invoice, or callback reference if visible.
- Approximate date and time.
- Exact error text without passwords, OTPs, tokens, or private document contents.

## 10. Security and operating standards

1. One person uses one named account.
2. Staff accounts are invited; they are never created through public signup.
3. Administrators use MFA for sensitive work.
4. Shared devices are signed out after every session.
5. Access follows client ownership, kiosk branch, employee assignment, and explicit permission.
6. Final deliverables go to the client vault.
7. Payment records require reconciliation; QR display alone is not confirmation.
8. Account suspension and archive preserve audit history.
9. Provider failures are reviewed in Notifications and retried through the queue.
10. Passwords, email codes, recovery links, service keys, and provider tokens never appear in tickets or chat messages.

## 11. Role checklists

### Client

- Verify email once.
- Use Requests for applications and Vault for final files.
- Read status reasons and notifications.
- Confirm invoice details before making an offline payment.
- Sign out on shared devices.

### Kiosk operator

- Confirm branch and client before every action.
- Create records only for the assigned kiosk.
- Keep client files separated.
- Escalate payment reconciliation and final delivery.
- Clear local files and sign out at shift end.

### Employee

- Work only on assigned cases.
- Review history and requirements.
- Record specific reasons.
- Deliver final files only after completion and with permission.
- Escalate account and reconciliation work to an administrator.

### Administrator

- Complete MFA.
- Verify every invitation, role, assignment, and reconciliation.
- Keep at least two controlled active administrators when practical.
- Monitor notification failures and audit events.
- Archive access while preserving operational records.

## 12. Release boundary

This manual describes the connected non-payment-gateway VFinFit system released on 14 September 2026. Website, account creation, email verification, password login, email OTP, password recovery, client portal, kiosk workspace, employee workspace, administrator panel, service applications, document handling, client vault, billing records, notification queues, callback capture, Google Sheet relay, and role-based access are included.

The payment gateway is intentionally excluded. Meta must approve templates and grant the sending system user the `DEVELOP` WABA task before WhatsApp template jobs can be delivered. Until then, those jobs remain visible to administrators and retry safely.
