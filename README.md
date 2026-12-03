# Wasia World — Global Visa Consultancy

Full-stack Next.js (App Router) & Google Sheets / Apps Script visa consultancy platform featuring:

- **Public Website:** Multi-visa country explorer (Student, Work, Tourist, Business, Family, Custom), 60-second eligibility assessment, online visa application desk, live file status tracker, client stories, and bilingual (English / বাংলা) support.
- **Admin CRM & Operations Workspace:** Lead & Student/Worker/Client pipeline, Accounting & Receipts, Attendance & HR, Partner Agents, Media & Social Hub, CMS Country Builder, and Role-Based Access Control (RBAC).
- **AI + Human Hybrid Team HQ:** Modular server-side Gemini (`@google/genai`) command center with full agency organogram, Human-in-the-Loop approvals for Finance/Compliance/Public Content, Human Calling Queue, and AI Knowledge Base synced to Google Sheets (`AiTasks`, `CallingQueue`, `AiKnowledgeBase`).

## Environment Variables
Copy `.env.example` to `.env.local` and configure `GEMINI_API_KEY`, `APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET`, and admin session secrets.