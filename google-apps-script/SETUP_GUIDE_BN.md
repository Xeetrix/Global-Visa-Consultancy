# গাইড: বিদ্যমান `VisaConsultancy_MasterDB` আপগ্রেড (v2.2), Web Push, Meta API ও Vercel চূড়ান্ত চেকলিস্ট (বাংলায়)

আপনার `VisaConsultancy_MasterDB` Google Sheet এবং Vercel যেহেতু ইতিমধ্যেই যুক্ত আছে, তাই কোনো ডেটা না মুছেই সিস্টেমটি **v2.2**-এ আপগ্রেড ও কানেকশন ১০০% সচল করার সহজ ধাপ নিচে দেওয়া হলো।

---

## ধাপ ১: আপনার বিদ্যমান `VisaConsultancy_MasterDB` আপগ্রেড ও কানেকশন ফিক্স (২ মিনিট — কোনো ডেটা হারাবে না!)

1. আপনার বিদ্যমান **`VisaConsultancy_MasterDB`** Google Sheet-এ যান → **Extensions → Apps Script** খুলুন।
2. এই প্রজেক্টের নতুন **`google-apps-script/Code.gs` (v2.2)** ফাইলটির পুরো কোড কপি করে Apps Script এডিটরে রিপ্লেস করে **Save (Ctrl+S)** করুন।
3. **সবচেয়ে গুরুত্বপূর্ণ — Secret ম্যাচিং চেক করুন (Unauthorized সমস্যার স্থায়ী সমাধান!):**
   - Apps Script-এর বামদিকের **Project Settings (⚙️ গিয়ার আইকন)** → নিচে **Script Properties** → **Edit script properties** ক্লিক করুন।
   - Property Name: **`API_SECRET`** *(অথবা `APPS_SCRIPT_SECRET` — v2.2 দুটোই সাপোর্ট করে!)*
   - Value: আপনার Vercel-এর `APPS_SCRIPT_SECRET`-এর **হুবহু একই মান** (কোনো বাড়তি স্পেস ছাড়া) বসিয়ে **Save script properties** দিন।
4. উপরের ফাংশন ড্রপডাউন থেকে **`upgradeDatabaseSchema`** সিলেক্ট করে **Run** করুন, তারপর **`checkBackendSetup`** Run করে Execution Log-এ `Secret Configured: true` দেখাচ্ছে কিনা নিশ্চিত হোন।
5. **New Version ডিপ্লয় করুন (URL বদলাবেন না!):**
   - ডানদিকে উপরে **Deploy → Manage deployments** ক্লিক করুন।
   - বর্তমান Web App-এর পাশে **Edit (পেন্সিল আইকন)** ক্লিক করুন।
   - নিশ্চিত করুন: **Execute as: `Me`**, **Who has access: `Anyone`**।
   - **Version** ড্রপডাউন থেকে **`New version`** সিলেক্ট করে **Deploy** বাটনে ক্লিক করুন।
   - *(নিশ্চিত করুন Vercel-এর `APPS_SCRIPT_URL`-টি `/exec` দিয়ে শেষ হয়েছে, `/dev` দিয়ে নয়!)*

---

## ধাপ ২: ভিজিটর ও অ্যাপ ইউজারদের জন্য Push Notification (VAPID Keys — ফ্রি)

নতুন কোনো নোটিশ বা ব্লগ পাবলিশ করলেই যেন সবার মোবাইল ও ব্রাউজারে সাথে সাথে নোটিফিকেশন যায়:

1. আপনার কম্পিউটারের টার্মিনালে (অথবা যেকোনো Node.js পরিবেশে) নিচের কমান্ডটি রান করুন:
   ```bash
   npx web-push generate-vapid-keys
   ```
2. এটি আপনাকে একটি **Public Key** এবং একটি **Private Key** দেবে।
3. Vercel → **Project Settings → Environment Variables**-এ নিচের ৩টি ভেরিয়েবল যোগ করুন:
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` = *(আপনার পাওয়া Public Key)*
   - `VAPID_PRIVATE_KEY` = *(আপনার পাওয়া Private Key — গোপন রাখবেন)*
   - `VAPID_SUBJECT` = `mailto:info@yourdomain.com` *(আপনার অফিশিয়াল ইমেইল)*

---

## ধাপ ৩: সরাসরি Facebook Page ও Instagram-এ পোস্ট পাবলিশ (Meta Graph API)

1. আপনার Instagram অ্যাকাউন্টটিকে **Business Account**-এ সুইচ করে আপনার অফিশিয়াল **Facebook Page**-এর সাথে লিংক করুন।
2. [developers.facebook.com](https://developers.facebook.com)-এ একটি **Business** অ্যাপ তৈরি করুন।
3. **Meta Business Settings → Users → System Users**-এ একটি Admin System User বানিয়ে আপনার Facebook Page, Instagram Account এবং অ্যাপ অ্যাসাইন করুন।
4. **Generate New Token**-এ নিচের পারমিশনগুলো টিক দিয়ে স্থায়ী টোকেন তৈরি করুন:
   - `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`, `instagram_content_publish`
5. Vercel Environment Variables-এ যোগ করুন:
   - `META_PAGE_ID`
   - `META_IG_BUSINESS_ACCOUNT_ID`
   - `META_PAGE_ACCESS_TOKEN`

---

## ধাপ ৪: LinkedIn / YouTube / WhatsApp ওয়েবহুক (ঐচ্ছিক)

- Make.com বা n8n-এ ফ্রি Webhook তৈরি করে Vercel-এ `SOCIAL_WEBHOOK_URL` ও `AUTOMATION_WEBHOOK_URL` হিসেবে বসাতে পারবেন।

---

## ধাপ ৫: Vercel রি-ডিপ্লয় ও লাইভ চেক

1. Vercel-এ নতুন এনভায়রনমেন্ট ভেরিয়েবলগুলো যোগ করে **Redeploy** দিন।
2. এডমিন প্যানেলে লগইন করে **`Settings & Branding`** থেকে আপনার আসল ফোন নম্বর (EN ও বাংলা), হোয়াটসঅ্যাপ ও ঠিকানা সেভ করে সাথে সাথে মূল ওয়েবসাইট রিফ্রেশ করে লাইভ আপডেট দেখুন।
3. লাইভ বিজনেস শুরু করার সময় **`Settings → Clear Demo Data`** দিয়ে সব টেস্ট ডেটা এক ক্লিকে মুছে ফেলুন।
4. **`Team & Access`** থেকে স্টাফদের যোগ করে ৪৯+ ক্ষুদ্র অ্যাকশন-ভিত্তিক পারমিশন চেকবক্স সেট করুন।
