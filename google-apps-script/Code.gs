/**
 * ============================================================================
 * Visa Consultancy Master Backend — Google Apps Script (v2.3)
 * ============================================================================
 * বিদ্যমান VisaConsultancy_MasterDB আপগ্রেড করার নিয়ম (কোনো ডেটা হারাবে না!):
 * ধাপ ১: আপনার Google Sheet -> Extensions -> Apps Script -> এই ফাইলটি পেস্ট করে Save করুন।
 * ধাপ ২: Project Settings (গিয়ার আইকন) -> Script Properties-এ চেক করুন:
 *        Property: API_SECRET (অথবা APPS_SCRIPT_SECRET)
 *        Value: আপনার Vercel-এর APPS_SCRIPT_SECRET-এর হুবহু একই মান।
 * ধাপ ৩: ফাংশন ড্রপডাউন থেকে `upgradeDatabaseSchema` সিলেক্ট করে Run করুন।
 *        (এটি পুরোনো কোনো রো না মুছেই শুধু অনুপস্থিত ট্যাব, নতুন কলাম ও Plain Text ফরম্যাট ঠিক করবে।)
 * ধাপ ৪: Deploy -> Manage deployments -> Edit (পেন্সিল) -> Version: "New version" -> Deploy দিন।
 *        (Execute as: Me | Who has access: Anyone — এতে আপনার আগের /exec URL একই থাকবে!)
 */

var SCRIPT_VERSION = '2.3';

var TAB_SCHEMAS = {
  Settings: ['key', 'value', 'value_bn', 'category', 'updated_at'],
  Countries: [
    'slug',
    'name_en',
    'name_bn',
    'region',
    'visa_types',
    'processing_time',
    'tuition_or_fee_range',
    'intake_months',
    'short_summary_en',
    'short_summary_bn',
    'requirements_json',
    'faqs_json',
    'cover_image_url',
    'featured',
    'status',
    'updated_at',
    'visa_programs_json',
  ],
  Leads: [
    'lead_id',
    'created_at',
    'full_name',
    'phone',
    'email',
    'passport_no',
    'target_country',
    'visa_category',
    'education_or_profile',
    'source',
    'stage',
    'assigned_to',
    'next_followup_date',
    'notes',
    'updated_at',
    'notes_log_json',
    'partner_id',
    'partner_name',
    'contract_fee_bdt',
  ],
  Students: [
    'student_id',
    'lead_id',
    'full_name',
    'phone',
    'email',
    'passport_no',
    'target_country',
    'university_or_employer',
    'visa_type',
    'current_stage',
    'status_note_public',
    'drive_folder_id',
    'drive_folder_url',
    'documents_json',
    'counselor_email',
    'created_at',
    'updated_at',
    'checklist_json',
    'notes_log_json',
    'partner_id',
    'partner_name',
    'service_partner_id',
    'university_partner_id',
    'contract_fee_bdt',
  ],
  Partners: [
    'partner_id',
    'partner_type',
    'organization_name',
    'contact_person',
    'phone',
    'email',
    'country_focus',
    'service_scope',
    'business_model',
    'rate_or_commission',
    'payout_account',
    'portal_or_doc_url',
    'status',
    'notes',
    'created_at',
    'updated_at',
  ],
  PartnerLedger: [
    'entry_id',
    'entry_date',
    'partner_id',
    'partner_name',
    'partner_type',
    'linked_client_id',
    'linked_client_name',
    'direction',
    'amount_bdt',
    'payment_method',
    'transaction_id',
    'status',
    'verified_by',
    'notes',
    'created_at',
  ],
  Payments: [
    'receipt_no',
    'payment_date',
    'student_id',
    'student_name',
    'phone',
    'purpose',
    'amount_bdt',
    'payment_method',
    'transaction_id',
    'sender_account_or_bank',
    'slip_drive_url',
    'verified_by',
    'status',
    'notes',
    'created_at',
  ],
  Notices: [
    'notice_id',
    'title_en',
    'title_bn',
    'category',
    'publish_date',
    'summary_en',
    'summary_bn',
    'attachment_drive_url',
    'is_pinned',
    'status',
  ],
  Blogs: [
    'slug',
    'title_en',
    'title_bn',
    'category',
    'country_slug',
    'excerpt_en',
    'excerpt_bn',
    'content_en',
    'content_bn',
    'cover_image_url',
    'author_name',
    'published_at',
    'status',
  ],
  SuccessStories: [
    'id',
    'applicant_name',
    'country_name_en',
    'country_name_bn',
    'visa_type',
    'approval_days',
    'institution',
    'quote_en',
    'quote_bn',
    'grant_month',
    'status',
    'photo_url',
  ],
  Employees: [
    'employee_id',
    'full_name',
    'email',
    'phone',
    'role',
    'pin_hash',
    'department',
    'assigned_tasks_json',
    'doc_folder_url',
    'status',
    'joined_at',
    'permissions_json',
  ],
  Attendance: [
    'log_id',
    'date',
    'employee_id',
    'employee_name',
    'email',
    'check_in_time',
    'check_out_time',
    'status',
    'note',
  ],
  Marketing: [
    'post_id',
    'scheduled_date',
    'platform',
    'country_focus',
    'title',
    'caption_brief',
    'asset_drive_url',
    'assigned_to',
    'status',
    'published_link',
    'external_post_id',
    'publish_log',
  ],
  PushSubscribers: [
    'sub_id',
    'endpoint',
    'p256dh',
    'auth',
    'lang',
    'device_type',
    'status',
    'created_at',
  ],
  AuditLogs: [
    'audit_id',
    'actor_email',
    'actor_name',
    'action',
    'target',
    'summary',
    'created_at',
  ],
};

var ALLOWED_PAYMENT_METHODS = ['bKash', 'Bank Transfer'];

/**
 * নিরাপদ নন-ডেস্ট্রাকটিভ আপগ্রেড: বিদ্যমান VisaConsultancy_MasterDB-এর কোনো রো না মুছেই
 * শুধু অনুপস্থিত ট্যাব ও নতুন কলাম শেষে যোগ করে এবং ফোন/সেটিংস সেল Plain Text (@) ফরম্যাট করে।
 */
function upgradeDatabaseSchema() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  Object.keys(TAB_SCHEMAS).forEach(function (tabName) {
    var desiredHeaders = TAB_SCHEMAS[tabName];
    var sheet = ss.getSheetByName(tabName);
    if (!sheet) {
      sheet = ss.insertSheet(tabName);
      sheet.getRange(1, 1, 1, desiredHeaders.length).setValues([desiredHeaders]);
      sheet.setFrozenRows(1);
      if (tabName === 'Settings') {
        sheet.getRange('B:C').setNumberFormat('@');
      }
      Logger.log('Created new tab: ' + tabName);
      return;
    }

    var lastCol = Math.max(sheet.getLastColumn(), 1);
    var currentHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
      return String(h || '').trim();
    });

    if (!currentHeaders[0]) {
      sheet.getRange(1, 1, 1, desiredHeaders.length).setValues([desiredHeaders]);
      sheet.setFrozenRows(1);
      return;
    }

    desiredHeaders.forEach(function (colName) {
      if (currentHeaders.indexOf(colName) === -1) {
        currentHeaders.push(colName);
        sheet.getRange(1, currentHeaders.length).setValue(colName);
        Logger.log('Appended column ' + colName + ' to ' + tabName);
      }
    });

    if (tabName === 'Settings') {
      sheet.getRange('B:C').setNumberFormat('@');
    } else {
      currentHeaders.forEach(function (h, idx) {
        if (h === 'phone' || h === 'whatsapp_number' || h === 'passport_no') {
          sheet.getRange(1, idx + 1, sheet.getMaxRows(), 1).setNumberFormat('@');
        }
      });
    }
  });

  SpreadsheetApp.flush();
  Logger.log('upgradeDatabaseSchema (v' + SCRIPT_VERSION + ') completed safely.');
}

/**
 * প্রথমবার ফ্রেশ শীটের জন্য — কোনো ড্যামি ডেটা ছাড়াই শুধু পরিষ্কার ট্যাব ও হেডার তৈরি করে।
 */
function setupDatabaseTabs() {
  upgradeDatabaseSchema();
}

/**
 * সেটআপ যাচাই করার হেল্পার (Apps Script এডিটর থেকে Run করে Logs দেখুন)।
 */
function checkBackendSetup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var secretInfo = getConfiguredSecretInfo_();
  Logger.log('Spreadsheet: ' + ss.getName());
  Logger.log('Script Version: ' + SCRIPT_VERSION);
  Logger.log(
    'Secret Configured: ' +
      secretInfo.configured +
      (secretInfo.propertyName ? ' (via ' + secretInfo.propertyName + ')' : ' (MISSING — set API_SECRET or APPS_SCRIPT_SECRET in Script Properties!)')
  );
  Object.keys(TAB_SCHEMAS).forEach(function (tabName) {
    var sheet = ss.getSheetByName(tabName);
    Logger.log('Tab ' + tabName + ': ' + (sheet ? Math.max(0, sheet.getLastRow() - 1) + ' rows' : 'MISSING'));
  });
}

function setupDriveFolders() {
  var props = PropertiesService.getScriptProperties();
  var rootName = 'VisaConsultancy_Drive';
  var roots = DriveApp.getFoldersByName(rootName);
  var root = roots.hasNext() ? roots.next() : DriveApp.createFolder(rootName);

  var mapping = {
    DRIVE_FOLDER_LOGOS: 'Logos & Branding',
    DRIVE_FOLDER_COUNTRIES: 'Countries & Visas',
    DRIVE_FOLDER_BLOGS: 'Blog Covers',
    DRIVE_FOLDER_STORIES: 'Success Stories',
    DRIVE_FOLDER_STUDENTS: 'Students',
    DRIVE_FOLDER_MARKETING: 'Marketing',
    DRIVE_FOLDER_NOTICES: 'Notices & Circulars',
    DRIVE_FOLDER_EMPLOYEES: 'Employee Docs',
    DRIVE_FOLDER_PARTNERS: 'Partners & B2B Agreements',
  };

  props.setProperty('DRIVE_ROOT_FOLDER_ID', root.getId());

  var publicKeys = [
    'DRIVE_FOLDER_LOGOS',
    'DRIVE_FOLDER_COUNTRIES',
    'DRIVE_FOLDER_BLOGS',
    'DRIVE_FOLDER_STORIES',
    'DRIVE_FOLDER_NOTICES',
    'DRIVE_FOLDER_MARKETING',
  ];

  Object.keys(mapping).forEach(function (propKey) {
    var folderName = mapping[propKey];
    var iter = root.getFoldersByName(folderName);
    var folder = iter.hasNext() ? iter.next() : root.createFolder(folderName);
    if (publicKeys.indexOf(propKey) !== -1) {
      folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    }
    props.setProperty(propKey, folder.getId());
    Logger.log(propKey + ' (' + folderName + '): ' + folder.getId());
  });
}

/**
 * Accepts BOTH API_SECRET and APPS_SCRIPT_SECRET in Script Properties (trimmed)
 * so Vercel & Apps Script never mismatch on property naming or trailing whitespace.
 */
function getConfiguredSecretInfo_() {
  var props = PropertiesService.getScriptProperties();
  var apiSecret = String(props.getProperty('API_SECRET') || '').trim();
  if (apiSecret) {
    return { configured: true, propertyName: 'API_SECRET', value: apiSecret };
  }
  var appsSecret = String(props.getProperty('APPS_SCRIPT_SECRET') || '').trim();
  if (appsSecret) {
    return { configured: true, propertyName: 'APPS_SCRIPT_SECRET', value: appsSecret };
  }
  return { configured: false, propertyName: '', value: '' };
}

function verifySecret_(secret) {
  var info = getConfiguredSecretInfo_();
  if (!info.configured) return false;
  var provided = String(secret || '').trim();
  return provided.length > 0 && provided === info.value;
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getOrCreateSheet_(tabName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet && TAB_SCHEMAS[tabName]) {
    sheet = ss.insertSheet(tabName);
    var headers = TAB_SCHEMAS[tabName];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    if (tabName === 'Settings') {
      sheet.getRange('B:C').setNumberFormat('@');
    }
  }
  return sheet;
}

function readSheetObjects_(tabName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getDataRange().getValues();
  var headers = values[0].map(function (h) {
    return String(h || '').trim();
  });
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var obj = {};
    var nonEmpty = false;
    for (var j = 0; j < headers.length; j++) {
      if (!headers[j]) continue;
      var val = values[i][j];
      if (val !== '' && val !== null && val !== undefined) nonEmpty = true;
      obj[headers[j]] = val instanceof Date ? val.toISOString() : val;
    }
    if (nonEmpty) rows.push(obj);
  }
  return rows;
}

function safeCellValue_(v, forceText) {
  if (v === undefined || v === null) return '';
  if (typeof v === 'object') return JSON.stringify(v);
  var str = String(v);
  if (forceText || /^[=+\-@]/.test(str)) {
    return str;
  }
  return v;
}

/**
 * Atomic single-write batch saver for Settings tab (25x faster & prevents partial saves/timeouts).
 */
function saveSettingsBatch_(entries, now) {
  var sheet = getOrCreateSheet_('Settings');
  var headers = ['key', 'value', 'value_bn', 'category', 'updated_at'];

  if (sheet.getLastRow() < 1) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  } else {
    var existingHeaders = sheet
      .getRange(1, 1, 1, Math.max(sheet.getLastColumn(), headers.length))
      .getValues()[0]
      .map(function (h) {
        return String(h || '').trim();
      });
    headers.forEach(function (colName, idx) {
      if (existingHeaders[idx] !== colName && existingHeaders.indexOf(colName) === -1) {
        sheet.getRange(1, existingHeaders.length + 1).setValue(colName);
        existingHeaders.push(colName);
      }
    });
    headers = sheet
      .getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 5))
      .getValues()[0]
      .map(function (h) {
        return String(h || '').trim();
      });
  }

  var keyCol = headers.indexOf('key');
  if (keyCol === -1) keyCol = 0;

  var existingRows = sheet.getLastRow() > 1 ? sheet.getDataRange().getValues().slice(1) : [];
  var rowMap = {};
  var orderedKeys = [];

  existingRows.forEach(function (row) {
    var k = String(row[keyCol] || '').trim();
    if (!k) return;
    if (!rowMap[k]) orderedKeys.push(k);
    var obj = {};
    headers.forEach(function (h, idx) {
      obj[h] = row[idx] !== undefined && row[idx] !== null ? String(row[idx]) : '';
    });
    rowMap[k] = obj;
  });

  entries.forEach(function (entry) {
    var k = String(entry.key || '').trim();
    if (!k) return;
    if (!rowMap[k]) orderedKeys.push(k);
    rowMap[k] = {
      key: k,
      value: entry.value !== undefined && entry.value !== null ? String(entry.value) : '',
      value_bn: entry.value_bn !== undefined && entry.value_bn !== null ? String(entry.value_bn) : '',
      category: entry.category ? String(entry.category) : 'general',
      updated_at: now,
    };
  });

  var outputMatrix = orderedKeys.map(function (k) {
    var rec = rowMap[k];
    return headers.map(function (h) {
      return safeCellValue_(rec[h], true);
    });
  });

  if (outputMatrix.length > 0) {
    var targetRange = sheet.getRange(2, 1, outputMatrix.length, headers.length);
    targetRange.setNumberFormat('@');
    targetRange.setValues(outputMatrix);
  }
  SpreadsheetApp.flush();
  return outputMatrix.length;
}

function upsertRow_(tabName, idKey, record) {
  var sheet = getOrCreateSheet_(tabName);
  if (!sheet) throw new Error('Sheet not found: ' + tabName);

  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });

  var schemaHeaders = TAB_SCHEMAS[tabName] || headers;
  schemaHeaders.forEach(function (colName) {
    if (headers.indexOf(colName) === -1) {
      headers.push(colName);
      sheet.getRange(1, headers.length).setValue(colName);
    }
  });

  var values = sheet.getDataRange().getValues();
  var idCol = headers.indexOf(idKey);
  var targetRow = -1;

  if (idCol >= 0 && record[idKey] !== undefined && record[idKey] !== '') {
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][idCol]).trim() === String(record[idKey]).trim()) {
        targetRow = i + 1;
        break;
      }
    }
  }

  var rowValues = headers.map(function (h) {
    var isTextCol =
      tabName === 'Settings' || h === 'phone' || h === 'whatsapp_number' || h === 'passport_no';
    return safeCellValue_(record[h], isTextCol);
  });

  var writeRowIndex = targetRow > 0 ? targetRow : sheet.getLastRow() + 1;
  var range = sheet.getRange(writeRowIndex, 1, 1, headers.length);
  if (tabName === 'Settings') {
    range.setNumberFormat('@');
  } else {
    headers.forEach(function (h, colIdx) {
      if (h === 'phone' || h === 'whatsapp_number' || h === 'passport_no') {
        sheet.getRange(writeRowIndex, colIdx + 1).setNumberFormat('@');
      }
    });
  }
  range.setValues([rowValues]);
  SpreadsheetApp.flush();
  return record;
}

function deleteRow_(tabName, idKey, idValue) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet || sheet.getLastRow() < 2) return false;
  var values = sheet.getDataRange().getValues();
  var headers = values[0].map(function (h) {
    return String(h || '').trim();
  });
  var idCol = headers.indexOf(idKey);
  if (idCol === -1) return false;

  for (var i = values.length - 1; i >= 1; i--) {
    if (String(values[i][idCol]).trim() === String(idValue).trim()) {
      sheet.deleteRow(i + 1);
      SpreadsheetApp.flush();
      return true;
    }
  }
  return false;
}

function dispatchAutomation_(eventName, payload) {
  var props = PropertiesService.getScriptProperties();
  var adminEmail = props.getProperty('ADMIN_ALERT_EMAIL');
  var webhookUrl = props.getProperty('WEBHOOK_URL');

  if (adminEmail) {
    try {
      var subject = '[Visa CRM] ' + eventName;
      var body = 'Event: ' + eventName + '\n\n' + JSON.stringify(payload, null, 2);
      MailApp.sendEmail(adminEmail, subject, body);
    } catch (err) {
      Logger.log('MailApp admin error: ' + err);
    }
  }

  if (eventName === 'visa.approved' && payload.email) {
    try {
      MailApp.sendEmail(
        payload.email,
        'Congratulations! Your Visa Has Been Approved',
        'Dear ' +
          (payload.full_name || 'Applicant') +
          ',\n\nCongratulations! Your visa application for ' +
          (payload.target_country || '') +
          ' has been marked as Visa Approved. Our team will contact you shortly for pre-departure briefing.\n\nWarm regards,\nAdmissions & Visa Team'
      );
    } catch (err) {
      Logger.log('MailApp applicant error: ' + err);
    }
  }

  if (webhookUrl) {
    try {
      UrlFetchApp.fetch(webhookUrl, {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({
          event: eventName,
          timestamp: new Date().toISOString(),
          data: payload,
        }),
        muteHttpExceptions: true,
      });
    } catch (err) {
      Logger.log('Webhook error: ' + err);
    }
  }
}

function doGet(e) {
  var params = (e && e.parameter) || {};
  var resource = params.resource || 'public_bundle';

  // Safe non-sensitive diagnostics endpoint (never exposes secrets or row data)
  if (resource === 'health') {
    try {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var secretInfo = getConfiguredSecretInfo_();
      var tabCounts = {};
      Object.keys(TAB_SCHEMAS).forEach(function (tabName) {
        var sh = ss.getSheetByName(tabName);
        tabCounts[tabName] = sh ? Math.max(0, sh.getLastRow() - 1) : -1;
      });
      return jsonResponse_({
        ok: true,
        data: {
          version: SCRIPT_VERSION,
          spreadsheetName: ss.getName(),
          secretConfigured: secretInfo.configured,
          secretPropertyName: secretInfo.propertyName || null,
          secretAuthorized: verifySecret_(params.secret),
          tabCounts: tabCounts,
        },
      });
    } catch (err) {
      return jsonResponse_({ ok: false, error: String(err) });
    }
  }

  if (!verifySecret_(params.secret)) {
    var info = getConfiguredSecretInfo_();
    return jsonResponse_({
      ok: false,
      error: info.configured
        ? 'Unauthorized: secret mismatch (Script Properties has ' + info.propertyName + ').'
        : 'Unauthorized: API_SECRET / APPS_SCRIPT_SECRET is not set in Apps Script -> Project Settings -> Script Properties.',
    });
  }

  try {
    if (resource === 'public_bundle') {
      return jsonResponse_({
        ok: true,
        data: {
          settings: readSheetObjects_('Settings'),
          countries: readSheetObjects_('Countries'),
          notices: readSheetObjects_('Notices'),
          blogs: readSheetObjects_('Blogs'),
          successStories: readSheetObjects_('SuccessStories'),
        },
      });
    }

    if (resource === 'admin_bundle') {
      return jsonResponse_({
        ok: true,
        data: {
          settings: readSheetObjects_('Settings'),
          countries: readSheetObjects_('Countries'),
          leads: readSheetObjects_('Leads'),
          students: readSheetObjects_('Students'),
          partners: readSheetObjects_('Partners'),
          partnerLedger: readSheetObjects_('PartnerLedger'),
          payments: readSheetObjects_('Payments'),
          notices: readSheetObjects_('Notices'),
          blogs: readSheetObjects_('Blogs'),
          successStories: readSheetObjects_('SuccessStories'),
          employees: readSheetObjects_('Employees'),
          attendance: readSheetObjects_('Attendance'),
          marketing: readSheetObjects_('Marketing'),
          pushSubscribers: readSheetObjects_('PushSubscribers'),
          auditLogs: readSheetObjects_('AuditLogs'),
        },
      });
    }

    if (resource === 'track') {
      var q = String(params.query || '').trim().toLowerCase();
      if (!q) return jsonResponse_({ ok: false, error: 'Query required' });
      var qDigits = q.replace(/\D/g, '');
      var students = readSheetObjects_('Students');
      var match = students.filter(function (s) {
        return (
          String(s.passport_no || '').trim().toLowerCase() === q ||
          String(s.student_id || '').trim().toLowerCase() === q ||
          (qDigits.length >= 6 && String(s.phone || '').replace(/\D/g, '').endsWith(qDigits))
        );
      })[0];
      if (!match) {
        var leads = readSheetObjects_('Leads');
        var leadMatch = leads.filter(function (l) {
          return (
            String(l.passport_no || '').trim().toLowerCase() === q ||
            String(l.lead_id || '').trim().toLowerCase() === q ||
            (qDigits.length >= 6 && String(l.phone || '').replace(/\D/g, '').endsWith(qDigits))
          );
        })[0];
        return jsonResponse_({ ok: true, data: leadMatch || null, source: 'lead' });
      }
      return jsonResponse_({ ok: true, data: match, source: 'student' });
    }

    if (TAB_SCHEMAS[resource]) {
      return jsonResponse_({ ok: true, data: readSheetObjects_(resource) });
    }

    return jsonResponse_({ ok: false, error: 'Unknown resource' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    var rawBody = (e && e.postData && e.postData.contents) || '{}';
    var body = JSON.parse(rawBody);
    var providedSecret = body.secret || (e && e.parameter && e.parameter.secret) || '';
    if (!verifySecret_(providedSecret)) {
      var info = getConfiguredSecretInfo_();
      return jsonResponse_({
        ok: false,
        error: info.configured
          ? 'Unauthorized: secret mismatch (Script Properties has ' + info.propertyName + ').'
          : 'Unauthorized: API_SECRET / APPS_SCRIPT_SECRET is not set in Apps Script -> Project Settings -> Script Properties.',
      });
    }

    var action = body.action;
    var data = body.data || {};
    var now = new Date().toISOString();

    if (action === 'create_lead') {
      data.lead_id = data.lead_id || 'LD-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
      data.created_at = data.created_at || now;
      data.updated_at = now;
      data.stage = data.stage || 'New Lead';
      upsertRow_('Leads', 'lead_id', data);
      dispatchAutomation_('lead.created', data);
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'upsert_lead') {
      data.updated_at = now;
      upsertRow_('Leads', 'lead_id', data);
      if (data.stage === 'Visa Approved') {
        dispatchAutomation_('visa.approved', data);
      }
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'upsert_student') {
      data.updated_at = now;
      data.created_at = data.created_at || now;
      upsertRow_('Students', 'student_id', data);
      if (data.current_stage === 'Visa Approved') {
        dispatchAutomation_('visa.approved', data);
      }
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'upsert_partner') {
      data.updated_at = now;
      data.created_at = data.created_at || now;
      upsertRow_('Partners', 'partner_id', data);
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'upsert_partner_ledger') {
      if (data.status === 'Settled' && ALLOWED_PAYMENT_METHODS.indexOf(data.payment_method) === -1) {
        return jsonResponse_({
          ok: false,
          error: 'Cash settlements are disabled. Only bKash or Bank Transfer is permitted.',
        });
      }
      data.created_at = data.created_at || now;
      upsertRow_('PartnerLedger', 'entry_id', data);
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'create_payment') {
      if (ALLOWED_PAYMENT_METHODS.indexOf(data.payment_method) === -1) {
        return jsonResponse_({
          ok: false,
          error: 'Cash payments are disabled. Only bKash or Bank Transfer is permitted.',
        });
      }
      if (!data.transaction_id) {
        return jsonResponse_({ ok: false, error: 'Transaction ID is required.' });
      }
      data.receipt_no =
        data.receipt_no || 'REC-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
      data.created_at = data.created_at || now;
      upsertRow_('Payments', 'receipt_no', data);
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'save_settings') {
      var entries = Array.isArray(data) ? data : [];
      var savedCount = saveSettingsBatch_(entries, now);
      return jsonResponse_({ ok: true, count: savedCount });
    }

    if (action === 'upsert_country') {
      data.updated_at = now;
      upsertRow_('Countries', 'slug', data);
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'upsert_notice') {
      upsertRow_('Notices', 'notice_id', data);
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'upsert_blog') {
      upsertRow_('Blogs', 'slug', data);
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'upsert_story') {
      upsertRow_('SuccessStories', 'id', data);
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'upsert_employee') {
      upsertRow_('Employees', 'employee_id', data);
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'log_attendance') {
      upsertRow_('Attendance', 'log_id', data);
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'upsert_marketing') {
      upsertRow_('Marketing', 'post_id', data);
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'upsert_push_subscriber') {
      upsertRow_('PushSubscribers', 'endpoint', data);
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'log_audit') {
      upsertRow_('AuditLogs', 'audit_id', data);
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'delete_row') {
      var allowedTabs = Object.keys(TAB_SCHEMAS);
      if (allowedTabs.indexOf(data.tab) === -1) {
        return jsonResponse_({ ok: false, error: 'Invalid tab for delete_row' });
      }
      var deleted = deleteRow_(data.tab, data.id_key, data.id_value);
      return jsonResponse_({ ok: true, deleted: deleted });
    }

    if (action === 'clear_demo_data') {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var clearTabs = [
        'Leads',
        'Students',
        'Partners',
        'PartnerLedger',
        'Payments',
        'Notices',
        'Blogs',
        'SuccessStories',
        'Marketing',
        'Attendance',
        'AuditLogs',
      ];
      if (data && data.includeCountries === true) {
        clearTabs.push('Countries');
      }
      clearTabs.forEach(function (tabName) {
        var sheet = ss.getSheetByName(tabName);
        if (sheet && sheet.getLastRow() > 1) {
          sheet.deleteRows(2, sheet.getLastRow() - 1);
        }
      });
      SpreadsheetApp.flush();
      return jsonResponse_({ ok: true, cleared: clearTabs });
    }

    if (action === 'upload_file') {
      var props = PropertiesService.getScriptProperties();
      var bucketConfig = {
        logos: { prop: 'DRIVE_FOLDER_LOGOS', label: 'Logos & Branding', isPublic: true },
        countries: { prop: 'DRIVE_FOLDER_COUNTRIES', label: 'Countries & Visas', isPublic: true },
        blogs: { prop: 'DRIVE_FOLDER_BLOGS', label: 'Blog Covers', isPublic: true },
        stories: { prop: 'DRIVE_FOLDER_STORIES', label: 'Success Stories', isPublic: true },
        marketing: { prop: 'DRIVE_FOLDER_MARKETING', label: 'Marketing', isPublic: true },
        notices: { prop: 'DRIVE_FOLDER_NOTICES', label: 'Notices & Circulars', isPublic: true },
        students: { prop: 'DRIVE_FOLDER_STUDENTS', label: 'Students', isPublic: false },
        employees: { prop: 'DRIVE_FOLDER_EMPLOYEES', label: 'Employee Docs', isPublic: false },
        partners: { prop: 'DRIVE_FOLDER_PARTNERS', label: 'Partners & B2B Agreements', isPublic: false },
      };
      var cfg = bucketConfig[data.bucket] || bucketConfig.students;
      var folderId = props.getProperty(cfg.prop);
      var parent;
      if (folderId) {
        try {
          parent = DriveApp.getFolderById(folderId);
        } catch (folderErr) {
          folderId = '';
        }
      }
      if (!parent) {
        var rootId = props.getProperty('DRIVE_ROOT_FOLDER_ID');
        var root;
        if (rootId) {
          try {
            root = DriveApp.getFolderById(rootId);
          } catch (rootErr) {
            root = null;
          }
        }
        if (!root) {
          var existingRoots = DriveApp.getFoldersByName('VisaConsultancy_Drive');
          root = existingRoots.hasNext()
            ? existingRoots.next()
            : DriveApp.createFolder('VisaConsultancy_Drive');
          props.setProperty('DRIVE_ROOT_FOLDER_ID', root.getId());
        }
        var iter = root.getFoldersByName(cfg.label);
        parent = iter.hasNext() ? iter.next() : root.createFolder(cfg.label);
        if (cfg.isPublic) {
          parent.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        }
        props.setProperty(cfg.prop, parent.getId());
      }
      if (data.subfolder) {
        var subIter = parent.getFoldersByName(data.subfolder);
        parent = subIter.hasNext() ? subIter.next() : parent.createFolder(data.subfolder);
      }
      var bytes = Utilities.base64Decode(data.base64Content);
      var mimeType = data.mimeType || 'application/octet-stream';
      var blob = Utilities.newBlob(bytes, mimeType, data.fileName);
      var file = parent.createFile(blob);
      var shouldBePublic = cfg.isPublic || data.publicAccess === true;
      if (shouldBePublic) {
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      }
      var isImage = String(mimeType).indexOf('image/') === 0;
      var fileId = file.getId();
      var directImageUrl = isImage ? 'https://lh3.googleusercontent.com/d/' + fileId + '=w1600' : '';
      return jsonResponse_({
        ok: true,
        data: {
          fileId: fileId,
          fileName: file.getName(),
          url: isImage ? directImageUrl : file.getUrl(),
          driveUrl: file.getUrl(),
          directImageUrl: directImageUrl,
        },
      });
    }

    if (action === 'whatsapp_menu') {
      var countries = readSheetObjects_('Countries').filter(function (c) {
        return String(c.status || 'Active') === 'Active';
      });
      var choiceIdx = parseInt(String(data.selection || '').trim(), 10) - 1;
      if (!isNaN(choiceIdx) && countries[choiceIdx]) {
        var chosen = countries[choiceIdx];
        return jsonResponse_({
          ok: true,
          reply:
            chosen.name_en +
            ' — ' +
            (chosen.visa_types || 'Study & Work Visa') +
            '. Processing: ' +
            (chosen.processing_time || 'Contact desk') +
            '. Guide: /countries/' +
            chosen.slug,
        });
      }
      var menuText = countries.length
        ? 'Reply with a number: ' +
          countries
            .slice(0, 8)
            .map(function (c, i) {
              return i + 1 + '. ' + c.name_en;
            })
            .join('  ')
        : 'Thank you for contacting us. Visit /apply for a free visa eligibility assessment.';
      return jsonResponse_({ ok: true, reply: menuText });
    }

    return jsonResponse_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function sendMorningAttendanceAlert() {
  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var employees = readSheetObjects_('Employees').filter(function (e) {
    return String(e.status || '').toLowerCase() === 'active';
  });
  var logs = readSheetObjects_('Attendance').filter(function (l) {
    return String(l.date) === today;
  });
  var presentEmails = {};
  logs.forEach(function (l) {
    presentEmails[String(l.email).toLowerCase()] = true;
  });

  var missing = employees.filter(function (emp) {
    return !presentEmails[String(emp.email).toLowerCase()];
  });

  if (missing.length > 0) {
    dispatchAutomation_('attendance.missing', {
      date: today,
      missing_count: missing.length,
      missing_staff: missing.map(function (m) {
        return { name: m.full_name, email: m.email, department: m.department };
      }),
    });
  }
}
