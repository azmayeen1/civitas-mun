# GISMUN 2026 staff dashboard

This is the private Google Apps Script staff dashboard. Staff authenticate with their own Google accounts; the app never asks for or stores their Google passwords. An Owner adds each Secretariat member's Google email and role to the protected `Admins` sheet. The site-content editor is available to Owner and Staff and writes public content to the `Site Content` sheet. No sample delegate rows are included.

## Files

- `Code.gs` — server endpoints, Google-account allowlist checks, role enforcement, Sheets access, audit logging, email, QR-token creation and form import.
- `Index.html` — dashboard layout.
- `Styles.html` — responsive light/dark styling.
- `Client.html` — browser interactions, camera scanner and local QR rendering.

The browser files contain no allowlist, student records, spreadsheet ID, form ID or email recipient list. Authorized screens receive only the fields needed for that role from Apps Script.

## Spreadsheet setup

Create a new Google Spreadsheet owned by the account that will run the app. Add these eight tabs and put the exact headers below in row 1. Keep the spreadsheet private to the executing account; dashboard admins use the web app, not direct sheet access.

| Tab | Row 1 headers |
|---|---|
| `Admins` | `Email` · `Name` · `Role` · `Active` |
| `Site Content` | `Key` · `JSON` |
| `Registrations` | `Record ID` · `Source Response ID` · `Submitted At` · `Full Name` · `Grade` · `Section` · `Student ID` · `School Email` · `Contact Number` · `Preferred Committee` · `Previous MUN Experience` · `Payment Status` · `Payment Note` · `Payment Screenshot URL` · `Allocation Committee` · `Country/Portfolio` · `QR Token` · `Day 1 Check-in` · `Day 2 Check-in` · `Day 3 Check-in` |
| `Committees` | `Committee` · `Capacity` · `Active` |
| `Settings` | `Key` · `Value` · `Description` |
| `Email Templates` | `Template Key` · `Subject` · `Body` · `Active` |
| `Audit Log` | `Timestamp` · `Admin Email` · `Action` · `Target Record ID` · `Details` |
| `Email Log` | `Timestamp` · `Admin Email` · `Template Key` · `Target Record ID` · `Status` |

Initialize `Site Content` with a row containing `public_config` in `Key` and the full contents of the public website's `site-content.json` file in `JSON`. Keep this sheet protected. It is the editor's saved copy; publishing commits the validated JSON file to the website repository.

Add these confirmed committee names to `Committees`; leave capacity blank until the organizing team decides it. Set `Active` to `TRUE`.

| Committee | Capacity | Active |
|---|---:|---|
| DISEC | `[PLACEHOLDER: capacity]` | TRUE |
| SOCHUM | `[PLACEHOLDER: capacity]` | TRUE |
| ICJ | `[PLACEHOLDER: capacity]` | TRUE |
| IPC | `[PLACEHOLDER: capacity]` | TRUE |
| NATO | `[PLACEHOLDER: capacity]` | TRUE |
| UNHRC | `[PLACEHOLDER: capacity]` | TRUE |
| ECOFIN | `[PLACEHOLDER: capacity]` | TRUE |
| UNSC | `[PLACEHOLDER: capacity]` | TRUE |
| The Last Winter of the Romanovs | `[PLACEHOLDER: capacity]` | TRUE |
| Apollo 13 Mission | `[PLACEHOLDER: capacity]` | TRUE |

Add these settings rows:

| Key | Value | Description |
|---|---|---|
| Conference Dates | `10, 11 and 12 December 2026` | Confirmed event dates |
| Venue | `Glenrich International School` | Confirmed venue |
| Registration Open | `FALSE` | Safe initial state; the Owner can open the connected Google Form |

Add three inactive template rows to `Email Templates`. Keep the wording blank until it has been approved:

| Template Key | Subject | Body | Active |
|---|---|---|---|
| `payment_confirmation` | `[PLACEHOLDER: approved subject]` | `[PLACEHOLDER: approved confirmation wording]` | FALSE |
| `allocation` | `[PLACEHOLDER: approved subject]` | `[PLACEHOLDER: approved allocation wording]` | FALSE |
| `reminder` | `[PLACEHOLDER: approved subject]` | `[PLACEHOLDER: approved reminder wording]` | FALSE |

Template fields support `{{fullName}}`, `{{grade}}`, `{{committee}}`, `{{countryPortfolio}}` and `{{paymentReference}}`. Templates are plain text. An inactive or incomplete template cannot be sent.

### First Owner and sheet protection

Before deploying the web app, add the first real Owner directly to the `Admins` sheet:

| Email | Name | Role | Active |
|---|---|---|---|
| `[PLACEHOLDER: first Owner's Google account]` | `[PLACEHOLDER: Owner name]` | `Owner` | `TRUE` |

Do not create a public “claim first Owner” endpoint. Protect the `Admins` and `Audit Log` tabs from manual edits by anyone except the executing account. Protect the other tabs too; make changes through the dashboard wherever possible. The server has no audit-delete or audit-edit endpoint.

## Google Form connection

1. In Google Forms, make sure the question titles match these labels exactly: `Full Name`, `Grade`, `Section`, `Student ID`, `School Email`, `Contact Number`, `Preferred Committee`, `Previous MUN Experience`, and `Payment Screenshot URL`. The screenshot field may be a Google Drive file-upload question. Grade answers must be `8`, `9`, `10`, `11` or `12`; use `Yes` or `No` for the previous-MUN answer if you want those filters to match.
2. The Owner can use **Import new Google Form responses** in Settings. It imports unseen response IDs, validates required values, creates a random dashboard record ID, and marks the payment `Pending`. Re-running the import will not duplicate previously imported form responses. Invalid responses are counted but not copied; correct the source response and contact the Owner if one needs attention.
3. If an existing form uses different question titles, update those titles or adjust the title mapping in `apiImportFormResponses` before launch. The import is manual; new submissions appear after an Owner runs the import.
4. Before launch, set the Google Form to closed so it matches the initial `Registration Open = FALSE` setting. Registration open/closed in dashboard Settings calls `FormApp.setAcceptingResponses()` for this same form. It does not update the public website or any other form.
5. If payment screenshots are Google Drive uploads, grant view access to the designated Owner/Staff accounts only; do not grant the Desk role access to the upload folder. Screenshot links open in each staff member's own Google account.

## Create and deploy the Apps Script app

1. Sign in to the Google account that owns the spreadsheet and the registration form. For the requested official sender, deploy the app while signed in as `gismunofficial26@gmail.com`. `MailApp` sends as the account running the script; this implementation cannot choose a different From alias. The app sets reply-to to `gismunofficial26@gmail.com`.
2. Create a standalone project at [script.google.com](https://script.google.com). Add a script file named `Code.gs` and HTML files named `Index`, `Styles` and `Client`. Copy the matching files from this directory into them.
3. In **Project Settings → Script Properties**, add:
   - `GISMUN_SPREADSHEET_ID` — the spreadsheet ID from its URL.
   - `GISMUN_REGISTRATION_FORM_ID` — the Google Form ID from its edit URL.
   - `GISMUN_GITHUB_TOKEN` — a fine-grained GitHub token described below. Keep it only in Script Properties; never send it in chat or put it in HTML.
4. Add the tabs and headers, seed only the confirmed committee/settings/template configuration above, and manually add the first active Owner. Protect the tabs. Copy the full `site-content.json` from the website repository into row 2 of `Site Content` (`public_config` in column A and the JSON in column B).
5. In **Deploy → New deployment → Web app**, select **Execute as: Me** and **Who has access: Anyone with a Google account**. Deploy. The executing account must be able to access the spreadsheet, form, and Gmail.
6. Add each Secretariat member's Google email to `Admins` as an active `Staff` account. Give the member the web-app URL; they sign in through Google's own sign-in page. Never ask them to send or share a Google password. The Owner can change or revoke each account's role from **Admin access**.
7. Open the deployed URL while signed in as the allowlisted Owner. Accept the Apps Script authorization prompts. Confirm the dashboard header shows the expected Google account and the role is `Owner`.
8. Add Desk accounts from **Admin access**. Use **Desk** only for check-in volunteers. Test each role with a separate Google account before putting student data in the sheet.
9. Configure committee capacities and approved email wording. Keep email templates inactive until reviewed; activate them only after a successful preview. Run the Form import, inspect the imported rows, then test payment, allocation, QR scanning, and check-in with an authorized staff test record before conference use.

### GitHub publishing token

Create a fine-grained personal access token for the `azmayeen1/civitas-mun` repository. Grant **Contents: Read and write** and **Actions: Read and write**; the second permission lets the app dispatch the existing Pages workflow after committing the updated `site-content.json`. Store the token as `GISMUN_GITHUB_TOKEN` in Apps Script Script Properties. The server keeps it out of the browser and does not return it. Use an expiration date and rotate/revoke it if the Owner account or Apps Script project is compromised. Publishing creates a repository commit on `main` and starts the Pages workflow.

### Important Google identity limitation

The app deliberately uses `Session.getActiveUser().getEmail()` and denies access when Google returns a blank identity. Apps Script may not expose an active-user email in every deployment/account/domain combination, particularly for a web app executing as its owner and accessed outside the same Google Workspace domain. Test using the exact accounts and deployment settings planned for the event. If the Owner or an intended admin is denied because their email is blank, do **not** weaken the allowlist check or substitute `getEffectiveUser()`; that would identify the script owner, not the visitor. The required “execute as me” plus allowlist design may require all admins to be within a compatible Google Workspace domain.

## Roles enforced on the server

| Role | Server-allowed work |
|---|---|
| Owner | All dashboard functions, including check-in, admin allowlist, settings, capacities, template editing, exports, audit log and Google Form import |
| Staff | Registration records, payment review, allocations, email tools, exports and public site-content editor |
| Desk | Verified-delegate search and check-in only; no student ID, phone, email, payment, screenshot or allocation-management endpoint |

The check-in endpoints are available to Owner and Desk. Staff does not get the scanner module unless assigned a different role.

Every callable `api...` function checks the active Google identity, reads the protected allowlist, checks the active flag and role, and (except initial bootstrap/logout) checks the 30-minute dashboard session. Hiding a screen in the browser is not the security boundary. The session timeout locks and clears the dashboard UI; Google itself may keep the browser signed in, so **Lock** is an app-session lock, not a Google-account sign-out.

## Security checklist before launch

- [ ] Use a dedicated, secured Google account; enable two-step verification and review account recovery options.
- [ ] Verify `GISMUN_SPREADSHEET_ID` and `GISMUN_REGISTRATION_FORM_ID`; never put either ID or student data in the HTML files.
- [ ] Confirm only the executing account can open the spreadsheet directly. Protect `Admins` and `Audit Log`.
- [ ] Test an unlisted Google account: the app must show **Access denied** and return no dashboard data.
- [ ] Test an inactive admin and each role. A Desk account must be denied if it directly invokes payment, registration, export, settings or admin endpoints.
- [ ] Confirm the active-user email is nonblank for every real admin account using the deployed configuration.
- [ ] Check the registration form's question titles and import a response; run import twice and confirm there is no duplicate.
- [ ] Confirm only the designated Owner/Staff accounts can open uploaded payment screenshots in Drive.
- [ ] Confirm payment approval creates one QR token, a second approval is rejected, and an unverified delegate cannot check in.
- [ ] Test Day 1, Day 2 and Day 3 scans, including a duplicate scan; the duplicate must show the original check-in time.
- [ ] Test the camera on the actual phones and browsers. Use manual search if `BarcodeDetector` or camera permission is unavailable.
- [ ] Confirm QR generation happens locally in the browser; this app does not send tokens to an external QR service.
- [ ] Keep all email templates inactive until approved. Verify sender identity, reply-to, preview, quota behavior and delivery to a staff-owned test mailbox.
- [ ] Attempt formula-like text (`=`, `+`, `-`, `@`) and HTML/script-looking text in inputs. Confirm it is stored as text and rendered as text.
- [ ] Test rate limits, over-capacity warnings, CSV formula protection and export logging.
- [ ] Decide who may download exports, where they may be stored, how they will be deleted, and how long student records will be retained. No retention period was supplied.
- [ ] Revoke admin access promptly when a staff member no longer needs it; review the Owner allowlist and audit log before the event.

## Remaining values to fill

- First Owner's Google account and name; add the row to `Admins` before deployment.
- Google Spreadsheet ID and Google Form ID in Script Properties.
- Capacity for each of the 10 committees.
- Approved subject and body for the payment confirmation, committee allocation and reminder templates.
- Whether registration should be open; it starts closed intentionally and the Owner must explicitly open it.
- If the existing Google Form has different question titles, map them to the expected titles in the import function.
- An approved student-data retention/deletion period and the staff members allowed to export.

No sample delegate rows are included. The confirmed event dates, venue, committees and official email are used as supplied.
