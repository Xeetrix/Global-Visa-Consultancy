/**
 * ============================================================================
 * Global Visa Consultancy — Google Apps Script Backend (Sheets + Drive + Alerts)
 * ============================================================================
 * ধাপ ১: Google Sheet -> Extensions -> Apps Script -> এই ফাইলটি পেস্ট করুন।
 * ধাপ ২: প্রথমে setupDatabaseTabs() এবং setupDriveFolders() রান করুন।
 * ধাপ ৩: Project Settings -> Script Properties-এ API_SECRET ও ADMIN_ALERT_EMAIL দিন।
 * ধাপ ৪: Deploy -> New deployment -> Web app (Execute as: Me, Access: Anyone)।
 */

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
  ],
};

var ALLOWED_PAYMENT_METHODS = ['bKash', 'Bank Transfer'];

/**
 * ওয়ান-ক্লিক সেটআপ: ১০টি ট্যাব ও হেডার তৈরি করে এবং প্রাথমিক Settings বসায়।
 */
function setupDatabaseTabs() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var now = new Date().toISOString();

  Object.keys(TAB_SCHEMAS).forEach(function (tabName) {
    var sheet = ss.getSheetByName(tabName);
    if (!sheet) {
      sheet = ss.insertSheet(tabName);
    }
    var headers = TAB_SCHEMAS[tabName];
    var existingHeader = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    if (!existingHeader[0]) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
    }
  });

  var settingsSheet = ss.getSheetByName('Settings');
  if (settingsSheet.getLastRow() < 2) {
    var defaults = [
      ['company_name', 'Global Visa Consultancy', 'গ্লোবাল ভিসা কনসালটেন্সি', 'brand', now],
      ['tagline', 'Cross-border study, work & residency advisory', 'আন্তর্জাতিক স্টাডি, ওয়ার্ক ও রেসিডেন্সি কনসালটেন্সি', 'brand', now],
      ['logo_url', '', '', 'brand', now],
      ['phone', '+880 1700-000000', '+৮৮০ ১৭০০-০০০০০০', 'contact', now],
      ['whatsapp_number', '8801700000000', '8801700000000', 'contact', now],
      ['email', 'info@example-visaconsultancy.com', 'info@example-visaconsultancy.com', 'contact', now],
      ['address', 'House 12, Road 4, Banani, Dhaka 1213, Bangladesh', 'বাড়ি ১২, রোড ৪, বনানী, ঢাকা ১২১৩, বাংলাদেশ', 'contact', now],
      ['office_hours', 'Sat–Thu, 10:00 AM – 7:00 PM', 'শনি–বৃহস্পতি, সকাল ১০টা – সন্ধ্যা ৭টা', 'contact', now],
      ['facebook_url', 'https://facebook.com', 'https://facebook.com', 'social', now],
      ['youtube_url', 'https://youtube.com', 'https://youtube.com', 'social', now],
      ['linkedin_url', 'https://linkedin.com', 'https://linkedin.com', 'social', now],
      ['hero_title', 'Structured study & work visas across South Korea, Europe, and the UK.', 'দক্ষিণ কোরিয়া, ইউরোপ ও যুক্তরাজ্যে নির্ভরযোগ্য স্টাডি ও ওয়ার্ক ভিসা প্রসেসিং।', 'hero', now],
      ['hero_subtitle', 'Transparent documentation, verified embassy filing, and live online passport status tracking from counselling to flight.', 'স্বচ্ছ ডকুমেন্টেশন, নির্ভুল অ্যাম্বাসি ফাইলিং এবং কাউন্সেলিং থেকে ফ্লাইট পর্যন্ত লাইভ অনলাইন স্ট্যাটাস ট্র্যাকিং।', 'hero', now],
      ['whatsapp_menu_intro', 'Welcome! Reply with a number: 1. South Korea  2. Europe  3. UK', 'স্বাগতম! আপনার পছন্দের নম্বরটি লিখুন: ১. কোরিয়া  ২. ইউরোপ  ৩. ইউকে', 'automation', now],
      ['footer_disclaimer', 'All payments are accepted strictly via verified bKash Merchant or Corporate Bank Transfer with an official receipt.', 'সকল পেমেন্ট শুধুমাত্র ভেরিফায়েড বিকাশ বা অফিসিয়াল ব্যাংক ট্রান্সফারের মাধ্যমে রিসিটসহ গ্রহণ করা হয়।', 'legal', now],
    ];
    settingsSheet.getRange(2, 1, defaults.length, 5).setValues(defaults);
  }

  Logger.log('Database tabs initialized successfully.');
}

/**
 * ওয়ান-ক্লিক সেটআপ: Google Drive-এ ৫টি স্ট্যান্ডার্ড ফোল্ডার তৈরি করে Script Properties-এ সেভ করে।
 */
function setupDriveFolders() {
  var props = PropertiesService.getScriptProperties();
  var rootName = 'VisaConsultancy_Drive';
  var roots = DriveApp.getFoldersByName(rootName);
  var root = roots.hasNext() ? roots.next() : DriveApp.createFolder(rootName);

  var mapping = {
    DRIVE_FOLDER_LOGOS: 'Logos & Branding',
    DRIVE_FOLDER_STUDENTS: 'Students',
    DRIVE_FOLDER_MARKETING: 'Marketing',
    DRIVE_FOLDER_NOTICES: 'Notices & Circulars',
    DRIVE_FOLDER_EMPLOYEES: 'Employee Docs',
  };

  props.setProperty('DRIVE_ROOT_FOLDER_ID', root.getId());

  Object.keys(mapping).forEach(function (propKey) {
    var folderName = mapping[propKey];
    var iter = root.getFoldersByName(folderName);
    var folder = iter.hasNext() ? iter.next() : root.createFolder(folderName);
    if (propKey === 'DRIVE_FOLDER_LOGOS' || propKey === 'DRIVE_FOLDER_NOTICES') {
      folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    }
    props.setProperty(propKey, folder.getId());
    Logger.log(propKey + ' (' + folderName + '): ' + folder.getId());
  });
}

function verifySecret_(secret) {
  var expected = PropertiesService.getScriptProperties().getProperty('API_SECRET');
  if (!expected) return false;
  return String(secret || '') === String(expected);
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function readSheetObjects_(tabName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var obj = {};
    var nonEmpty = false;
    for (var j = 0; j < headers.length; j++) {
      var val = values[i][j];
      if (val !== '' && val !== null && val !== undefined) nonEmpty = true;
      obj[headers[j]] = val instanceof Date ? val.toISOString() : val;
    }
    if (nonEmpty) rows.push(obj);
  }
  return rows;
}

function upsertRow_(tabName, idKey, record) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) throw new Error('Sheet not found: ' + tabName);
  var headers = TAB_SCHEMAS[tabName];
  var values = sheet.getDataRange().getValues();
  var idCol = headers.indexOf(idKey);
  var targetRow = -1;

  if (idCol >= 0 && record[idKey]) {
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][idCol]) === String(record[idKey])) {
        targetRow = i + 1;
        break;
      }
    }
  }

  var rowValues = headers.map(function (h) {
    var v = record[h];
    if (v === undefined || v === null) return '';
    if (typeof v === 'object') return JSON.stringify(v);
    return v;
  });

  if (targetRow > 0) {
    sheet.getRange(targetRow, 1, 1, headers.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }
  return record;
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
  if (!verifySecret_(params.secret)) {
    return jsonResponse_({ ok: false, error: 'Unauthorized' });
  }

  var resource = params.resource || 'public_bundle';

  try {
    if (resource === 'public_bundle') {
      return jsonResponse_({
        ok: true,
        data: {
          settings: readSheetObjects_('Settings'),
          countries: readSheetObjects_('Countries'),
          notices: readSheetObjects_('Notices'),
          blogs: readSheetObjects_('Blogs'),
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
          payments: readSheetObjects_('Payments'),
          notices: readSheetObjects_('Notices'),
          blogs: readSheetObjects_('Blogs'),
          employees: readSheetObjects_('Employees'),
          attendance: readSheetObjects_('Attendance'),
          marketing: readSheetObjects_('Marketing'),
        },
      });
    }

    if (resource === 'track') {
      var q = String(params.query || '').trim().toLowerCase();
      if (!q) return jsonResponse_({ ok: false, error: 'Query required' });
      var students = readSheetObjects_('Students');
      var match = students.filter(function (s) {
        return (
          String(s.passport_no || '').trim().toLowerCase() === q ||
          String(s.phone || '').replace(/\D/g, '').endsWith(q.replace(/\D/g, ''))
        );
      })[0];
      if (!match) {
        var leads = readSheetObjects_('Leads');
        var leadMatch = leads.filter(function (l) {
          return (
            String(l.passport_no || '').trim().toLowerCase() === q ||
            String(l.phone || '').replace(/\D/g, '').endsWith(q.replace(/\D/g, ''))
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
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!verifySecret_(body.secret)) {
      return jsonResponse_({ ok: false, error: 'Unauthorized' });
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
      data.created_at = now;
      upsertRow_('Payments', 'receipt_no', data);
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === 'save_settings') {
      var entries = Array.isArray(data) ? data : [];
      entries.forEach(function (entry) {
        entry.updated_at = now;
        upsertRow_('Settings', 'key', entry);
      });
      return jsonResponse_({ ok: true, count: entries.length });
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

    if (action === 'upload_file') {
      var props = PropertiesService.getScriptProperties();
      var folderKeyMap = {
        logos: 'DRIVE_FOLDER_LOGOS',
        students: 'DRIVE_FOLDER_STUDENTS',
        marketing: 'DRIVE_FOLDER_MARKETING',
        notices: 'DRIVE_FOLDER_NOTICES',
        employees: 'DRIVE_FOLDER_EMPLOYEES',
      };
      var folderId = props.getProperty(folderKeyMap[data.bucket] || 'DRIVE_FOLDER_STUDENTS');
      if (!folderId) throw new Error('Target Drive folder ID not configured. Run setupDriveFolders() first.');
      var parent = DriveApp.getFolderById(folderId);
      if (data.subfolder) {
        var subIter = parent.getFoldersByName(data.subfolder);
        parent = subIter.hasNext() ? subIter.next() : parent.createFolder(data.subfolder);
      }
      var bytes = Utilities.base64Decode(data.base64Content);
      var blob = Utilities.newBlob(bytes, data.mimeType || 'application/octet-stream', data.fileName);
      var file = parent.createFile(blob);
      return jsonResponse_({
        ok: true,
        data: {
          fileId: file.getId(),
          fileName: file.getName(),
          url: file.getUrl(),
        },
      });
    }

    if (action === 'whatsapp_menu') {
      var choice = String(data.selection || '').trim();
      var menuMap = {
        '1': 'South Korea — D-2/D-4 Study & E-7 Work pathways. Visit /countries/south-korea for full eligibility & 10 FAQs.',
        '2': 'Europe (Schengen) — Germany Opportunity Card, EU Blue Card & Italy/EU Study pathways. Visit /countries/europe.',
        '3': 'United Kingdom — Skilled Worker & UK University Admissions. Visit /countries/united-kingdom.',
      };
      return jsonResponse_({
        ok: true,
        reply: menuMap[choice] || 'Reply with: 1. Korea  2. Europe  3. UK',
      });
    }

    return jsonResponse_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

/**
 * Time-Driven Trigger (প্রতিদিন সকাল ১০:১৫): অনুপস্থিত কর্মীদের অ্যালার্ট পাঠায়।
 */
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
