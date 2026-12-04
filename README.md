# Wasia World — Global Visa Consultancy & AI + Human Hybrid Team

Wasia World একটি পূর্ণাঙ্গ ফুল-স্ট্যাক ভিসা কনসালটেন্সি প্ল্যাটফর্ম, যেখানে পাবলিক ভিসা পোর্টাল, অ্যাডমিন CRM ও অ্যাকাউন্টিং, Meta Social Hub এবং ২০টি সার্ভার-সাইড AI এজেন্ট + ৩ জন হিউম্যান কলিং এজেন্টের সমন্বয়ে তৈরি **AI + Human Hybrid Team HQ** যুক্ত রয়েছে।

---

## ১. টেকনোলজি স্ট্যাক (Tech Stack)

- **ফ্রন্টেন্ড ও ফ্রেমওয়ার্ক:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Motion (`motion/react`), React Markdown
- **ব্যাকএন্ড ও API লেয়ার:** Next.js Route Handlers (`/api/*`), সার্ভার-সাইড Bearer সেশন ও গ্র্যানুলার RBAC (`src/lib/adminAuth.ts`, `src/lib/permissions.ts`)
- **ডেটা ও ফাইল স্টোরেজ:** Google Sheets + Google Drive (`google-apps-script/Code.gs` v2.5 — ১৮টি শিট ট্যাব ও ৯টি ড্রাইভ ফোল্ডার)
- **AI ইঞ্জিন:** সার্ভার-সাইড `@google/genai` (`gemini-2.5-flash` ও `gemini-2.5-pro`) — সব আউটপুট স্ট্রাকচার্ড বাংলায়
- **সোশ্যাল ও নোটিফিকেশন:** Meta Graph API v22.0+ (Facebook Page, Instagram Business, Lead Ads Webhook, Ads) এবং Web Push (VAPID) + PWA Service Worker

---

## ২. Google Sheets, Google Drive ও Apps Script সেটআপ

1. একটি Google Sheet তৈরি করুন (যেমন: `WasiaWorld_MasterDB`) এবং **Extensions → Apps Script** খুলুন।
2. `google-apps-script/Code.gs` (v2.5)-এর সম্পূর্ণ কোড কপি করে পেস্ট ও সেভ করুন।
3. **Project Settings → Script Properties**-এ একটি নতুন প্রপার্টি যোগ করুন:
   - **Property:** `APPS_SCRIPT_SECRET`
   - **Value:** আপনার শক্তিশালী গোপন কী (Vercel/সার্ভারের `APPS_SCRIPT_SECRET`-এর সাথে হুবহু মিল থাকতে হবে)।
4. **ফ্রেশ সেটআপ:** `setupWasiaWorldFreshBackend` ফাংশন রান করুন (১৮টি ট্যাব ও ৯টি Drive ফোল্ডার অটো তৈরি হবে)।
   - **বিদ্যমান শিট আপগ্রেড:** কোনো ডেটা না হারিয়ে নতুন `AiTasks`, `CallingQueue` ও `AiKnowledgeBase` ট্যাব যোগ করতে `upgradeDatabaseSchema` রান করুন অথবা অ্যাডমিন প্যানেলের **Settings → Repair Schema & Storage** (`repair_schema_and_storage`) বাটনে ক্লিক করুন।
5. **Deploy → New deployment** (বা বিদ্যমান ডিপ্লয়মেন্টে **Manage deployments → Edit → New version**) থেকে **Web app** হিসেবে ডিপ্লয় করুন (`Execute as: Me`, `Who has access: Anyone`) এবং `/exec` URL-টি `APPS_SCRIPT_URL` হিসেবে সেট করুন।

**১৮টি Google Sheet ট্যাব:**
`Settings`, `Countries`, `Leads`, `Students`, `Partners`, `PartnerLedger`, `Payments`, `Notices`, `Blogs`, `SuccessStories`, `Employees`, `Attendance`, `Marketing`, `PushSubscribers`, `AuditLogs`, `AiTasks`, `CallingQueue`, `AiKnowledgeBase`

---

## ৩. Meta Social Hub ও Webhook সেটআপ

1. Meta Developer App তৈরি করে আপনার Facebook Page ও Instagram Business Account সংযুক্ত করুন।
2. প্রয়োজনীয় টোকেন ও আইডি (`META_PAGE_ID`, `META_IG_BUSINESS_ACCOUNT_ID`, `META_PAGE_ACCESS_TOKEN`, `META_AD_ACCOUNT_ID`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN`) সার্ভার এনভায়রনমেন্ট ভেরিয়েবলে যোগ করুন।
3. Meta App → **Webhooks → Page**-এ Callback URL হিসেবে `https://<your-domain>/api/webhooks/meta` এবং Verify Token হিসেবে `META_WEBHOOK_VERIFY_TOKEN` বসিয়ে `leadgen` ইভেন্ট সাবস্ক্রাইব করুন।
   - প্রতিটি ওয়েবহুক রিকোয়েস্ট সার্ভার-সাইডে `X-Hub-Signature-256` HMAC দিয়ে যাচাই হয়।

---

## ৪. এনভায়রনমেন্ট ভেরিয়েবল তালিকা (`.env.example`)

লোকাল ডেভেলপমেন্টের জন্য `.env.example` কপি করে `.env.local` তৈরি করুন এবং প্রোডাকশনে (Vercel / Cloud Run) সার্ভার-সাইড Environment Variables হিসেবে নিচের ভেরিয়েবলগুলো সেট করুন (কোনো গোপন মান কখনো ব্রাউজার বা কোডে হার্ডকোড করবেন না):

| ভেরিয়েবল নাম | স্কোপ | কাজের বিবরণ |
|---|---|---|
| `APPS_SCRIPT_URL` | Server-only | Google Apps Script Web App-এর `/exec` URL |
| `APPS_SCRIPT_SECRET` | Server-only | Apps Script-এর `Script Properties`-এর সাথে ম্যাচ করা শেয়ার্ড সিক্রেট |
| `ADMIN_BOOTSTRAP_EMAIL` | Server-only | Super Admin লগইন ইমেইল |
| `ADMIN_BOOTSTRAP_PIN` | Server-only | Super Admin লগইন পিন (কমপক্ষে ৪ ডিজিট/অক্ষর) |
| `ADMIN_SESSION_SECRET` | Server-only | অ্যাডমিন Bearer সেশন টোকেন সাইন করার গোপন কী (কমপক্ষে ১৬ অক্ষর) |
| `GEMINI_API_KEY` | Server-only | AI Team HQ-এর ২০টি এজেন্ট ও পাইপলাইন চালানোর জন্য Google Gemini API কী |
| `AI_AUTO_TRIAGE_LEADS` | Server-only | নতুন লিড এলেই `Main Receptionist` অটো-ট্রায়াজ চলবে কি না (`false` ডিফল্ট — কস্ট গার্ড) |
| `META_PAGE_ID` | Server-only | Facebook Page ID (পাবলিশ, ইনবক্স ও Lead Ads) |
| `META_IG_BUSINESS_ACCOUNT_ID` | Server-only | Instagram Business Account ID |
| `META_PAGE_ACCESS_TOKEN` | Server-only | Meta Graph API সার্ভার-সাইড অ্যাক্সেস টোকেন |
| `META_AD_ACCOUNT_ID` | Server-only | Meta Ads রিপোর্টিংয়ের জন্য Ad Account ID |
| `META_APP_SECRET` | Server-only | Meta Webhook-এর `X-Hub-Signature-256` HMAC যাচাইয়ের সিক্রেট |
| `META_WEBHOOK_VERIFY_TOKEN` | Server-only | Meta Webhook ভেরিফিকেশন টোকেন |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Public | ব্রাউজার Web Push সাবস্ক্রিপশনের পাবলিক VAPID কী |
| `VAPID_PRIVATE_KEY` | Server-only | Web Push ব্রডকাস্ট পাঠানোর প্রাইভেট VAPID কী |
| `VAPID_SUBJECT` | Server-only | VAPID কন্টাক্ট ইমেইল (যেমন: `mailto:info@yourdomain.com`) |
| `SOCIAL_WEBHOOK_URL` | Server-only (ঐচ্ছিক) | Make.com / n8n সোশ্যাল অটোমেশন ওয়েবহুক URL |
| `AUTOMATION_WEBHOOK_URL` | Server-only (ঐচ্ছিক) | লিড/হাজিরা/ভিসা ইভেন্ট ফরোয়ার্ড করার ওয়েবহুক URL |
| `AUTOMATION_WEBHOOK_SECRET` | Server-only (ঐচ্ছিক) | অটোমেশন ওয়েবহুক অথেনটিকেশন সিক্রেট |
| `REVALIDATE_SECRET` | Server-only | `/api/revalidate` অন-ডিমান্ড ISR রিভ্যালিডেশন টোকেন |
| `NEXT_PUBLIC_SITE_URL` | Public | প্রোডাকশন ডোমেইন URL (SEO, sitemap ও push লিংকের জন্য) |

---

## ৫. AI + Human Hybrid Team HQ ব্যবহারের নিয়ম

অ্যাডমিন ড্যাশবোর্ডের (`/admin`) **AI Team HQ** ট্যাবে Super Admin ফুল অ্যাক্সেস পাবেন এবং অন্যান্য স্টাফদের জন্য `ai_team.view`, `ai_team.run_tasks`, `ai_team.approve_tasks`, `ai_team.calling_queue`, `ai_team.manage_kb` পারমিশন দিয়ে অ্যাক্সেস নিয়ন্ত্রণ করা যাবে।

### সাব-ভিউসমূহ
1. **Executive Ops:** ১-ক্লিকে আজকের **CEO Daily Executive Brief** তৈরি (Copy, Print/PDF ও `.txt` ডাউনলোডসহ), **Finance Manager** ক্যাশ-ফ্রি (`bKash` / `Bank Transfer`) রিকনসিলিয়েশন ও ক্যাশ-ফ্লো অ্যালার্ট, **HR Manager** হাজিরা ও হিউম্যান কলিং টিম ইনসেন্টিভ বিশ্লেষণ, এবং ১-ক্লিক **Developer → QA** চেইনড অডিট।
2. **Pipelines (৪টি লাইভ অটোমেশন):**
   - **Pipeline A (Social Content Factory → Meta):** Researcher → Content Planner → Writer → Designer → Video Editor চেইন; আউটপুট `needs_approval` অবস্থায় সেভ হয় এবং অ্যাপ্রুভ হলেই Facebook/Instagram-এ পোস্ট বা শিডিউল করা যায়।
   - **Pipeline B (CRM → Calling Queue → Sales Closer):** সর্বোচ্চ ৫টি নতুন লিড সিঙ্ক করে বাংলা কল স্ক্রিপ্ট তৈরি ও Human Calling Agent 1, 2, 3-এর মধ্যে লোড ব্যালান্স; আগ্রহী লিড ১ ক্লিকে Sales Closer ব্রিফে হস্তান্তর।
   - **Pipeline C (Visa & Fraud/Compliance Audit):** ক্লায়েন্টের পাসপোর্ট মেয়াদ, ডকুমেন্ট চেকলিস্ট ও প্রোফাইল বিশ্লেষণ (বাধ্যতামূলক `needs_approval`)।
   - **Pipeline D (Lead Auto-Triage):** নতুন `/api/leads` বা Meta Lead Ads লিডে `Main Receptionist` অটো-ট্রায়াজ (ডিফল্টভাবে বন্ধ; AI Team HQ টগল বা `AI_AUTO_TRIAGE_LEADS=true` দিয়ে চালু করা যায়)।
3. **Organogram:** ২০টি AI এজেন্ট ও ৩ জন হিউম্যান কলিং এজেন্টের রিপোর্টিং স্ট্রাকচার।
4. **Agent Runner:** যেকোনো এজেন্ট বেছে নিয়ে লাইভ ডিপার্টমেন্ট ডেটা ও ক্লায়েন্ট ডসিয়ার কনটেক্সটসহ বাংলায় টাস্ক রান।
5. **Task Log & Approvals:** সব AI টাস্কের আউটপুট দেখা এবং `needs_approval` টাস্ক Approve/Reject করা।
6. **Calling Queue:** Human Calling Agent 1, 2, 3-এর কল লিস্ট, AI স্ক্রিপ্ট ও স্ট্যাটাস আপডেট।
7. **Knowledge Base:** দেশ ও ভিসাভিত্তিক নিয়মকানুন সংরক্ষণ, যা এজেন্ট রান করার সময় স্বয়ংক্রিয়ভাবে ইনজেক্ট হয়।

### Human-in-the-Loop ও নিরাপত্তা নীতি
- **বাধ্যতামূলক অ্যাপ্রুভাল (`needs_approval`):** Finance, Legal/Compliance ও Public Social Content-এর কোনো আউটপুট অ্যাডমিন অনুমোদন ছাড়া অটো-ফাইনাল বা Meta-তে অটো-পাবলিশ হয় না।
- **সার্ভার-সাইড সিক্রেট:** `GEMINI_API_KEY`, `META_PAGE_ACCESS_TOKEN`, `APPS_SCRIPT_SECRET` ও অ্যাডমিন সিক্রেট কেবল সার্ভার-সাইডে থাকে।

---

## ৬. লোকাল ডেভেলপমেন্ট ও ভেরিফিকেশন কমান্ড

```bash
npm install
npm run dev          # লোকাল ডেভ সার্ভার (http://localhost:3000)
npm run lint         # TypeScript স্ট্রিক্ট টাইপ-চেক (tsc --noEmit)
npm run build        # প্রোডাকশন বিল্ড
```

---

## ৭. প্রোডাকশন লাইভ লঞ্চ চেকলিস্ট

1. **সার্ভার এনভায়রনমেন্ট ভেরিয়েবল:** `APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET`, `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PIN`, `ADMIN_SESSION_SECRET`, `GEMINI_API_KEY`, `NEXT_PUBLIC_SITE_URL` এবং (প্রয়োজন অনুযায়ী) `META_*` ও `VAPID_*` সেট করুন।
2. **কস্ট গার্ড:** শুরুতে `AI_AUTO_TRIAGE_LEADS=false` রেখে ম্যানুয়ালি টেস্ট করুন; প্রয়োজন হলে পরে AI Team HQ টগল থেকে চালু করুন।
3. **Google Apps Script v2.5 ডিপ্লয় ও স্কিমা রিপেয়ার:** `Code.gs` আপডেট করে **New version** ডিপ্লয় করুন, এরপর `/admin` → **Settings** → **Repair Schema & Storage** চালিয়ে ১৮টি ট্যাব (`AiTasks`, `CallingQueue`, `AiKnowledgeBase` সহ) ও ৯টি Drive ফোল্ডার `OK` আছে কি না যাচাই করুন।
4. **RBAC ও অ্যাপ্রুভাল টেস্ট:** একটি নন-অ্যাডমিন স্টাফ অ্যাকাউন্ট দিয়ে লগইন করে পারমিশন এবং Super Admin দিয়ে `needs_approval` অ্যাপ্রুভাল ফ্লো যাচাই করুন।
5. **পাবলিক ফ্লো স্মোক-টেস্ট:** `/`, `/apply`, `/track`, `/countries/[slug]` এবং `/admin` প্রোডাকশন ডোমেইনে যাচাই করুন।