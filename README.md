# IRC Online TIN Registration (TIN 1 / TIN 2)

Public web form for applying for a Taxpayer Identification Number (TIN).
Phase 1 covers the **Individual (TIN 2)** application. Enterprise (TIN 1) comes next.

## Taxpayer journey (individual)

1. **MyIRC registration page** (`index.html`): the taxpayer clicks **Start TIN registration**, which opens a new page.
2. **Question** (`register.html`): *I want to register as: A) Individual  B) Enterprise* → **Submit**.
3. **TIN 2 form**: every section of the paper TIN 2 form, completed from top to bottom → **Next**.
   Includes the reason for the application, personal details, contact details, identification, residency and addresses, bank, fiscal year, representative, business/activity and the declaration.
4. **Supporting documents**: the taxpayer uploads PDF, JPG or PNG files (5 MB each, up to 12 files) and picks a document type for each.
   The Proof of Identity rule from the TIN Guide is checked: one List A document; or a certified photo with 2 List B and 3 List C documents; or a certified photo with 1 List B and 5 List C documents. Non-PNG citizens must upload a passport. → **Next**.
5. **Selfie**: taken with the device camera, or with a photo picker if the camera is not available → **Next**.
6. **Thank you**: a confirmation message and reference number (for example `TIN2-20261209-929717`). The process ends here.

Nothing is sent to the server until step 5, so a half-finished form leaves no partial records.

## Where the data goes

```
data/
  tin2_individual.csv               one row per application (opens in Excel)
  uploads/<reference>/
      01_National_ID_Card.pdf       supporting documents, named by type
      02_Payslip_from_Employer.png
      selfie.jpg
```

- CSV columns: `reference, submitted_at, form_type, status`, then every TIN 2 field in form order, then `documents, selfie_file, upload_folder, client_ip, user_agent`.
- The `data/` folder is **never served** to the public and is excluded from git by `.gitignore`. Never commit it.
- Set `DATA_DIR=/some/secure/path` to store the data outside the app folder.

## Run it

Needs **Node.js 20 or later**. There are no packages to install.

```bash
npm start                 # or: node server/server.js
# open http://localhost:3000
```

Environment variables: `PORT` (default 3000), `HOST` (default 0.0.0.0), `DATA_DIR` (default ./data).

## Test hosting on Render

`render.yaml` sets everything up:
- **Region:** Singapore.
- **Start command:** `npm start`.
- **Health check:** `/api/health`.
- **Storage:** a 1 GB persistent disk at `/var/data`, which is where the CSV file and uploads are written.

1. Sign in at https://dashboard.render.com with your GitHub account.
2. Go to **New → Blueprint**, pick **NoineyJo/Registration**, then select **Apply**.
3. When it shows **Live**, open the `https://irc-tin-registration.onrender.com` address (or the one Render shows).

Every push to `main` redeploys the site automatically. To download the CSV, open the service's **Shell** tab and run `cat /var/data/tin2_individual.csv`, or use the disk's SCP access.

Persistent disks only work on paid instances, so the Blueprint uses the **Starter** plan. If you switch to the free plan, delete the `disk:` block. The site will still work, but every application is lost when the service restarts or sleeps.

## Hosting notes

- **The camera needs HTTPS.** Browsers allow the camera only on `https://` sites and on `localhost`. Put the app behind HTTPS (IIS/nginx reverse proxy, or a host that provides HTTPS).
- **GitHub Pages cannot run this app.** Pages serves static files only and cannot save a CSV. Use GitHub to hold the code, and run the server on:
  - an IRC server or VM (recommended for real taxpayer data), or
  - a Node host for testing, such as Render or Railway, with a **persistent disk** mounted as `DATA_DIR`. Without a persistent disk, the CSV is lost on every redeploy.
- The server already checks:
  - **File types:** the real type is read from each file's content, not its name.
  - **Size limits:** each upload is capped.
  - **Formula-safe CSV:** cells are written so spreadsheets can't run them as formulas.
  - **Rate limit:** 10 submissions per IP every 10 minutes.
  - **Security headers.**
- Before production, also add: a CAPTCHA, backups of `data/`, a privacy notice, and access controls on the server folder.

## Files

```
server/server.js     web server + /api/applications/individual
public/index.html    MyIRC registration page (entry link)
public/register.html question → form → documents → selfie → thank you
public/js/app.js     wizard logic, validation, camera
public/js/fields.js  TIN 2 field list + POI lists (shared by browser and server)
public/css/styles.css
```
