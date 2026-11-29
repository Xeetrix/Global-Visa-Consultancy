# ধাপ ১: Google Sheet, Google Drive, Apps Script ও Vercel সেটআপ গাইড (বাংলা)

এই গাইডটি অনুসরণ করে মাত্র ১০ মিনিটেই আপনার লাইভ ব্যাকএন্ড (Google Sheet + Google Drive + Apps Script) এবং Vercel হোস্টিং চালু করতে পারবেন।

---

## ১. Google Sheet ও Google Apps Script সেটআপ (ওয়ান-ক্লিক)

1. আপনার Google Drive-এ একটি নতুন **Google Sheet** তৈরি করুন (যেমন নাম দিন: `VisaConsultancy_MasterDB`)।
2. উপরের মেনু থেকে **Extensions → Apps Script** ওপেন করুন।
3. ডিফল্ট কোড মুছে ফেলে এই রিপোজিটরির `google-apps-script/Code.gs` ফাইলটির সম্পূর্ণ কোড কপি করে পেস্ট করুন এবং **Save** করুন।
4. উপরের ফাংশন ড্রপডাউন থেকে **`setupDatabaseTabs`** সিলেক্ট করে **Run** বাটনে ক্লিক করুন (প্রথমবার Google পারমিশন চাইলে Allow দিন)। এতে ১০টি ট্যাব (`Settings`, `Countries`, `Leads`, `Students`, `Payments`, `Notices`, `Blogs`, `Employees`, `Attendance`, `Marketing`) ও সব কলাম হেডার স্বয়ংক্রিয়ভাবে তৈরি হয়ে যাবে।
5. এরপর ফাংশন ড্রপডাউন থেকে **`setupDriveFolders`** সিলেক্ট করে **Run** করুন। এতে আপনার Google Drive-এ `VisaConsultancy_Drive` ফোল্ডারের ভেতর ৫টি ফোল্ডার (`Logos & Branding`, `Students`, `Marketing`, `Notices & Circulars`, `Employee Docs`) তৈরি হয়ে তাদের Folder ID স্বয়ংক্রিয়ভাবে Script Properties-এ সেভ হয়ে যাবে।

---

## ২. Script Properties কনফিগারেশন

Apps Script-এর বাম সাইডবার থেকে **Project Settings (⚙️) → Script Properties → Add script property**-এ নিচের কী-গুলো যোগ করুন:

- `API_SECRET`: একটি শক্তিশালী গোপন পাসওয়ার্ড (যেমন ৩২ ক্যারেক্টারের র‍্যান্ডম স্ট্রিং)
- `ADMIN_ALERT_EMAIL`: যে ইমেইলে নতুন লিড ও সকালের Attendance Alert আসবে
- `WEBHOOK_URL` *(ঐচ্ছিক)*: Make.com / n8n / WhatsApp Cloud API ওয়েবহুক URL (না দিলেও ফ্রি ইমেইল অ্যালার্ট কাজ করবে)

---

## ৩. Apps Script ওয়েব অ্যাপ হিসেবে ডিপ্লয়

1. উপরে ডানদিকে **Deploy → New deployment** ক্লিক করুন।
2. Type সিলেক্ট করুন **Web app**।
3. **Execute as:** `Me`
4. **Who has access:** `Anyone` *(চিন্তা নেই, `API_SECRET` ছাড়া কোনো রিকোয়েস্ট গ্রহণ হবে না)*।
5. **Deploy** ক্লিক করে প্রাপ্ত **Web app URL** কপি করুন।

---

## ৪. সকালের Employee Attendance Alert (Time-Driven Trigger)

1. Apps Script-এর বাম সাইডবার থেকে **Triggers (⏰) → Add Trigger** ক্লিক করুন।
2. Function: **`sendMorningAttendanceAlert`**
3. Event source: **Time-driven** → **Day timer** → **10am to 11am**।
4. Save করুন। প্রতিদিন নির্ধারিত সময়ের মধ্যে কোনো অ্যাক্টিভ কর্মী Attendance না দিলে স্বয়ংক্রিয়ভাবে এডমিন ইমেইল ও ওয়েবহুকে অ্যালার্ট চলে যাবে।

---

## ৫. Vercel-এ Environment Variables বসানো

GitHub-এ কোড পুশ করে Vercel-এ ইম্পোর্ট করার পর **Project Settings → Environment Variables**-এ বসান:

- `APPS_SCRIPT_URL` = আপনার Apps Script Web App URL
- `APPS_SCRIPT_SECRET` = Apps Script-এর `API_SECRET`-এর সাথে হুবহু একই ভ্যালু
- `ADMIN_BOOTSTRAP_EMAIL` = আপনার প্রধান অ্যাডমিন ইমেইল
- `ADMIN_BOOTSTRAP_PIN` = আপনার প্রধান অ্যাডমিন PIN (কমপক্ষে ৪–৮ ডিজিট)
- `AUTOMATION_WEBHOOK_URL` = *(ঐচ্ছিক)* Make.com / n8n Webhook URL
- `REVALIDATE_SECRET` = কন্টেন্ট আপডেটে তাৎক্ষণিক ISR ক্যাশ রিফ্রেশের গোপন কী
- `NEXT_PUBLIC_SITE_URL` = আপনার ডোমেইন URL (যেমন `https://yourdomain.com`)
