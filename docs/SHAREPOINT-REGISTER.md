# TIN register in SharePoint – setup guide

The portal sends each application to a **register**: a SharePoint list with one row per application. Officers work from this list, and the workload dashboard reads from it.

```
 Portal (GitHub Pages)                     SharePoint site
 ─────────────────────                     ───────────────────────────────────────────────
 Taxpayer submits ──► Flow 1 (Premium) ──► TIN Applications Register   ◄── officers work here
                      "receive"             │  one row per application       │
                                            │                                ▼
                                            │                  Flow 2 (standard) "track changes"
                                            │                    · stamps stage dates
                                            │                    · enforces maker-checker
                                            ▼                    · writes TIN Status History
                                         TIN Application Documents          │
                                            one folder per reference         ▼
                                                                  Dashboard (Power BI / SharePoint)
```

| Part | What it holds | Who writes to it |
|---|---|---|
| **TIN Applications Register** (list, `/Lists/TINRegister`) | One row per application: applicant details, status, assigned officer, stage dates and TIN | Flow 1 creates rows; officers update them; flow 2 stamps dates |
| **TIN Status History** (list, `/Lists/TINStatusHistory`) | One row for every status change or assignment, with who made it, when, and how many days the application spent in the previous status | Flow 2 only |
| **TIN Application Documents** (library, `/TINDocuments`) | Supporting documents and the selfie, in one folder per reference | Flow 1 |

Status values, in order: **Submitted → Under Review → (Information Requested) → Verified → Approved → TIN Issued**, or **Rejected**. *Approved* means ready to go to SIGTAS. The TIN is recorded once SIGTAS issues it.

---

## Step 1 – Create the lists (about 5 minutes)

1. Create a SharePoint site for the register, or use an existing one. You must be a site owner. Example address: `https://<tenant>.sharepoint.com/sites/TINRegister`.
2. Open the site in Edge or Chrome, press **F12** and open the **Console** tab.
3. Copy the whole of [`sharepoint/setup-register.js`](../sharepoint/setup-register.js), paste it into the console and press **Enter**. If the browser asks you to type `allow pasting` first, type it and paste again.
4. Wait for **Done**. It is safe to run the script again later: anything that already exists is skipped.

The script creates the two lists and the library, with their columns, the status colours, version history and these register views:

| View | Shows |
|---|---|
| All Items | Everything |
| **My applications** | Open applications assigned to whoever is looking |
| **Unassigned** | Open applications with no officer yet (the supervisor's in-tray) |
| Open – by status | Open applications grouped by status |
| Open – by officer | Open applications grouped by officer (workload at a glance) |
| Awaiting approval (supervisor) | Status *Verified* |
| Closed | *TIN Issued* or *Rejected*, with days to close |
| Import (paste here) | Used only for the manual fallback (see the last section) |

The register also has a **validation rule**: an item can't be saved as *Information Requested* or *Rejected* without a **Decision reason**, or as *TIN Issued* without the **TIN**.

> If the console script is blocked in your organisation, create the same columns by hand from the definitions at the top of `setup-register.js`. Use the internal names given there (create each column first with its internal name, then rename it), because the portal and the flows use those names.

## Step 2 – Permissions (personal data)

The register holds taxpayers' personal data, so don't leave it open to the whole organisation:

1. On each of the three, go to **Settings → List settings → Permissions for this list → Stop inheriting permissions**, and remove everyone who doesn't need access.
2. Suggested groups:

| Group | Register | Status History | Documents |
|---|---|---|---|
| TIN Officers | Edit | Read | Read |
| TIN Supervisors | Edit | Read | Read |
| Managers (dashboard) | Read | Read | none |
| Flow account (see below) | Edit | Edit | Edit |

3. **Flow account.** Build both flows while signed in as a service account (for example `tin.register@irc.gov.pg`) rather than a personal account. The flows keep working when staff change roles, and the history shows the account clearly.

## Step 3 – Flow 1: receive applications from the portal (Premium)

This flow needs a **Power Automate Premium** licence for the account that owns it, because the portal calls it over the internet. To find out whether you have one, add the trigger below. If you can't save the flow, or it's marked *Premium* and saving is refused, you need a licence. **For testing, start the free 90-day Power Automate Premium trial** from the prompt Power Automate shows you.

In Power Automate, go to **Create → Instant cloud flow → Skip**, and name it **TIN register – receive application**.

**1. Trigger: *When an HTTP request is received*** (Request connector)
- **Who can trigger the flow:** Anyone
- **Method:** POST
- **Request Body JSON Schema:**

```json
{
  "type": "object",
  "properties": {
    "reference": { "type": "string" },
    "item": { "type": "object" },
    "documents": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "storedName": { "type": "string" },
          "mime": { "type": "string" },
          "data": { "type": "string" }
        }
      }
    },
    "selfie": {
      "type": "object",
      "properties": {
        "storedName": { "type": "string" },
        "mime": { "type": "string" },
        "data": { "type": "string" }
      }
    }
  }
}
```

**2. *Compose*, renamed `Reference`.** Inputs (expression):
```
trim(coalesce(triggerBody()?['reference'], ''))
```

**3. *Condition*, renamed `Request is valid`.** Set *Choose a value* to the expression below, *is equal to*, `true`:
```
and(or(startsWith(outputs('Reference'), 'TIN2-'), startsWith(outputs('Reference'), 'TIN1-')), equals(length(outputs('Reference')), 20), not(contains(outputs('Reference'), '/')), not(contains(outputs('Reference'), '.')), greater(length(coalesce(triggerBody()?['documents'], json('[]'))), 0), lessOrEquals(length(coalesce(triggerBody()?['documents'], json('[]'))), 12), not(empty(triggerBody()?['selfie']?['data'])))
```
- **If no:** add a *Response* with status code `400`, header `Content-Type: application/json` and body `{"ok": false, "error": "the application was incomplete."}`.
- **If yes:** add the steps 4 to 8 below.

> **Enterprise (TIN 1) applications, added 17 Dec 2026.** Their references start with `TIN1-` (same length, 20 characters). If your flow was built before this date, open the **Request is valid** condition and replace `startsWith(outputs('Reference'), 'TIN2-')` with `or(startsWith(outputs('Reference'), 'TIN2-'), startsWith(outputs('Reference'), 'TIN1-'))`, then save. Until then the flow answers enterprise applications with "the application was incomplete". Nothing else changes: an enterprise row uses only existing register columns (TIN type = *TIN1 - Non-Individual*, Applicant name = registered name, Business name = trading name, Individual situation = *Enterprise: <type>*, Occupation = business activity, Phone/E-mail = main contact, Home city/province = principal place of business), and every answer is in *Application details*.

**4. *Scope*, renamed `Save application`.** Inside it:

&nbsp;&nbsp;**4a. *Compose*, renamed `Register item`.** This builds the register row. The expression keeps the applicant's answers, removes any workflow column a browser might try to set, and adds the status *Submitted* and the date received:
```
setProperty(setProperty(setProperty(setProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(removeProperty(triggerBody()?['item'], 'ApplicationStatus'), 'AssignedOfficerId'), 'AssignedOfficerStringId'), 'DuplicateCheck'), 'DecisionReason'), 'TIN'), 'OfficerNotes'), 'DateReceived'), 'DateAssigned'), 'DateReviewStarted'), 'DateVerified'), 'VerifiedBy'), 'DateApproved'), 'ApprovedBy'), 'DateTinIssued'), 'DateClosed'), 'LastStatusChange'), 'LastLoggedStatus'), 'LastLoggedOfficer'), 'ID'), 'Id'), 'ApplicationStatus', 'Submitted'), 'Channel', 'Web portal'), 'DateReceived', utcNow()), 'Title', outputs('Reference'))
```

&nbsp;&nbsp;**4b. *Send an HTTP request to SharePoint*, renamed `Create register row`.**
- Site Address: your register site
- Method: `POST`
- Uri: `_api/web/lists/getbytitle('TIN Applications Register')/items`
- Headers: `Accept` = `application/json;odata=nometadata` and `Content-Type` = `application/json;odata=nometadata`
- Body: the output of **Register item** (pick it from *Dynamic content*)

&nbsp;&nbsp;**4c. *Apply to each*** over the expression `triggerBody()?['documents']`. Inside it, add ***Create file*** (SharePoint):
- Site Address: your register site
- Folder Path: `/TINDocuments/` followed by the output of **Reference**. The folder is created automatically.
- File Name (expression): `last(split(replace(items('Apply_to_each')?['storedName'], '\', '/'), '/'))`
- File Content (expression): `base64ToBinary(items('Apply_to_each')?['data'])`

&nbsp;&nbsp;**4d. *Create file*** (after the loop, still inside the scope), for the selfie:
- Folder Path: `/TINDocuments/` followed by **Reference**
- File Name: `selfie.jpg`
- File Content (expression): `base64ToBinary(triggerBody()?['selfie']?['data'])`

**5. *Response*, renamed `Saved`** (after the scope):
- Status code: `201`
- Headers: `Content-Type` = `application/json`, `Access-Control-Allow-Origin` = `*`
- Body: `{"ok": true, "reference": "<Reference>"}`, with the **Reference** output inserted where shown.

**6. *Response*, renamed `Not saved`.** Add it as a parallel branch next to **Saved**. Under **Settings → Run after**, tick only *has failed* and *has timed out* for **Save application**.
- Status code: `500`
- Headers: `Content-Type` = `application/json`, `Access-Control-Allow-Origin` = `*`
- Body: `{"ok": false, "error": "the register could not save it. Please try again in a few minutes."}`

**7. Save** the flow. Copy the **HTTP URL** that now shows in the trigger. This is the address the portal sends applications to.

**8. Connect the portal.** In GitHub, open the `Registration` repository and go to **Settings → Secrets and variables → Actions**:
- On the **Secrets** tab, add a new secret named `REGISTER_FLOW_URL`, with the HTTP URL as its value.
- On the **Variables** tab, add a new variable named `SHAREPOINT_SITE_URL`, with the site address as its value (for example `https://irc.sharepoint.com/sites/TINRegister`, with no trailing slash).

Then go to **Actions → Deploy demo to GitHub Pages → Run workflow**. From then on, the portal sends applications to the register. Its banner changes to *Test version*. The thank-you page shows IRC officers an **Open the register ↗** button, which opens the register in a new tab. Opening `officer.html` sends the browser straight to the register; add `?stay` to the address (`officer.html?stay`) to see the old demo page and its CSV download instead.

> **Keep the URL private.** Anyone who has the flow URL can post to it, and the portal's JavaScript necessarily contains it. For the test phase, the flow checks the shape of each request and ignores any workflow column sent by a browser. If the URL leaks or gets spammed, regenerate it: open the trigger, choose **⋯ → Regenerate access key**, then update the secret. For production, put a small server or Azure Function with a CAPTCHA between the portal and the flow.

## Step 4 – Flow 2: track changes, maker-checker and history (standard licence)

This flow runs whenever a register row is created or changed. It writes the history and stamps the stage dates, so officers only ever change **Status**, **Assigned officer**, **Decision reason**, **Duplicate check**, **TIN** and **Officer notes**.

Go to **Create → Automated cloud flow**, name it **TIN register – track changes**, and choose the trigger ***When an item is created or modified*** (SharePoint). Set Site Address to your register site and List Name to **TIN Applications Register**.

**Trigger settings** (open the trigger's **⋯ → Settings**):
- **Concurrency control:** On, degree of parallelism **1**. This makes changes get logged in order.
- **Trigger conditions:** add this one. It stops the flow from running on its own updates:
```
@or(not(equals(coalesce(triggerBody()?['ApplicationStatus']?['Value'], ''), coalesce(triggerBody()?['LastLoggedStatus'], ''))), not(equals(toLower(coalesce(triggerBody()?['AssignedOfficer']?['Email'], '')), toLower(coalesce(triggerBody()?['LastLoggedOfficer'], '')))))
```

**Compose steps.** Add eight *Compose* actions. Rename each one exactly as shown, because later expressions refer to them by name:

| Rename to | Inputs (expression) |
|---|---|
| `New status` | `triggerBody()?['ApplicationStatus']?['Value']` |
| `Old status` | `coalesce(triggerBody()?['LastLoggedStatus'], '')` |
| `New officer` | `toLower(coalesce(triggerBody()?['AssignedOfficer']?['Email'], ''))` |
| `Changed by` | `toLower(coalesce(triggerBody()?['Editor']?['Email'], ''))` |
| `Status changed` | `not(equals(outputs('New_status'), outputs('Old_status')))` |
| `Officer changed` | `not(equals(outputs('New_officer'), toLower(coalesce(triggerBody()?['LastLoggedOfficer'], ''))))` |
| `Since` | `coalesce(triggerBody()?['LastStatusChange'], triggerBody()?['Created'])` |
| `Now` | `utcNow()` |

**Maker-checker.** Add a *Condition* renamed `Blocked`, with the expression below *is equal to* `true`. It blocks two things: approving an application you verified yourself (or one nobody verified), and marking *TIN Issued* before approval.
```
and(outputs('Status_changed'), or(and(equals(outputs('New_status'), 'Approved'), or(empty(coalesce(triggerBody()?['VerifiedBy'], '')), equals(toLower(coalesce(triggerBody()?['VerifiedBy'], '')), outputs('Changed_by')))), and(equals(outputs('New_status'), 'TIN Issued'), empty(coalesce(triggerBody()?['ApprovedBy'], '')))))
```
- **If yes:**
  1. ***Send an HTTP request to SharePoint*** to put the status back:
     - Method: `POST`
     - Uri: `_api/web/lists/getbytitle('TIN Applications Register')/items(@{triggerBody()?['ID']})`
     - Headers: `Accept` = `application/json;odata=nometadata`, `Content-Type` = `application/json;odata=nometadata`, `IF-MATCH` = `*`, `X-HTTP-Method` = `MERGE`
     - Body: `{"ApplicationStatus": "@{outputs('Old_status')}"}`
  2. ***Create item*** in **TIN Status History**:
     - Reference = `triggerBody()?['Title']`
     - Register item ID = `triggerBody()?['ID']`
     - Event = `Blocked`
     - From status = **Old status**
     - To status = **New status**
     - Changed by = **Changed by**
     - Changed at = **Now**
     - Comment: `Approval needs a different officer from the one who verified it; TIN Issued needs approval first.`
  3. ***Terminate***, status *Succeeded*.
- **If no:** leave it empty and continue below the condition.

**History row.** Below the condition, add ***Create item*** in **TIN Status History**:

| Column | Value (expression) |
|---|---|
| Reference | `triggerBody()?['Title']` |
| Register item ID | `triggerBody()?['ID']` |
| Event | `if(empty(outputs('Old_status')), 'Submission', if(outputs('Status_changed'), 'Status change', 'Assignment'))` |
| From status | `outputs('Old_status')` |
| To status | `outputs('New_status')` |
| Changed by | `if(empty(outputs('Old_status')), coalesce(triggerBody()?['Channel']?['Value'], 'Portal'), outputs('Changed_by'))` |
| Changed at | `outputs('Now')` |
| Assigned officer | `outputs('New_officer')` |
| Days in previous status | `if(and(outputs('Status_changed'), not(empty(outputs('Old_status')))), div(float(sub(ticks(outputs('Now')), ticks(outputs('Since')))), 864000000000), null)` |
| Comment | `if(outputs('Status_changed'), coalesce(triggerBody()?['DecisionReason'], ''), '')` |

**Stage dates.** Add a *Compose* renamed `Update fields` with this expression. It records the last logged status and officer, and stamps the date for whichever stage was just reached (date assigned, review started, verified and by whom, approved and by whom, TIN issued, closed). If an application is reopened, it clears the closed date:
```
union(json(concat('{"LastLoggedStatus":"', outputs('New_status'), '","LastLoggedOfficer":"', outputs('New_officer'), '"}')), if(outputs('Status_changed'), json(concat('{"LastStatusChange":"', outputs('Now'), '"}')), json('{}')), if(and(outputs('Officer_changed'), not(empty(outputs('New_officer'))), empty(triggerBody()?['DateAssigned'])), json(concat('{"DateAssigned":"', outputs('Now'), '"}')), json('{}')), if(empty(triggerBody()?['DateReceived']), json(concat('{"DateReceived":"', triggerBody()?['Created'], '"}')), json('{}')), if(and(outputs('Status_changed'), equals(outputs('New_status'), 'Under Review'), empty(triggerBody()?['DateReviewStarted'])), json(concat('{"DateReviewStarted":"', outputs('Now'), '"}')), json('{}')), if(and(outputs('Status_changed'), equals(outputs('New_status'), 'Verified')), json(concat('{"DateVerified":"', outputs('Now'), '","VerifiedBy":"', outputs('Changed_by'), '"}')), json('{}')), if(and(outputs('Status_changed'), equals(outputs('New_status'), 'Approved')), json(concat('{"DateApproved":"', outputs('Now'), '","ApprovedBy":"', outputs('Changed_by'), '"}')), json('{}')), if(and(outputs('Status_changed'), equals(outputs('New_status'), 'TIN Issued')), json(concat('{"DateTinIssued":"', outputs('Now'), '","DateClosed":"', outputs('Now'), '"}')), json('{}')), if(and(outputs('Status_changed'), equals(outputs('New_status'), 'Rejected')), json(concat('{"DateClosed":"', outputs('Now'), '"}')), json('{}')), if(and(outputs('Status_changed'), not(equals(outputs('New_status'), 'TIN Issued')), not(equals(outputs('New_status'), 'Rejected')), not(empty(triggerBody()?['DateClosed']))), json('{"DateClosed":null}'), json('{}')))
```

Last, add ***Send an HTTP request to SharePoint***, renamed `Save stage dates`:
- Method: `POST`
- Uri: `_api/web/lists/getbytitle('TIN Applications Register')/items(@{triggerBody()?['ID']})`
- Headers: the same four as in the *If yes* branch (`Accept`, `Content-Type`, `IF-MATCH`, `X-HTTP-Method` = `MERGE`)
- Body: the output of **Update fields**

Save the flow.

> The flow checks the list about once a minute. If an officer changes the status twice within that minute, only the second change is logged. The list's own version history (**⋯ → Version history** on any row) still shows every edit.

## Step 5 – Test

1. Submit a test application on the portal. Within a minute or two, check three things: a row with status *Submitted* appears in **Unassigned**, a folder with that reference appears in **TIN Application Documents**, and a *Submission* row appears in **TIN Status History**.
2. As officer A, assign the row to yourself, then set it to **Under Review**, then **Verified**. Check that *Date assigned*, *Date review started*, *Date verified* and *Verified by* fill in.
3. Still as officer A, set it to **Approved**. It should go back to *Verified*, and a *Blocked* row should appear in the history.
4. As supervisor B, set it to **Approved**. Then set it to **TIN Issued** and type a TIN. Check that *Days to close* shows.
5. Try **Rejected** with no decision reason. SharePoint should refuse to save it.

## Step 6 – The dashboard

Connect Power BI Desktop with **Get data → SharePoint Online list** (use the *2.0* implementation), pointed at the site address. Load **TIN Applications Register** and **TIN Status History**, and relate them on `ID` = `RegisterItemId`. Publish the report and add it to a SharePoint page with the **Power BI** web part. Viewers need a Power BI Pro licence, unless IRC has Premium or Fabric capacity.

Suggested visuals:

| Question | How |
|---|---|
| How much work is open, and where? | Register: count of rows where Status is not *TIN Issued* or *Rejected*, by Status |
| Who is carrying the load? | The same, by Assigned officer |
| Is anything getting old? | Open rows with days since *Date received* above the service target (for example 5 working days). `Days open = DATEDIFF([DateReceived], TODAY(), DAY)` |
| How many came in and went out? | Rows received per day or week (*Date received*) against TINs issued per week (*Date TIN issued*) |
| How fast are we? | Average *Days to close*. From the history: average *Days in previous status* by *From status*, which shows the slow stage |
| What did each officer do? | History: count of *Status change* rows by *Changed by* and week |
| How many are rejected, and why? | Register: Rejected rows by *Decision reason* |
| Is the maker-checker rule being tested? | History: count of *Blocked* rows |

If Power BI isn't available, the register's grouped views (*Open – by status* and *Open – by officer*) already give live counts. You can also add the SharePoint **List** web part to the site's home page, set to those views.

## Fallback without the Premium licence

If flow 1 can't be licensed, applications can't travel from the portal to SharePoint on their own. There are two interim options:

- **Run the Node.js server** (`npm start`) on an IRC machine. Applications are saved to `data/tin2_individual.csv`, with the documents in `data/uploads/<reference>/`.
- **Manual import:** on the officer page, choose **Download for register import**. Open the CSV in Excel and copy the data rows (not the heading row). In the register, open the **Import (paste here)** view, choose **Edit in grid view**, click the first empty *Reference* cell and paste. Then create a folder named after each reference in **TIN Application Documents** and upload the documents into it. Flow 2 is a standard flow, so the history and stage dates still work.

The CSV is built in the order of that view, with dates as `YYYY-MM-DD` (date received in PNG time). If the site's regional settings use a different date format, change the column format in Excel before copying.
