# Wasia World — নতুন Google অ্যাকাউন্টে সম্পূর্ণ ফ্রেশ ব্যাকএন্ড সেটআপ গাইড (v2.4)

এই গাইডটি অনুসরণ করে আপনি মাত্র **৫ মিনিটে** আপনার নতুন Google অ্যাকাউন্টে সম্পূর্ণ নতুন **Google Sheet ডাটাবেজ (`WasiaWorld_MasterDB`)**, **Google Drive স্টোরেজ (`WasiaWorld_Drive`)** এবং **সুপারফাস্ট Apps Script (v2.4)** চালু করতে পারবেন।

---

## ধাপ ১: নতুন Google অ্যাকাউন্টে মাস্টার শিট তৈরি করুন
1. আপনার নতুন Google অ্যাকাউন্টে লগইন করে [sheets.new](https://sheets.new) খুলুন।
2. উপরের বাম কোনায় শিরোনাম পরিবর্তন করে নাম দিন: **`WasiaWorld_MasterDB`**।

---

## ধাপ ২: Apps Script (v2.4) কোড বসান
1. ওই Google Sheet-এর মেনু থেকে **Extensions → Apps Script** ক্লিক করুন।
2. এডিটরে আগে থেকে থাকা `function myFunction() {}` মুছে ফেলুন।
3. এই প্রজেক্টের `google-apps-script/Code.gs` ফাইলের **সম্পূর্ণ কোড** কপি করে পেস্ট করুন।
4. উপরের প্রজেক্টের নাম দিন **`WasiaWorld Backend`** এবং **Ctrl + S (Save)** চাপুন।

---

## ধাপ ৩: সিক্রেট কী (Secret Key) সেট করুন
1. বাম পাশের মেনু থেকে **Project Settings** (গিয়ার আইকন ⚙️)-এ ক্লিক করুন।
2. নিচে স্ক্রল করে **Script Properties** সেকশনে **Add script property** ক্লিক করুন:
   - **Property:** `APPS_SCRIPT_SECRET`
   - **Value:** আপনার পছন্দমতো একটি শক্তিশালী সিক্রেট কী দিন (যেমন: `WasiaWorld_Live_2026_Secret99` — কোনো বাড়তি স্পেস দেবেন না)।
3. **Save script properties** ক্লিক করুন।

---

## ধাপ ৪: ১ ক্লিকে ১৫টি ডাটাবেজ ট্যাব ও ৯টি Drive ফোল্ডার তৈরি করুন
1. বাম পাশের **Editor (`<>`)** আইকনে ফিরে আসুন।
2. উপরের টুলবারের ফাংশন ড্রপডাউন থেকে **`setupWasiaWorldFreshBackend`** সিলেক্ট করুন।
3. **Run (▶)** বাটনে ক্লিক করুন।
4. প্রথমবার Google অনুমতি চাইলে: **Review Permissions → আপনার নতুন Gmail অ্যাকাউন্ট → Advanced → Go to WasiaWorld Backend (unsafe) → Allow** ক্লিক করুন।
5. নিচে Execution Log-এ দেখতে পাবেন:
   - সব **১৫টি ডাটাবেজ ট্যাব** তৈরি হয়ে গেছে (`Settings`, `Countries`, `Leads`, `Students`, `Partners`, `PartnerLedger`, `Payments`, `Notices`, `Blogs`, `SuccessStories`, `Employees`, `Attendance`, `Marketing`, `PushSubscribers`, `AuditLogs`)।
   - আপনার নতুন Google Drive-এ **`WasiaWorld_Drive`** ফোল্ডারের ভেতরে সব **৯টি সাব-ফোল্ডার** তৈরি হয়ে গেছে এবং ওয়েবসাইটের ৬টি মিডিয়া ফোল্ডার অটোমেটিক পাবলিক শেয়ার হয়ে গেছে!

---

## ধাপ ৫: Web App ডিপ্লয় করুন এবং Vercel-এ যুক্ত করুন
1. Apps Script-এর ডান কোনায় **Deploy → New deployment** ক্লিক করুন।
2. গিয়ার আইকন থেকে **Web app** সিলেক্ট করুন:
   - **Description:** `Wasia World v2.4 Production`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
3. **Deploy** ক্লিক করুন এবং পাওয়া **`https://script.google.com/macros/s/.../exec`** URL-টি কপি করুন।
4. এবার আপনার **Vercel Project → Settings → Environment Variables**-এ যান এবং নিচের ৩টি ভ্যারিয়েবল আপডেট করুন:
   - `APPS_SCRIPT_URL` = নতুন কপি করা `/exec` URL
   - `APPS_SCRIPT_SECRET` = ধাপ ৩-এ দেওয়া হুবহু একই সিক্রেট কী
   - `API_SECRET` = ধাপ ৩-এ দেওয়া হুবহু একই সিক্রেট কী
5. Vercel → **Deployments** ট্যাবে গিয়ে সর্বশেষ ডিপ্লয়মেন্টের ৩-ডট মেনু থেকে **Redeploy** ক্লিক করুন।

---

## ধাপ ৬: ড্যাশবোর্ড থেকে লাইভ ভেরিফিকেশন
1. আপনার লাইভ ওয়েবসাইটের `/admin` প্যানেলে লগইন করুন।
2. **Settings** ট্যাবে গিয়ে উপরের **"হেলথ চেক চালান (Run Health Check)"** বাটনে ক্লিক করুন।
3. সবুজ স্ট্যাটাসে দেখতে পাবেন:
   - সংযোগ: **Connected (`WasiaWorld_MasterDB` · v2.4)**
   - স্কিমা: **১৫/১৫ ট্যাব সিঙ্কড**
   - স্টোরেজ: **৯/৯ Google Drive ফোল্ডার সচল**
4. এরপর **Website CMS → Countries**-এ গিয়ে যেকোনো দেশের কভার ফটো আপলোড করে Save করলেই অ্যাডমিন ও পাবলিক ওয়েবসাইট উভয় জায়গায় সুপারফাস্ট লোড হতে দেখবেন!
