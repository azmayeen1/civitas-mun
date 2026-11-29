const APP_ = Object.freeze({
  SPREADSHEET_PROPERTY: "GISMUN_SPREADSHEET_ID",
  FORM_PROPERTY: "GISMUN_REGISTRATION_FORM_ID",
  GITHUB_TOKEN_PROPERTY: "GISMUN_GITHUB_TOKEN",
  GITHUB_REPOSITORY: "azmayeen1/civitas-mun",
  GITHUB_BRANCH: "main",
  SITE_CONTENT_PATH: "site-content.json",
  SESSION_SECONDS: 1800,
  MAX_EMAIL_BATCH: 50,
  OFFICIAL_EMAIL: "gismunofficial26@gmail.com",
  SHEETS: Object.freeze({
    ADMINS: "Admins",
    SITE_CONTENT: "Site Content",
    REGISTRATIONS: "Registrations",
    COMMITTEES: "Committees",
    SETTINGS: "Settings",
    TEMPLATES: "Email Templates",
    AUDIT: "Audit Log",
    EMAIL_LOG: "Email Log",
  }),
  ROLES: Object.freeze(["Owner", "Staff", "Desk"]),
  REGISTRATION_HEADERS: Object.freeze([
    "Record ID",
    "Source Response ID",
    "Submitted At",
    "Full Name",
    "Grade",
    "Section",
    "Student ID",
    "School Email",
    "Contact Number",
    "Preferred Committee",
    "Previous MUN Experience",
    "Payment Status",
    "Payment Note",
    "Payment Screenshot URL",
    "Allocation Committee",
    "Country/Portfolio",
    "QR Token",
    "Day 1 Check-in",
    "Day 2 Check-in",
    "Day 3 Check-in",
  ]),
  COMMITTEE_HEADERS: Object.freeze(["Committee", "Capacity", "Active"]),
  ADMIN_HEADERS: Object.freeze(["Email", "Name", "Role", "Active"]),
  SETTINGS_HEADERS: Object.freeze(["Key", "Value", "Description"]),
  TEMPLATE_HEADERS: Object.freeze(["Template Key", "Subject", "Body", "Active"]),
  AUDIT_HEADERS: Object.freeze([
    "Timestamp",
    "Admin Email",
    "Action",
    "Target Record ID",
    "Details",
  ]),
  EMAIL_LOG_HEADERS: Object.freeze([
    "Timestamp",
    "Admin Email",
    "Template Key",
    "Target Record ID",
    "Status",
  ]),
});

function doGet() {
  try {
    authorize_([], false);
  } catch (error) {
    return HtmlService.createHtmlOutput(
      "<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>GISMUN staff sign-in</title><body style=\"font:16px system-ui;max-width:38rem;margin:10vh auto;padding:1rem\"><h1>GISMUN staff sign-in</h1><p>Sign in with your Google account, then open this page again. Only active accounts added by the Owner can continue.</p><p><a href=\"https://accounts.google.com/\">Continue with Google</a></p><p>If you are already signed in, ask the Owner to add your Google email and role.</p></body></html>",
    ).setTitle("GISMUN Admin");
  }
  return HtmlService.createTemplateFromFile("Index")
    .evaluate()
    .setTitle("GISMUN 2026 · Admin");
}

function include_(fileName) {
  return HtmlService.createHtmlOutputFromFile(fileName).getContent();
}

function apiBootstrap() {
  const admin = authorize_([], false);
  CacheService.getScriptCache().put(sessionKey_(admin.email), "active", APP_.SESSION_SECONDS);
  withWriteLock_(() => appendAudit_(admin, "LOGIN", "SESSION", "Dashboard session started"));
  return {
    profile: { email: admin.email, name: admin.name, role: admin.role },
    modules: admin.role === "Desk"
      ? ["checkin"]
      : ["overview", "registrations", "payments", "allocations", "emails", "exports"]
        .concat(admin.role === "Owner" ? ["checkin", "admins", "audit", "settings"] : [])
        .concat(["sitecontent"]),
  };
}

function apiGetSiteContent() {
  authorize_(["Owner", "Staff"], true);
  return getSiteContent_();
}

function apiSaveSiteContent(payload) {
  const admin = authorize_(["Owner", "Staff"], true);
  consumeRateLimit_(admin, "site-content-save", 20, 3600);
  const config = validateSiteContent_(payload && payload.content);
  const json = JSON.stringify(config, null, 2);
  let published;
  withWriteLock_(() => {
    published = publishSiteContent_(json, admin);
    const data = table_(APP_.SHEETS.SITE_CONTENT, ["Key", "JSON"]);
    const index = data.rows.findIndex((row) => displayCell_(row[data.headers.Key]) === "public_config");
    if (index < 0) {
      data.sheet.appendRow(["public_config", sheetCell_(json)]);
    } else {
      data.sheet.getRange(index + 2, data.headers.JSON + 1).setValue(sheetCell_(json));
    }
    appendAudit_(admin, "SITE_CONTENT_UPDATED", "PUBLIC_SITE", `GitHub commit ${published.commitSha}; Pages dispatch ${published.deploymentTriggered}`);
  });
  return {
    ok: true,
    published: true,
    deploymentTriggered: published.deploymentTriggered,
    warning: published.warning,
    commitSha: published.commitSha,
  };
}

function publishSiteContent_(json, admin) {
  const token = PropertiesService.getScriptProperties().getProperty(APP_.GITHUB_TOKEN_PROPERTY);
  if (!token) throw new Error("The Owner must configure the GitHub token in Apps Script Script Properties before publishing.");
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "GISMUN-site-content-publisher",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const contentsUrl = `https://api.github.com/repos/${APP_.GITHUB_REPOSITORY}/contents/${APP_.SITE_CONTENT_PATH}`;
  let current;
  try {
    const response = UrlFetchApp.fetch(contentsUrl, { method: "get", headers, muteHttpExceptions: true });
    if (response.getResponseCode() !== 200) {
      throw new Error(`GitHub contents lookup returned HTTP ${response.getResponseCode()}.`);
    }
    current = JSON.parse(response.getContentText());
  } catch (error) {
    throw new Error(`Could not read the public site config from GitHub: ${error.message}`);
  }
  const commitMessage = "Update GISMUN public site content";
  let saved;
  try {
    const response = UrlFetchApp.fetch(contentsUrl, {
      method: "put",
      contentType: "application/json",
      headers,
      payload: JSON.stringify({
        message: commitMessage,
        content: Utilities.base64Encode(Utilities.newBlob(json, "application/json").getBytes()),
        sha: current.sha,
        branch: APP_.GITHUB_BRANCH,
      }),
      muteHttpExceptions: true,
    });
    if (![200, 201].includes(response.getResponseCode())) {
      throw new Error(`GitHub update returned HTTP ${response.getResponseCode()}.`);
    }
    saved = JSON.parse(response.getContentText());
  } catch (error) {
    throw new Error(`Could not publish site content: ${error.message}`);
  }
  let deploymentTriggered = false;
  let warning = "";
  try {
    const dispatch = UrlFetchApp.fetch(
      `https://api.github.com/repos/${APP_.GITHUB_REPOSITORY}/actions/workflows/pages.yml/dispatches`,
      {
        method: "post",
        contentType: "application/json",
        headers,
        payload: JSON.stringify({ ref: APP_.GITHUB_BRANCH }),
        muteHttpExceptions: true,
      },
    );
    deploymentTriggered = dispatch.getResponseCode() === 204;
    if (!deploymentTriggered) {
      warning = `The content was committed, but Pages deployment could not be triggered (HTTP ${dispatch.getResponseCode()}). Ask a repository Owner to run the Pages workflow.`;
    }
  } catch (error) {
    warning = "The content was committed, but the Pages deployment request failed. Ask a repository Owner to run the Pages workflow.";
  }
  return {
    commitSha: saved.commit && saved.commit.sha ? saved.commit.sha : "",
    deploymentTriggered,
    warning,
  };
}

function getSiteContent_() {
  const data = table_(APP_.SHEETS.SITE_CONTENT, ["Key", "JSON"]);
  const row = data.rows.find((item) => displayCell_(item[data.headers.Key]) === "public_config");
  if (!row) throw new Error("Site content has not been initialized. Ask the Owner to import site-content.json.");
  let config;
  try {
    config = JSON.parse(displayCell_(row[data.headers.JSON]));
  } catch (error) {
    throw new Error("The saved public site configuration is invalid JSON.");
  }
  return validateSiteContent_(config);
}

function validateSiteContent_(input) {
  let config = input;
  if (typeof config === "string") {
    if (config.length > 40000) throw new Error("Site content must be 40 KB or smaller to fit safely in the sheet.");
    try {
      config = JSON.parse(config);
    } catch (error) {
      throw new Error("Enter valid JSON before saving.");
    }
  }
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new Error("Site content must be a JSON object.");
  }
  const allowed = ["event", "committees", "secretariat", "previousConference", "sponsors", "resources", "contact"];
  if (Object.keys(config).some((key) => !allowed.includes(key))) {
    throw new Error("Site content includes an unknown top-level field.");
  }
  ["event", "contact", "previousConference"].forEach((key) => {
    if (!config[key] || typeof config[key] !== "object" || Array.isArray(config[key])) {
      throw new Error(`${key} must be an object.`);
    }
  });
  ["date", "dateTime", "venue", "delegateFee", "applicationDeadline", "dressCode"].forEach((key) => {
    if (typeof config.event[key] !== "string" || config.event[key].length > 300) {
      throw new Error(`event.${key} must be text under 300 characters.`);
    }
  });
  ["email", "instagramHandle", "whatsappUrl"].forEach((key) => {
    if (typeof config.contact[key] !== "string" || config.contact[key].length > 500) {
      throw new Error(`contact.${key} must be text under 500 characters.`);
    }
  });
  if (!isValidEmail_(config.contact.email)) throw new Error("contact.email must be a valid email address.");
  if (config.contact.whatsappUrl && !config.contact.whatsappUrl.startsWith("[") &&
      !/^https:\/\//i.test(config.contact.whatsappUrl)) {
    throw new Error("contact.whatsappUrl must be an HTTPS URL or a placeholder.");
  }
  ["committees", "secretariat", "sponsors", "resources"].forEach((key) => {
    if (!Array.isArray(config[key])) throw new Error(`${key} must be a list.`);
  });
  if (config.committees.length > 30 || config.secretariat.length > 100 ||
      config.sponsors.length > 100 || config.resources.length > 100) {
    throw new Error("A site content list is larger than the allowed size.");
  }
  config.committees.forEach((item) => {
    if (!item || typeof item.name !== "string" || item.name.length > 120) {
      throw new Error("Each committee needs a name under 120 characters.");
    }
    ["group", "type", "topic", "mandate"].forEach((key) => {
      if (typeof item[key] !== "string" || item[key].length > 2000) throw new Error(`Committee ${key} must be text.`);
    });
    if (!Array.isArray(item.agendas) || item.agendas.some((agenda) => typeof agenda !== "string" || agenda.length > 500)) {
      throw new Error("Committee agendas must be a list of short text entries.");
    }
  });
  const assetUrlIsSafe = (value) => value === "" ||
    (/^assets\/[A-Za-z0-9_./-]+$/.test(value) && !value.split("/").includes("..")) ||
    /^https:\/\//i.test(value);
  config.secretariat.forEach((member) => {
    if (!member || ["name", "initials", "role", "bio", "photo"].some((key) =>
      typeof member[key] !== "string" || member[key].length > 1000)) {
      throw new Error("Secretariat entries must have text name, initials, role, bio and photo fields.");
    }
    if (!assetUrlIsSafe(member.photo)) throw new Error("Secretariat photos must use assets/ paths or HTTPS URLs.");
  });
  config.sponsors.forEach((sponsor) => {
    if (!sponsor || typeof sponsor.name !== "string" || typeof sponsor.logo !== "string" ||
        sponsor.name.length > 200 || !assetUrlIsSafe(sponsor.logo)) {
      throw new Error("Sponsors need a short name and a local assets/ or HTTPS logo path.");
    }
  });
  config.resources.forEach((resource) => {
    if (!resource || ["title", "description", "file"].some((key) =>
      typeof resource[key] !== "string" || resource[key].length > 500)) {
      throw new Error("Resources need text title, description and file fields.");
    }
    if (!/^assets\/resources\/[A-Za-z0-9_.-]+\.pdf$/i.test(resource.file)) {
      throw new Error("Resource files must be PDF files inside assets/resources/.");
    }
  });
  ["stats", "gallery", "testimonials"].forEach((key) => {
    if (!Array.isArray(config.previousConference[key])) {
      throw new Error(`previousConference.${key} must be a list.`);
    }
  });
  config.previousConference.stats.forEach((stat) => {
    if (!stat || typeof stat.label !== "string" || typeof stat.value !== "string") {
      throw new Error("Conference stats need text labels and values.");
    }
  });
  config.previousConference.gallery.forEach((photo) => {
    if (!photo || ["image", "alt", "caption"].some((key) => typeof photo[key] !== "string") ||
        !assetUrlIsSafe(photo.image)) {
      throw new Error("Gallery photos must use assets/ paths or HTTPS URLs, with alt text and captions.");
    }
  });
  config.previousConference.testimonials.forEach((testimonial) => {
    if (!testimonial || ["quote", "name", "school"].some((key) => typeof testimonial[key] !== "string")) {
      throw new Error("Testimonials need quote, name and school text fields.");
    }
  });
  const json = JSON.stringify(config);
  if (json.length > 40000) throw new Error("Site content must be 40 KB or smaller to fit safely in the sheet.");
  return config;
}

function apiLogout() {
  const admin = authorize_([], false);
  CacheService.getScriptCache().remove(sessionKey_(admin.email));
  withWriteLock_(() => appendAudit_(admin, "LOGOUT", "SESSION", "Dashboard session ended"));
  return { ok: true };
}

function apiGetOverview() {
  const admin = authorize_(["Owner", "Staff"], true);
  const records = registrations_();
  const committees = committees_();
  const audit = table_(APP_.SHEETS.AUDIT, APP_.AUDIT_HEADERS).rows;
  const grades = {};
  [8, 9, 10, 11, 12].forEach((grade) => { grades[String(grade)] = 0; });
  records.forEach((record) => {
    const grade = String(record["Grade"]);
    if (Object.prototype.hasOwnProperty.call(grades, grade)) grades[grade] += 1;
  });
  const checkedIn = records.filter((record) =>
    record["Day 1 Check-in"] || record["Day 2 Check-in"] || record["Day 3 Check-in"],
  ).length;
  const verified = records.filter((record) => record["Payment Status"] === "Verified").length;
  const allocated = records.filter((record) => record["Allocation Committee"]).length;
  const fills = committees.map((committee) => {
    const count = records.filter((record) => record["Allocation Committee"] === committee.name).length;
    return {
      name: committee.name,
      allocated: count,
      capacity: committee.capacity,
      percent: committee.capacity ? Math.min(100, Math.round(count / committee.capacity * 100)) : null,
    };
  });
  const recent = audit.slice(-12).reverse().map((row) => ({
    timestamp: dateText_(row[0]),
    action: displayCell_(row[2]),
    targetId: displayCell_(row[3]),
  }));
  return {
    totals: { registered: records.length, paymentVerified: verified, allocated, checkedIn },
    grades,
    committees: fills,
    recentActivity: recent,
    event: {
      dates: setting_("Conference Dates"),
      venue: setting_("Venue"),
      registrationOpen: setting_("Registration Open").toLowerCase() === "true",
    },
  };
}

function apiListRegistrations(filters) {
  authorize_(["Owner", "Staff"], true);
  const safeFilters = filters_(filters || {});
  const records = registrations_().filter((record) => matchesFilters_(record, safeFilters));
  const sortBy = safeFilters.sortBy || "Full Name";
  const direction = safeFilters.sortDirection === "desc" ? -1 : 1;
  records.sort((a, b) => {
    const comparison = sortBy === "Grade"
      ? Number(a[sortBy] || 0) - Number(b[sortBy] || 0)
      : String(a[sortBy] || "").localeCompare(String(b[sortBy] || ""));
    return comparison * direction;
  });
  return records.map((record) => ({
    id: record.id,
    fullName: record["Full Name"],
    grade: record["Grade"],
    section: record["Section"],
    studentId: maskStudentId_(record["Student ID"]),
    schoolEmail: record["School Email"],
    contactNumber: maskPhone_(record["Contact Number"]),
    preferredCommittee: record["Preferred Committee"],
    previousMUN: record["Previous MUN Experience"],
    paymentStatus: record["Payment Status"],
    allocationCommittee: record["Allocation Committee"],
  }));
}

function apiGetRegistration(recordId) {
  const admin = authorize_(["Owner", "Staff"], true);
  const record = findRegistration_(recordId);
  if (record["Payment Status"] === "Verified" && record["QR Token"]) {
    consumeRateLimit_(admin, "qr-token-view", 300, 3600);
    withWriteLock_(() => appendAudit_(admin, "QR_TOKEN_VIEW", record.id, "Check-in QR displayed"));
  }
  return {
    id: record.id,
    submittedAt: record["Submitted At"],
    fullName: record["Full Name"],
    grade: record["Grade"],
    section: record["Section"],
    studentId: maskStudentId_(record["Student ID"]),
    schoolEmail: record["School Email"],
    contactNumber: maskPhone_(record["Contact Number"]),
    preferredCommittee: record["Preferred Committee"],
    previousMUN: record["Previous MUN Experience"],
    paymentStatus: record["Payment Status"],
    paymentNote: record["Payment Note"],
    paymentReference: `${record["Full Name"]} — Grade ${record["Grade"]}`,
    screenshotUrl: safeScreenshotUrl_(record["Payment Screenshot URL"]),
    allocationCommittee: record["Allocation Committee"],
    countryPortfolio: record["Country/Portfolio"],
    qrToken: record["Payment Status"] === "Verified" ? record["QR Token"] : "",
    attendance: {
      day1: dateText_(record["Day 1 Check-in"]),
      day2: dateText_(record["Day 2 Check-in"]),
      day3: dateText_(record["Day 3 Check-in"]),
    },
  };
}

function apiRevealSensitive(recordId) {
  const admin = authorize_(["Owner", "Staff"], true);
  consumeRateLimit_(admin, "reveal", 30, 3600);
  const record = findRegistration_(recordId);
  withWriteLock_(() => appendAudit_(admin, "SENSITIVE_REVEAL", record.id, "Student ID and phone revealed"));
  return {
    studentId: record["Student ID"],
    contactNumber: record["Contact Number"],
  };
}

function apiUpdateRegistration(payload) {
  const admin = authorize_(["Owner", "Staff"], true);
  consumeRateLimit_(admin, "registration-edit", 300, 3600);
  const input = payload || {};
  const recordId = recordId_(input.recordId);
  const fields = {
    fullName: ["Full Name", (value) => textInput_(value, 120, true)],
    grade: ["Grade", grade_],
    section: ["Section", (value) => textInput_(value, 30, true)],
    studentId: ["Student ID", (value) => textInput_(value, 50, true)],
    schoolEmail: ["School Email", email_],
    contactNumber: ["Contact Number", phone_],
    preferredCommittee: ["Preferred Committee", (value) => committeeName_(value, true)],
    previousMUN: ["Previous MUN Experience", (value) => textInput_(value, 30, true)],
  };
  const changes = {};
  Object.keys(fields).forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(input, key)) {
      changes[fields[key][0]] = fields[key][1](input[key]);
    }
  });
  if (!Object.keys(changes).length) throw new Error("No registration fields were provided.");
  withWriteLock_(() => {
    const found = findRegistrationRow_(recordId);
    Object.keys(changes).forEach((header) => {
      found.sheet.getRange(found.rowNumber, found.headers[header] + 1)
        .setValue(sheetCell_(changes[header]));
    });
    appendAudit_(admin, "REGISTRATION_EDIT", recordId, "Registration fields updated");
  });
  return { ok: true };
}

function apiInitializeRecords() {
  const admin = authorize_(["Owner"], true);
  consumeRateLimit_(admin, "initialize-records", 2, 3600);
  let updated = 0;
  withWriteLock_(() => {
    const data = table_(APP_.SHEETS.REGISTRATIONS, APP_.REGISTRATION_HEADERS);
    const idCol = data.headers["Record ID"];
    const paymentCol = data.headers["Payment Status"];
    data.rows.forEach((row) => {
      const recordId = displayCell_(row[idCol]);
      if (!recordId) {
        data.sheet.getRange(row._rowNumber, idCol + 1).setValue(newRecordId_());
        updated += 1;
      }
      if (!displayCell_(row[paymentCol])) {
        data.sheet.getRange(row._rowNumber, paymentCol + 1).setValue("Pending");
      }
    });
    appendAudit_(admin, "IMPORT_INITIALIZE", "BATCH", `Record IDs assigned: ${updated}`);
  });
  return { updated };
}

function apiImportFormResponses() {
  const admin = authorize_(["Owner"], true);
  consumeRateLimit_(admin, "form-import", 6, 3600);
  const formId = PropertiesService.getScriptProperties().getProperty(APP_.FORM_PROPERTY);
  if (!formId) throw new Error("Set the registration form ID in Script Properties before importing responses.");
  let responses;
  try {
    responses = FormApp.openById(formId).getResponses();
  } catch (error) {
    throw new Error("Google Forms could not be read. Check the form ID and Apps Script permissions.");
  }
  const rowsToAdd = [];
  let invalid = 0;
  withWriteLock_(() => {
    const data = table_(APP_.SHEETS.REGISTRATIONS, APP_.REGISTRATION_HEADERS);
    const sourceCol = data.headers["Source Response ID"];
    const imported = new Set(data.rows.map((row) => displayCell_(row[sourceCol])).filter(Boolean));
    responses.forEach((response) => {
      const sourceId = String(response.getId() || "");
      if (!sourceId || imported.has(sourceId)) return;
      try {
        const answers = {};
        response.getItemResponses().forEach((itemResponse) => {
          answers[itemResponse.getItem().getTitle().trim()] = itemResponse.getResponse();
        });
        const answerText = (key) => textInput_(formAnswer_(answers[key]), 500, false);
        const name = textInput_(formAnswer_(answers["Full Name"]), 120, true);
        const grade = grade_(formAnswer_(answers.Grade));
        const schoolEmail = email_(formAnswer_(answers["School Email"]));
        const contactNumber = phone_(formAnswer_(answers["Contact Number"]));
        const screenshot = safeFormScreenshot_(formAnswer_(answers["Payment Screenshot URL"]));
        const values = Array(data.sheet.getLastColumn()).fill("");
        const set = (header, value) => {
          values[data.headers[header]] = value instanceof Date ? value : sheetCell_(value);
        };
        set("Record ID", newRecordId_());
        set("Source Response ID", sourceId);
        set("Submitted At", response.getTimestamp());
        set("Full Name", name);
        set("Grade", grade);
        set("Section", answerText("Section"));
        set("Student ID", answerText("Student ID"));
        set("School Email", schoolEmail);
        set("Contact Number", contactNumber);
        set("Preferred Committee", answerText("Preferred Committee"));
        set("Previous MUN Experience", answerText("Previous MUN Experience"));
        set("Payment Status", "Pending");
        set("Payment Screenshot URL", screenshot);
        rowsToAdd.push(values);
        imported.add(sourceId);
      } catch (error) {
        invalid += 1;
      }
    });
    if (rowsToAdd.length) {
      data.sheet.getRange(data.sheet.getLastRow() + 1, 1, rowsToAdd.length, rowsToAdd[0].length).setValues(rowsToAdd);
    }
    appendAudit_(admin, "FORM_IMPORT", "BATCH", `Imported ${rowsToAdd.length}; skipped invalid ${invalid}`);
  });
  return { imported: rowsToAdd.length, skippedInvalid: invalid };
}

function apiGetPayments() {
  authorize_(["Owner", "Staff"], true);
  return registrations_().map((record) => ({
    id: record.id,
    fullName: record["Full Name"],
    grade: record["Grade"],
    section: record["Section"],
    reference: `${record["Full Name"]} — Grade ${record["Grade"]}`,
    status: record["Payment Status"],
    note: record["Payment Note"],
    screenshotUrl: safeScreenshotUrl_(record["Payment Screenshot URL"]),
  }));
}

function apiSetPaymentStatus(payload) {
  const admin = authorize_(["Owner", "Staff"], true);
  consumeRateLimit_(admin, "payment-review", 300, 3600);
  const recordId = recordId_(payload && payload.recordId);
  const status = String(payload && payload.status || "");
  if (!["Verified", "Rejected"].includes(status)) throw new Error("Choose Verified or Rejected.");
  const note = textInput_(payload && payload.note, 500, false);
  let token = "";
  withWriteLock_(() => {
    const found = findRegistrationRow_(recordId);
    const currentStatus = displayCell_(found.values[found.headers["Payment Status"]]);
    if (currentStatus !== "Pending") {
      throw new Error("Only pending payments can be reviewed. Duplicate approvals are blocked.");
    }
    if (status === "Verified") {
      token = uniqueQrToken_();
      found.sheet.getRange(found.rowNumber, found.headers["QR Token"] + 1).setValue(token);
    }
    found.sheet.getRange(found.rowNumber, found.headers["Payment Status"] + 1).setValue(status);
    found.sheet.getRange(found.rowNumber, found.headers["Payment Note"] + 1).setValue(sheetCell_(note));
    appendAudit_(admin, status === "Verified" ? "PAYMENT_VERIFIED" : "PAYMENT_REJECTED", recordId, `Payment status set to ${status}`);
  });
  return { ok: true, qrToken: token };
}

function apiGetAllocations() {
  authorize_(["Owner", "Staff"], true);
  const committeeRows = committees_();
  return {
    committees: committeeRows,
    registrations: registrations_().map((record) => ({
      id: record.id,
      fullName: record["Full Name"],
      grade: record["Grade"],
      preferredCommittee: record["Preferred Committee"],
      allocationCommittee: record["Allocation Committee"],
      countryPortfolio: record["Country/Portfolio"],
      paymentStatus: record["Payment Status"],
    })),
  };
}

function apiGetCommitteeList() {
  authorize_(["Owner", "Staff"], true);
  return committees_();
}

function apiAssignCommittee(payload) {
  const admin = authorize_(["Owner", "Staff"], true);
  consumeRateLimit_(admin, "allocation", 300, 3600);
  const input = payload || {};
  const recordId = recordId_(input.recordId);
  const targetName = textInput_(input.committee, 120, false);
  const portfolio = textInput_(input.countryPortfolio, 100, false);
  let warning = "";
  withWriteLock_(() => {
    const committees = committees_();
    const target = committees.find((committee) => committee.name === targetName && committee.active);
    if (targetName && !target) throw new Error("Choose an active committee from the list.");
    const record = findRegistrationRow_(recordId);
    if (target) {
      const count = registrations_().filter((item) =>
        item.id !== recordId && item["Allocation Committee"] === target.name,
      ).length;
      if (!target.capacity) warning = "Capacity is not set for this committee.";
      else if (count + 1 > target.capacity) warning = "This assignment will put the committee over capacity.";
    }
    record.sheet.getRange(record.rowNumber, record.headers["Allocation Committee"] + 1)
      .setValue(sheetCell_(targetName));
    record.sheet.getRange(record.rowNumber, record.headers["Country/Portfolio"] + 1)
      .setValue(sheetCell_(portfolio));
    appendAudit_(admin, "ALLOCATION_CHANGED", recordId, targetName ? `Assigned to ${targetName}` : "Allocation cleared");
  });
  return { ok: true, warning };
}

function apiDeskSearch(query) {
  authorize_(["Owner", "Desk"], true);
  const term = textInput_(query, 80, true).toLowerCase();
  if (term.length < 2) return [];
  return registrations_()
    .filter((record) =>
      record["Payment Status"] === "Verified" &&
      (`${record["Full Name"]} ${record.id} ${record["Grade"]} ${record["Section"]}`).toLowerCase().includes(term),
    )
    .slice(0, 10)
    .map(deskRecord_);
}

function apiCheckInByToken(payload) {
  const admin = authorize_(["Owner", "Desk"], true);
  consumeRateLimit_(admin, "check-in", 300, 300);
  const token = String(payload && payload.token || "").trim().toLowerCase();
  const day = dayNumber_(payload && payload.day);
  if (!/^[a-f0-9]{32}$/.test(token)) throw new Error("Invalid QR token.");
  return checkIn_(admin, day, (record) => record["QR Token"] === token);
}

function apiManualCheckIn(payload) {
  const admin = authorize_(["Owner", "Desk"], true);
  consumeRateLimit_(admin, "check-in", 300, 300);
  const recordId = recordId_(payload && payload.recordId);
  const day = dayNumber_(payload && payload.day);
  return checkIn_(admin, day, (record) => record.id === recordId);
}

function apiGetEmailTemplates() {
  authorize_(["Owner", "Staff"], true);
  return templates_().map((template) => ({
    key: template.key,
    subject: template.subject,
    body: template.body,
    active: template.active,
  }));
}

function apiPreviewEmail(payload) {
  authorize_(["Owner", "Staff"], true);
  const record = findRegistration_(payload && payload.recordId);
  const template = templateByKey_(payload && payload.templateKey);
  validateEmailPrerequisite_(template.key, record);
  return {
    recipientName: record["Full Name"],
    subject: mergeTemplate_(template.subject, record),
    body: mergeTemplate_(template.body, record),
  };
}

function apiSendEmail(payload) {
  const admin = authorize_(["Owner", "Staff"], true);
  consumeRateLimit_(admin, "email-send", 10, 3600);
  const input = payload || {};
  const template = templateByKey_(input.templateKey);
  const records = emailTargets_(input);
  if (!records.length) throw new Error("No matching registrations.");
  if (records.length > APP_.MAX_EMAIL_BATCH) {
    throw new Error(`Send in groups of ${APP_.MAX_EMAIL_BATCH} or fewer.`);
  }
  records.forEach((record) => validateEmailPrerequisite_(template.key, record));
  const eligible = records.filter((record) => isValidEmail_(record["School Email"]));
  if (eligible.length > MailApp.getRemainingDailyQuota()) {
    throw new Error("Not enough Gmail daily quota remains for this group.");
  }
  let sent = 0;
  let failed = 0;
  const failedRecordIds = [];
  eligible.forEach((record) => {
    let status = "Sent";
    try {
      MailApp.sendEmail(
        email_(record["School Email"]),
        mergeTemplate_(template.subject, record),
        mergeTemplate_(template.body, record),
        { name: "GISMUN 2026", replyTo: APP_.OFFICIAL_EMAIL },
      );
      sent += 1;
    } catch (error) {
      status = "Failed";
      failed += 1;
      failedRecordIds.push(record.id);
    }
    withWriteLock_(() => {
      appendEmailLog_(admin, template.key, record.id, status);
      appendAudit_(admin, "EMAIL_SENT", record.id, `${template.key}: ${status}`);
    });
  });
  return {
    sent,
    failed,
    skipped: records.length - eligible.length,
    failedRecordIds,
    failureMessage: failed ? "Check Apps Script execution history, Gmail authorization and sender configuration." : "",
  };
}

function apiGetEmailLog() {
  authorize_(["Owner", "Staff"], true);
  const data = table_(APP_.SHEETS.EMAIL_LOG, APP_.EMAIL_LOG_HEADERS);
  return data.rows.slice(-250).reverse().map((row) => ({
    timestamp: dateText_(row[0]),
    templateKey: displayCell_(row[2]),
    recordId: displayCell_(row[3]),
    status: displayCell_(row[4]),
  }));
}

function apiExportCsv(type) {
  const admin = authorize_(["Owner", "Staff"], true);
  consumeRateLimit_(admin, "export", 5, 3600);
  const records = registrations_();
  let header;
  let rows;
  if (type === "registrations") {
    header = ["Record ID", "Full Name", "Grade", "Section", "Student ID", "School Email", "Contact Number", "Preferred Committee", "Previous MUN Experience", "Payment Status"];
    rows = records.map((record) => header.map((key) => record[key] || ""));
  } else if (type === "allocations") {
    header = ["Record ID", "Full Name", "Grade", "Allocation Committee", "Country/Portfolio"];
    rows = records.map((record) => header.map((key) => record[key] || ""));
  } else if (type === "attendance") {
    header = ["Record ID", "Full Name", "Grade", "Day 1 Check-in", "Day 2 Check-in", "Day 3 Check-in"];
    rows = records.map((record) => header.map((key) => record[key] || ""));
  } else {
    throw new Error("Choose a supported export.");
  }
  const csv = [header, ...rows].map((row) => row.map(csvCell_).join(",")).join("\r\n");
  withWriteLock_(() => appendAudit_(admin, "EXPORT", `EXPORT_${type.toUpperCase()}`, `${rows.length} records`));
  return { fileName: `gismun-${type}-${Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd-HHmm")}.csv`, csv };
}

function apiGetAdmins() {
  authorize_(["Owner"], true);
  const data = table_(APP_.SHEETS.ADMINS, APP_.ADMIN_HEADERS);
  return data.rows.map((row, index) => ({
    rowId: `ADMIN_ROW_${index + 2}`,
    email: normalizeEmailCell_(row[data.headers.Email]),
    name: displayCell_(row[data.headers.Name]),
    role: displayCell_(row[data.headers.Role]),
    active: bool_(row[data.headers.Active]),
  })).filter((admin) => admin.email);
}

function apiSaveAdmin(payload) {
  const actor = authorize_(["Owner"], true);
  consumeRateLimit_(actor, "admin-change", 20, 3600);
  const input = payload || {};
  const targetEmail = email_(input.email);
  const name = textInput_(input.name, 100, true);
  const role = String(input.role || "");
  const active = bool_(input.active);
  if (!APP_.ROLES.includes(role)) throw new Error("Choose Owner, Staff, or Desk.");
  withWriteLock_(() => {
    const data = table_(APP_.SHEETS.ADMINS, APP_.ADMIN_HEADERS);
    const rowIndex = data.rows.findIndex((row) => normalizeEmailCell_(row[data.headers.Email]) === targetEmail);
    assertOwnerRemains_(data, rowIndex, role, active);
    const values = [sheetCell_(targetEmail), sheetCell_(name), role, active];
    if (rowIndex < 0) {
      data.sheet.appendRow(values);
      appendAudit_(actor, "ADMIN_ADDED", `ADMIN_ROW_${data.rows.length + 2}`, `Role ${role}; active ${active}`);
    } else {
      const rowNumber = rowIndex + 2;
      data.sheet.getRange(rowNumber, 1, 1, APP_.ADMIN_HEADERS.length).setValues([values]);
      appendAudit_(actor, "ADMIN_CHANGED", `ADMIN_ROW_${rowNumber}`, `Role ${role}; active ${active}`);
    }
  });
  return { ok: true };
}

function apiDeactivateAdmin(emailAddress) {
  const actor = authorize_(["Owner"], true);
  consumeRateLimit_(actor, "admin-change", 20, 3600);
  const targetEmail = email_(emailAddress);
  withWriteLock_(() => {
    const data = table_(APP_.SHEETS.ADMINS, APP_.ADMIN_HEADERS);
    const rowIndex = data.rows.findIndex((row) => normalizeEmailCell_(row[data.headers.Email]) === targetEmail);
    if (rowIndex < 0) throw new Error("Admin not found.");
    const row = data.rows[rowIndex];
    assertOwnerRemains_(data, rowIndex, displayCell_(row[data.headers.Role]), false);
    data.sheet.getRange(rowIndex + 2, data.headers.Active + 1).setValue(false);
    appendAudit_(actor, "ADMIN_DEACTIVATED", `ADMIN_ROW_${rowIndex + 2}`, "Admin access deactivated");
  });
  return { ok: true };
}

function apiGetAuditLog() {
  authorize_(["Owner"], true);
  const data = table_(APP_.SHEETS.AUDIT, APP_.AUDIT_HEADERS);
  return data.rows.slice(-500).reverse().map((row) => ({
    timestamp: dateText_(row[0]),
    adminEmail: email_(row[1]),
    action: displayCell_(row[2]),
    targetId: displayCell_(row[3]),
    details: displayCell_(row[4]),
  }));
}

function apiGetSettings() {
  authorize_(["Owner"], true);
  return {
    conferenceDates: setting_("Conference Dates"),
    venue: setting_("Venue"),
    registrationOpen: setting_("Registration Open").toLowerCase() === "true",
    committees: committees_(),
    templates: templates_().map((template) => ({
      key: template.key,
      subject: template.subject,
      body: template.body,
      active: template.active,
    })),
  };
}

function apiUpdateSettings(payload) {
  const admin = authorize_(["Owner"], true);
  consumeRateLimit_(admin, "settings", 30, 3600);
  const input = payload || {};
  const conferenceDates = textInput_(input.conferenceDates, 120, true);
  const venue = textInput_(input.venue, 120, true);
  const registrationOpen = bool_(input.registrationOpen);
  withWriteLock_(() => {
    const formId = PropertiesService.getScriptProperties().getProperty(APP_.FORM_PROPERTY);
    if (!formId) throw new Error("Set the registration form ID in Script Properties before changing registration status.");
    try {
      FormApp.openById(formId).setAcceptingResponses(registrationOpen);
    } catch (error) {
      throw new Error("Google Forms could not be updated. Check the form ID and Apps Script permissions.");
    }
    setSetting_("Conference Dates", conferenceDates);
    setSetting_("Venue", venue);
    setSetting_("Registration Open", String(registrationOpen).toUpperCase());
    appendAudit_(admin, "SETTINGS_CHANGED", "SETTING_REGISTRATION", `Registration open ${registrationOpen}`);
  });
  return { ok: true };
}

function apiSetCommitteeCapacity(payload) {
  const admin = authorize_(["Owner"], true);
  consumeRateLimit_(admin, "settings", 30, 3600);
  const committee = textInput_(payload && payload.committee, 120, true);
  const capacity = Number(payload && payload.capacity);
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 5000) {
    throw new Error("Capacity must be a whole number between 1 and 5000.");
  }
  withWriteLock_(() => {
    const data = table_(APP_.SHEETS.COMMITTEES, APP_.COMMITTEE_HEADERS);
    const index = data.rows.findIndex((row) => displayCell_(row[data.headers.Committee]) === committee);
    if (index < 0) throw new Error("Committee not found.");
    data.sheet.getRange(index + 2, data.headers.Capacity + 1).setValue(capacity);
    appendAudit_(admin, "CAPACITY_CHANGED", `COMMITTEE_ROW_${index + 2}`, `Capacity set to ${capacity}`);
  });
  return { ok: true };
}

function apiSaveEmailTemplate(payload) {
  const admin = authorize_(["Owner"], true);
  consumeRateLimit_(admin, "settings", 30, 3600);
  const key = textInput_(payload && payload.key, 50, true);
  const subject = textInput_(payload && payload.subject, 200, false);
  const body = multilineInput_(payload && payload.body, 8000);
  const active = bool_(payload && payload.active);
  if (active && (!subject || !body)) throw new Error("An active template needs both a subject and body.");
  withWriteLock_(() => {
    const data = table_(APP_.SHEETS.TEMPLATES, APP_.TEMPLATE_HEADERS);
    const index = data.rows.findIndex((row) => displayCell_(row[data.headers["Template Key"]]) === key);
    const values = [sheetCell_(key), sheetCell_(subject), sheetCell_(body), active];
    if (index < 0) data.sheet.appendRow(values);
    else data.sheet.getRange(index + 2, 1, 1, APP_.TEMPLATE_HEADERS.length).setValues([values]);
    appendAudit_(admin, "EMAIL_TEMPLATE_CHANGED", `TEMPLATE_${key}`, "Template saved");
  });
  return { ok: true };
}

function authorize_(allowedRoles, requireSession) {
  const emailAddress = String(Session.getActiveUser().getEmail() || "").trim().toLowerCase();
  if (!emailAddress || !isValidEmail_(emailAddress)) throw new Error("Access denied.");
  let data;
  try {
    data = table_(APP_.SHEETS.ADMINS, APP_.ADMIN_HEADERS);
  } catch (error) {
    throw new Error("Access denied.");
  }
  const row = data.rows.find((item) => normalizeEmailCell_(item[data.headers.Email]) === emailAddress);
  if (!row || !bool_(row[data.headers.Active])) throw new Error("Access denied.");
  const role = displayCell_(row[data.headers.Role]);
  if (!APP_.ROLES.includes(role) || (allowedRoles.length && !allowedRoles.includes(role))) {
    throw new Error("Access denied.");
  }
  if (requireSession) {
    const cache = CacheService.getScriptCache();
    const key = sessionKey_(emailAddress);
    if (!cache.get(key)) throw new Error("Session expired. Reload the dashboard to sign in again.");
    cache.put(key, "active", APP_.SESSION_SECONDS);
  }
  return {
    email: emailAddress,
    name: displayCell_(row[data.headers.Name]) || emailAddress,
    role,
  };
}

function sheet_() {
  const id = PropertiesService.getScriptProperties().getProperty(APP_.SPREADSHEET_PROPERTY);
  if (!id) throw new Error("Dashboard setup is incomplete. Contact the Owner.");
  return SpreadsheetApp.openById(id);
}

function table_(sheetName, requiredHeaders) {
  const sheet = sheet_().getSheetByName(sheetName);
  if (!sheet || sheet.getLastColumn() < 1) throw new Error(`Dashboard setup is incomplete: ${sheetName} sheet is missing.`);
  const values = sheet.getRange(1, 1, Math.max(sheet.getLastRow(), 1), sheet.getLastColumn()).getValues();
  const headers = values[0].map((value) => String(value).trim());
  const index = {};
  headers.forEach((header, i) => { index[header] = i; });
  requiredHeaders.forEach((header) => {
    if (!Object.prototype.hasOwnProperty.call(index, header)) {
      throw new Error(`Dashboard setup is incomplete: ${sheetName} is missing the "${header}" column.`);
    }
  });
  return {
    sheet,
    headers: index,
    rows: values.slice(1).map((row, i) => {
      row._rowNumber = i + 2;
      return row;
    }),
  };
}

function registrations_() {
  const data = table_(APP_.SHEETS.REGISTRATIONS, APP_.REGISTRATION_HEADERS);
  return data.rows
    .map((row) => registrationFromRow_(row, data.headers))
    .filter((record) => record.id && record["Full Name"]);
}

function registrationFromRow_(row, headers) {
  const result = { id: displayCell_(row[headers["Record ID"]]), _rowNumber: row._rowNumber };
  APP_.REGISTRATION_HEADERS.forEach((header) => {
    if (header !== "Record ID") {
      const value = row[headers[header]];
      result[header] = header.endsWith("Check-in") || header === "Submitted At"
        ? dateText_(value)
        : displayCell_(value);
    }
  });
  return result;
}

function findRegistration_(recordId) {
  return findRegistrationRow_(recordId).record;
}

function findRegistrationRow_(recordId) {
  const id = recordId_(recordId);
  const data = table_(APP_.SHEETS.REGISTRATIONS, APP_.REGISTRATION_HEADERS);
  const row = data.rows.find((item) => displayCell_(item[data.headers["Record ID"]]) === id);
  if (!row) throw new Error("Registration not found.");
  return {
    sheet: data.sheet,
    headers: data.headers,
    rowNumber: row._rowNumber,
    values: row,
    record: registrationFromRow_(row, data.headers),
  };
}

function committees_() {
  const data = table_(APP_.SHEETS.COMMITTEES, APP_.COMMITTEE_HEADERS);
  return data.rows.map((row) => {
    const rawCapacity = displayCell_(row[data.headers.Capacity]);
    const capacity = rawCapacity && Number.isFinite(Number(rawCapacity)) ? Number(rawCapacity) : null;
    return {
      name: displayCell_(row[data.headers.Committee]),
      capacity,
      active: bool_(row[data.headers.Active]),
    };
  }).filter((committee) => committee.name);
}

function templates_() {
  const data = table_(APP_.SHEETS.TEMPLATES, APP_.TEMPLATE_HEADERS);
  return data.rows.map((row) => ({
    key: displayCell_(row[data.headers["Template Key"]]),
    subject: displayCell_(row[data.headers.Subject]),
    body: displayCell_(row[data.headers.Body]),
    active: bool_(row[data.headers.Active]),
  })).filter((template) => template.key);
}

function templateByKey_(keyValue) {
  const key = textInput_(keyValue, 50, true);
  const template = templates_().find((item) => item.key === key && item.active);
  if (!template || !template.subject || !template.body) throw new Error("Active email template is missing or incomplete.");
  return template;
}

function emailTargets_(payload) {
  const ids = Array.isArray(payload.recordIds)
    ? [...new Set(payload.recordIds.map(recordId_))]
    : [];
  const all = registrations_();
  if (ids.length) {
    if (ids.length > APP_.MAX_EMAIL_BATCH) throw new Error(`Send in groups of ${APP_.MAX_EMAIL_BATCH} or fewer.`);
    const lookup = new Map(all.map((record) => [record.id, record]));
    return ids.map((id) => {
      const record = lookup.get(id);
      if (!record) throw new Error("A selected registration could not be found.");
      return record;
    });
  }
  const query = filters_(payload.filters || {});
  if (!query.grade && !query.committee && !query.paymentStatus && !query.allocated && !query.previousMUN) {
    throw new Error("Select at least one filter before sending to a group.");
  }
  return all.filter((record) => matchesFilters_(record, query));
}

function validateEmailPrerequisite_(templateKey, record) {
  if (templateKey === "payment_confirmation" && record["Payment Status"] !== "Verified") {
    throw new Error("Payment confirmation can only be sent after payment is verified.");
  }
  if (templateKey === "allocation" && !record["Allocation Committee"]) {
    throw new Error("Allocation email can only be sent after a committee is assigned.");
  }
}

function mergeTemplate_(text, record) {
  const replacements = {
    fullName: record["Full Name"],
    grade: record["Grade"],
    committee: record["Allocation Committee"],
    countryPortfolio: record["Country/Portfolio"],
    paymentReference: `${record["Full Name"]} — Grade ${record["Grade"]}`,
  };
  return String(text).replace(/\{\{([a-zA-Z]+)\}\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(replacements, key) ? replacements[key] : match,
  );
}

function deskRecord_(record) {
  return {
    id: record.id,
    fullName: record["Full Name"],
    grade: record["Grade"],
    section: record["Section"],
    committee: record["Allocation Committee"],
    day1: dateText_(record["Day 1 Check-in"]),
    day2: dateText_(record["Day 2 Check-in"]),
    day3: dateText_(record["Day 3 Check-in"]),
  };
}

function checkIn_(admin, day, predicate) {
  return withWriteLock_(() => {
    const found = registrations_().find(predicate);
    if (!found || found["Payment Status"] !== "Verified") {
      throw new Error("No verified delegate found for this code or search.");
    }
    const columnName = `Day ${day} Check-in`;
    const latest = findRegistrationRow_(found.id);
    const existing = latest.record[columnName];
    if (existing) {
      appendAudit_(admin, "CHECK_IN_DUPLICATE", found.id, `Day ${day}; original ${existing}`);
      return { status: "duplicate", firstCheckInAt: existing, delegate: deskRecord_(latest.record) };
    }
    const timestamp = new Date();
    latest.sheet.getRange(latest.rowNumber, latest.headers[columnName] + 1).setValue(timestamp);
    const time = dateText_(timestamp);
    appendAudit_(admin, "CHECK_IN", found.id, `Day ${day}`);
    const updated = Object.assign({}, latest.record, { [columnName]: time });
    return { status: "checked-in", firstCheckInAt: time, delegate: deskRecord_(updated) };
  });
}

function filters_(input) {
  const allowedSort = ["Full Name", "Grade", "Preferred Committee", "Payment Status"];
  const grade = input.grade ? grade_(input.grade) : "";
  const paymentStatus = input.paymentStatus ? textInput_(input.paymentStatus, 20, true) : "";
  if (paymentStatus && !["Pending", "Verified", "Rejected"].includes(paymentStatus)) {
    throw new Error("Choose a supported payment status.");
  }
  return {
    query: textInput_(input.query, 80, false).toLowerCase(),
    grade,
    committee: textInput_(input.committee, 120, false),
    paymentStatus,
    allocated: ["yes", "no"].includes(String(input.allocated || "")) ? String(input.allocated) : "",
    previousMUN: textInput_(input.previousMUN, 30, false),
    sortBy: allowedSort.includes(input.sortBy) ? input.sortBy : "Full Name",
    sortDirection: input.sortDirection === "desc" ? "desc" : "asc",
  };
}

function matchesFilters_(record, filters) {
  if (filters.query) {
    const haystack = `${record["Full Name"]} ${record["School Email"]} ${record.id}`.toLowerCase();
    if (!haystack.includes(filters.query)) return false;
  }
  if (filters.grade && String(record["Grade"]) !== String(filters.grade)) return false;
  if (filters.committee && record["Preferred Committee"] !== filters.committee) return false;
  if (filters.paymentStatus && record["Payment Status"] !== filters.paymentStatus) return false;
  if (filters.allocated === "yes" && !record["Allocation Committee"]) return false;
  if (filters.allocated === "no" && record["Allocation Committee"]) return false;
  if (filters.previousMUN && record["Previous MUN Experience"].toLowerCase() !== filters.previousMUN.toLowerCase()) return false;
  return true;
}

function settings_() {
  const data = table_(APP_.SHEETS.SETTINGS, APP_.SETTINGS_HEADERS);
  const values = {};
  data.rows.forEach((row) => {
    const key = displayCell_(row[data.headers.Key]);
    if (key) values[key] = displayCell_(row[data.headers.Value]);
  });
  return values;
}

function setting_(key) {
  return settings_()[key] || "";
}

function setSetting_(key, value) {
  const data = table_(APP_.SHEETS.SETTINGS, APP_.SETTINGS_HEADERS);
  const index = data.rows.findIndex((row) => displayCell_(row[data.headers.Key]) === key);
  if (index < 0) {
    data.sheet.appendRow([sheetCell_(key), sheetCell_(value), ""]);
  } else {
    data.sheet.getRange(index + 2, data.headers.Value + 1).setValue(sheetCell_(value));
  }
}

function assertOwnerRemains_(data, changedIndex, newRole, newActive) {
  let activeOwners = 0;
  data.rows.forEach((row, index) => {
    if (index === changedIndex) {
      if (newRole === "Owner" && newActive) activeOwners += 1;
      return;
    }
    if (displayCell_(row[data.headers.Role]) === "Owner" && bool_(row[data.headers.Active])) {
      activeOwners += 1;
    }
  });
  if (activeOwners < 1) throw new Error("At least one active Owner must remain.");
}

function appendAudit_(admin, action, targetId, details) {
  const data = table_(APP_.SHEETS.AUDIT, APP_.AUDIT_HEADERS);
  data.sheet.appendRow([
    new Date(),
    sheetCell_(admin.email),
    sheetCell_(textInput_(action, 60, true)),
    sheetCell_(textInput_(targetId, 100, true)),
    sheetCell_(textInput_(details, 240, false)),
  ]);
}

function appendEmailLog_(admin, templateKey, recordId, status) {
  const data = table_(APP_.SHEETS.EMAIL_LOG, APP_.EMAIL_LOG_HEADERS);
  data.sheet.appendRow([
    new Date(),
    sheetCell_(admin.email),
    sheetCell_(templateKey),
    sheetCell_(recordId),
    sheetCell_(status),
  ]);
}

function withWriteLock_(callback) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) throw new Error("Another update is in progress. Try again.");
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}

function consumeRateLimit_(admin, action, maximum, seconds) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) throw new Error("Action is busy. Try again.");
  try {
    const cache = CacheService.getScriptCache();
    const key = `rate:${digestKey_(admin.email + ":" + action)}`;
    const count = Number(cache.get(key) || "0");
    if (count >= maximum) throw new Error("Rate limit reached. Wait before trying again.");
    cache.put(key, String(count + 1), seconds);
  } finally {
    lock.releaseLock();
  }
}

function sessionKey_(emailAddress) {
  return `session:${digestKey_(emailAddress)}`;
}

function digestKey_(value) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value)
    .map((byte) => (byte + 256).toString(16).slice(-2))
    .join("");
}

function uniqueQrToken_() {
  const existing = new Set(registrations_().map((record) => record["QR Token"]));
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const token = Utilities.getUuid().replace(/-/g, "").toLowerCase();
    if (!existing.has(token)) return token;
  }
  throw new Error("Could not create a unique check-in token. Try again.");
}

function newRecordId_() {
  return `rec_${Utilities.getUuid().replace(/-/g, "").toLowerCase()}`;
}

function recordId_(value) {
  const id = textInput_(value, 40, true);
  if (!/^rec_[a-f0-9]{32}$/.test(id)) throw new Error("Invalid registration ID.");
  return id;
}

function dayNumber_(value) {
  const day = Number(value);
  if (![1, 2, 3].includes(day)) throw new Error("Choose Day 1, Day 2, or Day 3.");
  return day;
}

function committeeName_(value, allowBlank) {
  const name = textInput_(value, 120, !allowBlank);
  if (allowBlank && !name) return "";
  if (!committees_().some((committee) => committee.name === name)) {
    throw new Error("Choose a committee from the configured list.");
  }
  return name;
}

function grade_(value) {
  const grade = Number(value);
  if (!Number.isInteger(grade) || grade < 8 || grade > 12) {
    throw new Error("Grade must be between 8 and 12.");
  }
  return String(grade);
}

function email_(value) {
  const emailAddress = textInput_(value, 254, true).toLowerCase();
  if (!isValidEmail_(emailAddress)) throw new Error("Enter a valid email address.");
  return emailAddress;
}

function normalizeEmailCell_(value) {
  const emailAddress = displayCell_(value).trim().toLowerCase();
  return isValidEmail_(emailAddress) ? emailAddress : "";
}

function isValidEmail_(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ""));
}

function phone_(value) {
  const phone = textInput_(value, 30, true);
  if (!/^[+()0-9 .-]{6,30}$/.test(phone)) throw new Error("Enter a valid contact number.");
  return phone;
}

function textInput_(value, maximumLength, required) {
  if (value != null && !["string", "number", "boolean"].includes(typeof value)) {
    throw new Error("Invalid input value.");
  }
  const text = String(value == null ? "" : value)
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (required && !text) throw new Error("A required field is missing.");
  if (text.length > maximumLength) throw new Error(`Text must be ${maximumLength} characters or fewer.`);
  return text;
}

function formAnswer_(value) {
  if (Array.isArray(value)) return value.join(", ");
  return value == null ? "" : value;
}

function safeFormScreenshot_(value) {
  const text = textInput_(formAnswer_(value), 1000, false);
  if (!text) return "";
  if (/^https:\/\/(?:drive\.google\.com|docs\.google\.com)(?:\/|$)/i.test(text)) return text;
  if (/^[A-Za-z0-9_-]{10,}$/.test(text)) return `https://drive.google.com/file/d/${text}/view`;
  return "";
}

function multilineInput_(value, maximumLength) {
  if (value != null && typeof value !== "string") throw new Error("Invalid template body.");
  const text = String(value == null ? "" : value)
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim();
  if (text.length > maximumLength) throw new Error(`Text must be ${maximumLength} characters or fewer.`);
  return text;
}

function sheetCell_(value) {
  const text = String(value == null ? "" : value);
  return /^\s*[=+\-@]/.test(text) ? `'${text}` : text;
}

function displayCell_(value) {
  if (value instanceof Date) return dateText_(value);
  const text = String(value == null ? "" : value);
  return /^'\s*[=+\-@]/.test(text) ? text.slice(1).trim() : text.trim();
}

function maskStudentId_(value) {
  const id = String(value || "");
  return id ? `••••${id.slice(-4)}` : "";
}

function maskPhone_(value) {
  const phone = String(value || "");
  const digits = phone.replace(/\D/g, "");
  return digits ? `••••••${digits.slice(-2)}` : "";
}

function safeScreenshotUrl_(value) {
  const url = displayCell_(value);
  if (!url) return "";
  return /^https:\/\/(?:drive\.google\.com|docs\.google\.com)(?:\/|$)/i.test(url) ? url : "";
}

function bool_(value) {
  return value === true || String(value).trim().toLowerCase() === "true" || String(value).trim() === "1";
}

function dateText_(value) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return displayCell_(value);
  return Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");
}

function csvCell_(value) {
  let text = value instanceof Date ? dateText_(value) : String(value == null ? "" : value);
  if (/^\s*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
