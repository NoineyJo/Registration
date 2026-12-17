# IRC Online TIN Registration (TIN 1 / TIN 2)

Public web form for applying for a Taxpayer Identification Number (TIN).
It covers the **Individual (TIN 2)** application and, since 17 Dec 2026, the **Enterprise / Non-Individual (TIN 1)** application.

## Taxpayer journey (individual)

1. **MyIRC registration page** (`index.html`): the taxpayer clicks **Start TIN registration**, which opens a new page.
2. **Question** (`register.html`): *I want to register as: A) Individual  B) Enterprise* → **Submit**.
3. **TIN 2 form**: every section of the paper TIN 2 form, shown one section at a time (9 sections) with **Prev** and **Next** buttons. **Next** checks the section before moving on; the last **Next** goes to the documents.
   Includes the reason for the application, personal details, contact details, identification, residency and addresses, bank, fiscal year, representative, business/activity and the declaration.
4. **Supporting documents**: the taxpayer uploads PDF, JPG or PNG files (5 MB each, up to 12 files) and picks a document type for each.
   The Proof of Identity rule from the TIN Guide is checked: one List A document; or a certified photo with 2 List B and 3 List C documents; or a certified photo with 1 List B and 5 List C documents. Non-PNG citizens must upload a passport. → **Next**.
5. **Selfie**: taken with the device camera, or with a photo picker if the camera is not available → **Next**.
6. **Thank you**: a confirmation message and reference number (for example `TIN2-20261209-929717`). The process ends here.

Nothing is sent to the server until step 5, so a half-finished form leaves no partial records.

## Enterprise journey (TIN 1)

1. On the question page, **B) Enterprise** opens `enterprise.html`.
   It starts with the **Enterprise checklist**: what to have ready, and the question *Does every director of the enterprise have a TIN?*
   **No** stops the application and links to the individual form (`register.html?director`, which skips the question page): each director without a TIN must fill in and submit TIN 2 first.
   Both forms are shown one section at a time by `js/form-pages.js` (TIN 1 has 9 sections), with folder-style tabs at the top. Rules that involve several fields are checked on their own section, e.g. a missing director TIN on *Owners & directors*.
   In the Directors section every director needs a **9-digit TIN or a TIN 2 reference** (for example `TIN2-20261217-74F183`); the browser and the server both check this.
2. **TIN 1 form**: every section of the paper TIN 1 form: reason (with the existing TIN for changes, closures and re-prints), enterprise information and type (the 12 on the form plus Savings & Loan Society, Trust and Unit Trust from the Taxpayer Guide), main and second contacts, tax agent, IPA extract and certificate, principal place of business (choosing the city or town fills in its district, province and country from `js/png-places.js`), additional places of business, activities, investment licence, bank, resident shareholders / partners / trustees (with shares, % and TIN), directors, the authorised person and their ID, and the declaration.
   Rules from the Taxpayer Guide: the main contact and the authorised person must be the Public Officer, a Director, the General Manager, a Trustee (trusts only) or a Partner (partnerships only); the authorised person must be a PNG citizen; companies list at least one director; partnerships and trusts list at least one partner / trustee; % ownership cannot pass 100%.
3. **Documents**: a live checklist built from the Guide's table *POI requirements for non-individuals* (e.g. a Company needs a Certificate of Incorporation, a Partnership its Partnership Agreement, a Trust its Trust Deed), plus the authorised person's proof of identity (same List A / B / C rule as individuals), plus a director's or owner's ID when the signer is not one.
4. **Selfie** of the authorised person, then **Thank you** with a reference such as `TIN1-20261217-74F183`.

The rules live in `public/js/fields-tin1.js` and run in both the browser and the server (`POST /api/applications/enterprise`).

## Where the data goes

```
data/
  tin2_individual.csv               one row per individual application (opens in Excel)
  tin1_non_individual.csv           one row per enterprise application
  uploads/<reference>/
      01_National_ID_Card.pdf       supporting documents, named by type
      02_Payslip_from_Employer.png
      selfie.jpg
```

- CSV columns: `reference, submitted_at, form_type, status`, then every TIN 2 field in form order, then `documents, selfie_file, upload_folder, client_ip, user_agent`.
- The `data/` folder is **never served** to the public and is excluded from git by `.gitignore`. Never commit it.
- Set `DATA_DIR=/some/secure/path` to store the data outside the app folder.

## SharePoint register (officer view and dashboard)

Officers review applications in a SharePoint list, the **TIN Applications Register**. A Power Automate flow puts each portal application into it, and a second flow keeps a status history for workload reporting. To set it up, follow **[docs/SHAREPOINT-REGISTER.md](docs/SHAREPOINT-REGISTER.md)**. The lists themselves are created by `sharepoint/setup-register.js`.

When the repository secret `REGISTER_FLOW_URL` and the variable `SHAREPOINT_SITE_URL` are set, the deploy workflow writes them into `public/js/config.js`. The site then sends applications to the register in place of the browser. The site picks its mode in this order: **server** (if `npm start` is running), **register** (if the flow URL is set), **demo**.

## Run it

Needs **Node.js 20 or later**. There are no packages to install.

```bash
npm start                 # or: node server/server.js
# open http://localhost:3000
```

Environment variables: `PORT` (default 3000), `HOST` (default 0.0.0.0), `DATA_DIR` (default ./data).

## Demo on GitHub Pages (free)

GitHub Pages can show web pages but can't run the server, so the site switches to **demo mode** by itself:
- **Where applications go:** each application is saved in the browser it was submitted from (IndexedDB), not on a server.
- **Officer view:** `officer.html` lists those applications, shows each one with its documents and selfie, and downloads them as the same `tin2_individual.csv` file the server would write.
- **Demo banner:** a banner on every page says it is a demo.

Note that the data stays on that one device and browser. For a demo, submit the application and open the officer view on the same computer or phone.

**Setup (once):** in the repository, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
After that, every push to `main` publishes the `public/` folder through `.github/workflows/pages.yml` to
**https://noineyjo.github.io/Registration/**

**Later, with paid hosting:** run `npm start` on a Node.js server (an IRC server, Render, Azure, etc.). The site detects the server and saves applications to the CSV file on it, with no code changes needed.

## Hosting notes

- **The camera needs HTTPS.** Browsers allow the camera only on `https://` sites and on `localhost`. Put the app behind HTTPS (IIS/nginx reverse proxy, or a host that provides HTTPS).
- **GitHub Pages runs the demo only** (see above). For real applications, run the server on:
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
public/officer.html  officer view of demo applications + CSV download
public/js/demo-store.js  browser storage used in demo mode; picks the site mode
public/js/register.js    maps an application to a SharePoint register row
public/js/config.js      register settings (written at deploy time)
sharepoint/setup-register.js  creates the SharePoint lists, columns and views
docs/SHAREPOINT-REGISTER.md   setup guide: lists, permissions, flows, dashboard
public/js/app.js     wizard logic, validation, camera
public/js/fields.js  TIN 2 field list + POI lists (shared by browser and server)
public/css/styles.css
```
