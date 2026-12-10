/*
 * TIN register – SharePoint setup script
 * ---------------------------------------
 * Creates, on the SharePoint site you have open:
 *   1. the list "TIN Applications Register"   (URL: /Lists/TINRegister)
 *   2. the list "TIN Status History"          (URL: /Lists/TINStatusHistory)
 *   3. the library "TIN Application Documents" (URL: /TINDocuments)
 * with their columns, views, status colours and validation rules.
 *
 * HOW TO RUN (you must be an owner of the site):
 *   1. Open the SharePoint site in Microsoft Edge or Chrome, e.g.
 *      https://<tenant>.sharepoint.com/sites/TINRegister
 *   2. Press F12, open the "Console" tab.
 *   3. Paste this whole file and press Enter. If the browser asks you to type
 *      "allow pasting" first, do so, then paste again.
 *   4. Wait for "Done". It is safe to run again: anything that already exists
 *      is left as it is.
 *
 * It uses your own sign-in. Nothing is sent anywhere except to this site.
 */
(async () => {
  const SITE = (window._spPageContextInfo && _spPageContextInfo.webAbsoluteUrl)
    || location.origin + location.pathname.split('/').slice(0, 3).join('/');
  const log = (...a) => console.log('%c[TIN setup]', 'color:#b3261e;font-weight:bold', ...a);

  // ---------- definitions ----------
  const STATUSES = ['Submitted', 'Under Review', 'Information Requested', 'Verified', 'Approved', 'TIN Issued', 'Rejected'];
  const STATUS_COLOURS = {
    'Submitted': '#e8eef9', 'Under Review': '#fff4ce', 'Information Requested': '#fde7d4',
    'Verified': '#e0f2f1', 'Approved': '#dff6dd', 'TIN Issued': '#b7e1b5', 'Rejected': '#fde0e0',
  };

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const choices = (list) => `<CHOICES>${list.map((c) => `<CHOICE>${esc(c)}</CHOICE>`).join('')}</CHOICES>`;
  const F = {
    text: (n, d, x = '') => `<Field Type="Text" Name="${n}" StaticName="${n}" DisplayName="${esc(d)}" MaxLength="255" ${x}/>`,
    note: (n, d, x = '') => `<Field Type="Note" Name="${n}" StaticName="${n}" DisplayName="${esc(d)}" NumLines="8" RichText="FALSE" ${x}/>`,
    num: (n, d, x = '') => `<Field Type="Number" Name="${n}" StaticName="${n}" DisplayName="${esc(d)}" Decimals="0" Min="0" ${x}/>`,
    num2: (n, d) => `<Field Type="Number" Name="${n}" StaticName="${n}" DisplayName="${esc(d)}" Decimals="2" Min="0"/>`,
    date: (n, d, x = '') => `<Field Type="DateTime" Name="${n}" StaticName="${n}" DisplayName="${esc(d)}" Format="DateOnly" ${x}/>`,
    dateTime: (n, d, x = '') => `<Field Type="DateTime" Name="${n}" StaticName="${n}" DisplayName="${esc(d)}" Format="DateTime" ${x}/>`,
    choice: (n, d, list, def, x = '') => `<Field Type="Choice" Name="${n}" StaticName="${n}" DisplayName="${esc(d)}" Format="Dropdown" FillInChoice="FALSE" ${x}>${def ? `<Default>${esc(def)}</Default>` : ''}${choices(list)}</Field>`,
    person: (n, d) => `<Field Type="User" Name="${n}" StaticName="${n}" DisplayName="${esc(d)}" UserSelectionMode="PeopleOnly" UserSelectionScope="0" List="UserInfo" ShowField="ImnName"/>`,
    url: (n, d) => `<Field Type="URL" Name="${n}" StaticName="${n}" DisplayName="${esc(d)}" Format="Hyperlink"/>`,
  };
  // Columns the flows keep up to date: hidden from the new/edit forms.
  const FLOW_ONLY = 'ShowInNewForm="FALSE" ShowInEditForm="FALSE"';

  const REGISTER = {
    url: 'TINRegister', title: 'TIN Applications Register', template: 100,
    description: 'One row per TIN application. Officers work from this list; the dashboard reads it.',
    titleColumn: 'Reference',
    fields: [
      // Workflow – officers
      F.choice('ApplicationStatus', 'Status', STATUSES, 'Submitted', 'Required="TRUE"'),
      F.person('AssignedOfficer', 'Assigned officer'),
      F.choice('DuplicateCheck', 'Duplicate check', ['Not checked', 'No match', 'Possible duplicate', 'Confirmed duplicate'], 'Not checked'),
      F.text('DecisionReason', 'Decision reason', 'Description="Required for Information Requested (what is needed) and Rejected (why)."'),
      F.text('TIN', 'TIN'),
      F.note('OfficerNotes', 'Officer notes', 'AppendOnly="TRUE"'),
      // Workflow – kept up to date by flow 2
      F.dateTime('DateReceived', 'Date received', FLOW_ONLY),
      F.dateTime('DateAssigned', 'Date assigned', FLOW_ONLY),
      F.dateTime('DateReviewStarted', 'Date review started', FLOW_ONLY),
      F.dateTime('DateVerified', 'Date verified', FLOW_ONLY),
      F.text('VerifiedBy', 'Verified by', FLOW_ONLY),
      F.dateTime('DateApproved', 'Date approved', FLOW_ONLY),
      F.text('ApprovedBy', 'Approved by', FLOW_ONLY),
      F.dateTime('DateTinIssued', 'Date TIN issued', FLOW_ONLY),
      F.dateTime('DateClosed', 'Date closed', FLOW_ONLY),
      F.dateTime('LastStatusChange', 'Last status change', FLOW_ONLY),
      F.text('LastLoggedStatus', 'Last logged status', FLOW_ONLY),
      F.text('LastLoggedOfficer', 'Last logged officer', FLOW_ONLY),
      `<Field Type="Calculated" Name="DaysToClose" StaticName="DaysToClose" DisplayName="Days to close" ResultType="Number" Decimals="0" ReadOnly="TRUE"><Formula>=IF(OR(ISBLANK([Date closed]),ISBLANK([Date received])),"",INT([Date closed]-[Date received]))</Formula><FieldRefs><FieldRef Name="DateClosed"/><FieldRef Name="DateReceived"/></FieldRefs></Field>`,
      // Applicant – written by flow 1 from the portal
      F.choice('TinType', 'TIN type', ['TIN2 - Individual', 'TIN1 - Non-Individual'], 'TIN2 - Individual'),
      F.choice('Channel', 'Channel', ['Web portal', 'Mobile app', 'Walk-in', 'CSV import'], 'Web portal'),
      F.text('ApplicationReason', 'Reason for application'),
      F.text('ApplicantName', 'Applicant name'),
      F.text('LastName', 'Last name'),
      F.text('FirstName', 'First name'),
      F.choice('Sex', 'Sex', ['Female', 'Male']),
      F.date('DateOfBirth', 'Date of birth'),
      F.text('Nationality', 'Nationality'),
      F.text('Resident', 'Resident'),
      F.text('Occupation', 'Occupation'),
      F.text('HomeProvince', 'Home province'),
      F.text('HomeCity', 'Home city'),
      F.text('Phone', 'Phone'),
      F.text('Email', 'E-mail'),
      F.text('NIDNumber', 'NID number'),
      F.text('PassportNumber', 'Passport number'),
      F.text('DLNumber', "Driver's licence number"),
      F.text('BirthCertNumber', 'Birth certificate number'),
      F.text('IndividualSituation', 'Individual situation'),
      F.text('BusinessName', 'Business name'),
      F.num('DocumentCount', 'Document count'),
      F.note('DocumentList', 'Documents'),
      F.url('DocumentsFolder', 'Documents folder'),
      F.note('ApplicationDetails', 'Application details (all answers)'),
    ],
    indexed: ['ApplicationStatus', 'AssignedOfficer', 'DateReceived', 'NIDNumber', 'PassportNumber'],
    validation: {
      formula: '=AND(IF(OR([Status]="Rejected",[Status]="Information Requested"),LEN([Decision reason])>0,TRUE),IF([Status]="TIN Issued",LEN([TIN])>0,TRUE))',
      message: 'Enter the reason when the status is "Information Requested" or "Rejected", and the TIN when the status is "TIN Issued".',
    },
  };

  const OPEN = `<And><Neq><FieldRef Name="ApplicationStatus"/><Value Type="Choice">TIN Issued</Value></Neq><Neq><FieldRef Name="ApplicationStatus"/><Value Type="Choice">Rejected</Value></Neq></And>`;
  const WORK_COLS = ['LinkTitle', 'ApplicantName', 'ApplicationStatus', 'AssignedOfficer', 'DateReceived', 'LastStatusChange', 'DuplicateCheck', 'NIDNumber', 'PassportNumber', 'DocumentsFolder'];
  const REGISTER_VIEWS = [
    { url: 'MyApplications', title: 'My applications', cols: WORK_COLS,
      query: `<Where><And><Eq><FieldRef Name="AssignedOfficer"/><Value Type="Integer"><UserID Type="Integer"/></Value></Eq>${OPEN}</And></Where><OrderBy><FieldRef Name="DateReceived"/></OrderBy>` },
    { url: 'Unassigned', title: 'Unassigned', cols: WORK_COLS,
      query: `<Where><And><IsNull><FieldRef Name="AssignedOfficer"/></IsNull>${OPEN}</And></Where><OrderBy><FieldRef Name="DateReceived"/></OrderBy>` },
    { url: 'OpenByStatus', title: 'Open – by status', cols: WORK_COLS,
      query: `<GroupBy Collapse="FALSE" GroupLimit="30"><FieldRef Name="ApplicationStatus"/></GroupBy><Where>${OPEN}</Where><OrderBy><FieldRef Name="DateReceived"/></OrderBy>` },
    { url: 'ByOfficer', title: 'Open – by officer', cols: WORK_COLS,
      query: `<GroupBy Collapse="TRUE" GroupLimit="100"><FieldRef Name="AssignedOfficer"/></GroupBy><Where>${OPEN}</Where><OrderBy><FieldRef Name="DateReceived"/></OrderBy>` },
    { url: 'AwaitingApproval', title: 'Awaiting approval (supervisor)', cols: [...WORK_COLS.slice(0, 5), 'VerifiedBy', 'DateVerified', 'DuplicateCheck', 'DocumentsFolder'],
      query: `<Where><Eq><FieldRef Name="ApplicationStatus"/><Value Type="Choice">Verified</Value></Eq></Where><OrderBy><FieldRef Name="DateVerified"/></OrderBy>` },
    { url: 'Closed', title: 'Closed', cols: ['LinkTitle', 'ApplicantName', 'ApplicationStatus', 'TIN', 'DecisionReason', 'AssignedOfficer', 'DateReceived', 'DateClosed', 'DaysToClose'],
      query: `<Where><Or><Eq><FieldRef Name="ApplicationStatus"/><Value Type="Choice">TIN Issued</Value></Eq><Eq><FieldRef Name="ApplicationStatus"/><Value Type="Choice">Rejected</Value></Eq></Or></Where><OrderBy><FieldRef Name="DateClosed" Ascending="FALSE"/></OrderBy>` },
    { url: 'ImportPasteHere', title: 'Import (paste here)',
      cols: ['LinkTitle', 'DateReceived', 'TinType', 'Channel', 'ApplicationReason', 'ApplicantName', 'LastName', 'FirstName', 'Sex', 'DateOfBirth', 'Nationality', 'Resident', 'Occupation', 'HomeProvince', 'HomeCity', 'Phone', 'Email', 'NIDNumber', 'PassportNumber', 'DLNumber', 'BirthCertNumber', 'IndividualSituation', 'BusinessName', 'DocumentCount'],
      query: `<OrderBy><FieldRef Name="ID" Ascending="FALSE"/></OrderBy>` },
  ];
  const REGISTER_DEFAULT_COLS = ['LinkTitle', 'ApplicantName', 'ApplicationStatus', 'AssignedOfficer', 'TIN', 'DateReceived', 'LastStatusChange', 'DaysToClose', 'Channel', 'DocumentsFolder'];

  const HISTORY = {
    url: 'TINStatusHistory', title: 'TIN Status History', template: 100,
    description: 'One row per status change or assignment, written by flow 2. Used for workload and turnaround reporting.',
    titleColumn: 'Reference',
    fields: [
      F.num('RegisterItemId', 'Register item ID'),
      F.choice('EventType', 'Event', ['Submission', 'Status change', 'Assignment', 'Blocked']),
      F.text('FromStatus', 'From status'),
      F.text('ToStatus', 'To status'),
      F.text('ChangedBy', 'Changed by'),
      F.dateTime('ChangedAt', 'Changed at'),
      F.text('AssignedOfficerEmail', 'Assigned officer'),
      F.num2('DaysInPreviousStatus', 'Days in previous status'),
      F.note('Comment', 'Comment'),
    ],
    indexed: ['ChangedAt', 'RegisterItemId'],
  };
  const HISTORY_DEFAULT_COLS = ['LinkTitle', 'EventType', 'FromStatus', 'ToStatus', 'ChangedBy', 'ChangedAt', 'AssignedOfficerEmail', 'DaysInPreviousStatus', 'Comment'];

  const LIBRARY = { url: 'TINDocuments', title: 'TIN Application Documents', template: 101,
    description: 'Supporting documents and selfies, one folder per application reference.' };

  // ---------- REST helpers ----------
  let digest = null;
  async function getDigest() {
    const r = await fetch(`${SITE}/_api/contextinfo`, { method: 'POST', headers: { Accept: 'application/json;odata=nometadata' }, credentials: 'include' });
    if (!r.ok) throw new Error(`Could not sign the requests (HTTP ${r.status}). Are you signed in to ${SITE}?`);
    digest = (await r.json()).FormDigestValue;
  }
  async function sp(path, { method = 'GET', body, merge = false } = {}) {
    const headers = { Accept: 'application/json;odata=nometadata' };
    if (method !== 'GET') {
      headers['X-RequestDigest'] = digest;
      headers['Content-Type'] = 'application/json;odata=verbose';
    }
    if (merge) { headers['X-HTTP-Method'] = 'MERGE'; headers['IF-MATCH'] = '*'; }
    const r = await fetch(`${SITE}/_api/${path}`, { method, headers, credentials: 'include', body: body ? JSON.stringify(body) : undefined });
    if (r.status === 404) return null;
    if (!r.ok) {
      const t = await r.text();
      let msg = t;
      try { const j = JSON.parse(t); msg = j['odata.error']?.message?.value || j.error?.message?.value || t; } catch { /* keep text */ }
      throw new Error(`${method} ${path}: ${msg}`);
    }
    const t = await r.text();
    return t ? JSON.parse(t) : {};
  }
  const L = (title) => `web/lists/getbytitle('${title.replace(/'/g, "''")}')`;

  async function ensureList(def) {
    let list = await sp(`${L(def.title)}?$select=Id`);
    if (!list) {
      // Created under its short URL name, then renamed, so the address has no spaces.
      const byUrl = await sp(`web/GetList('${new URL(SITE).pathname}/${def.template === 101 ? '' : 'Lists/'}${def.url}')?$select=Id,Title`)
        .catch(() => null); // not there yet
      if (byUrl) {
        await sp(`web/lists(guid'${byUrl.Id}')`, { method: 'POST', merge: true, body: { __metadata: { type: 'SP.List' }, Title: def.title } });
      } else {
        await sp('web/lists', { method: 'POST', body: { __metadata: { type: 'SP.List' }, BaseTemplate: def.template, Title: def.url, Description: def.description } });
        await sp(`${L(def.url)}`, { method: 'POST', merge: true, body: { __metadata: { type: 'SP.List' }, Title: def.title } });
      }
      log(`Created "${def.title}"`);
    } else {
      log(`"${def.title}" already exists – checking its columns`);
    }
    await sp(L(def.title), { method: 'POST', merge: true, body: { __metadata: { type: 'SP.List' }, EnableVersioning: true } });
  }

  async function ensureFields(def) {
    const existing = new Set((await sp(`${L(def.title)}/fields?$select=InternalName&$top=500`)).value.map((f) => f.InternalName));
    for (const xml of def.fields) {
      const name = /Name="([^"]+)"/.exec(xml)[1];
      if (existing.has(name)) continue;
      await sp(`${L(def.title)}/fields/createfieldasxml`, { method: 'POST', body: {
        parameters: { __metadata: { type: 'SP.XmlSchemaFieldCreationInformation' }, SchemaXml: xml, Options: 1 | 8 },
      } });
      log(`  + column ${name}`);
    }
    // Title column → "Reference", required, unique.
    const title = `${L(def.title)}/fields/getbyinternalnameortitle('Title')`;
    await sp(title, { method: 'POST', merge: true, body: { __metadata: { type: 'SP.Field' }, Title: def.titleColumn, Indexed: true } });
    await sp(title, { method: 'POST', merge: true, body: { __metadata: { type: 'SP.Field' }, EnforceUniqueValues: def === REGISTER } });
    for (const name of def.indexed || []) {
      await sp(`${L(def.title)}/fields/getbyinternalnameortitle('${name}')`, { method: 'POST', merge: true, body: { __metadata: { type: 'SP.Field' }, Indexed: true } });
    }
  }

  async function setViewFields(viewPath, cols) {
    await sp(`${viewPath}/viewfields/removeallviewfields`, { method: 'POST' });
    for (const c of cols) await sp(`${viewPath}/viewfields/addviewfield('${c}')`, { method: 'POST' });
  }

  async function ensureViews(def, views, defaultCols) {
    await setViewFields(`${L(def.title)}/defaultview`, defaultCols);
    const have = new Set((await sp(`${L(def.title)}/views?$select=Title,ServerRelativeUrl`)).value
      .flatMap((v) => [v.Title, v.ServerRelativeUrl.split('/').pop().replace(/\.aspx$/i, '')]));
    for (const v of views) {
      if (have.has(v.title) || have.has(v.url)) continue;
      const created = await sp(`${L(def.title)}/views`, { method: 'POST', body: {
        __metadata: { type: 'SP.View' }, Title: v.url, PersonalView: false, ViewQuery: v.query, RowLimit: 100,
      } });
      const path = `${L(def.title)}/views(guid'${created.Id}')`;
      await setViewFields(path, v.cols);
      await sp(path, { method: 'POST', merge: true, body: { __metadata: { type: 'SP.View' }, Title: v.title } });
      log(`  + view "${v.title}"`);
    }
  }

  async function statusColours() {
    const colour = Object.entries(STATUS_COLOURS).reduceRight(
      (acc, [s, c]) => `if(@currentField=='${s}','${c}',${acc})`, "'#f3f2f1'");
    const formatter = {
      $schema: 'https://developer.microsoft.com/json-schemas/sp/v2/column-formatting.schema.json',
      elmType: 'div',
      style: { padding: '2px 10px', 'border-radius': '12px', display: '=if(@currentField==\'\',\'none\',\'inline-block\')', 'background-color': `=${colour}`, color: '#201f1e' },
      txtContent: '@currentField',
    };
    await sp(`${L(REGISTER.title)}/fields/getbyinternalnameortitle('ApplicationStatus')`, { method: 'POST', merge: true,
      body: { __metadata: { type: 'SP.Field' }, CustomFormatter: JSON.stringify(formatter) } });
  }

  // ---------- run ----------
  try {
    log(`Site: ${SITE}`);
    await getDigest();
    await ensureList(REGISTER);
    await ensureFields(REGISTER);
    await sp(L(REGISTER.title), { method: 'POST', merge: true, body: { __metadata: { type: 'SP.List' },
      ValidationFormula: REGISTER.validation.formula, ValidationMessage: REGISTER.validation.message } });
    await statusColours();
    await ensureViews(REGISTER, REGISTER_VIEWS, REGISTER_DEFAULT_COLS);

    await ensureList(HISTORY);
    await ensureFields(HISTORY);
    await ensureViews(HISTORY, [], HISTORY_DEFAULT_COLS);

    await ensureList(LIBRARY);

    log('Done. Open the register:', `${SITE}/Lists/TINRegister/AllItems.aspx`);
    log('Next: restrict permissions (guide step 2) and build the two flows (guide steps 3 and 4).');
  } catch (e) {
    console.error('[TIN setup] Stopped:', e.message);
    console.error('Fix the problem and run the script again; finished steps are skipped.');
  }
})();
