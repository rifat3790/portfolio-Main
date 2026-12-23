# 👑 REFAYET HOSSEN — Executive Full-Stack Portfolio, CMS & Financial Operating System

<p align="center">
  <img src="https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/QuickChart_API-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white" alt="QuickChart API" />
  <img src="https://img.shields.io/badge/Telegram_Bot-26A5E4?style=for-the-badge&logo=telegram&logoColor=white" alt="Telegram Bot" />
  <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
</p>

---

## 🌟 Executive Overview

**Refayet Hossen Executive OS** is an ultra-luxury web platform, bespoke Content Management System (CMS), and real-time Financial Operating System designed for **Refayet Hossen** (Software Engineer & Full-Stack Digital Architect). 

It seamlessly pairs high-art editorial visual typography with high-performance Next.js 16 App Router architecture, real-time MongoDB database persistence, QuickChart PNG visual infographic generators, multi-channel staggered notification dispatches (Email & Telegram), and an advanced Machine Learning financial intelligence engine.

---

## ⚡ Key System Architecture

```
  ┌─────────────────────────────────────────────────────────────────────────────┐
  │                         REFAYET HOSSEN PLATFORM                              │
  └──────────────────────┬───────────────────────────────┬──────────────────────┘
                         │                               │
        ┌────────────────┴──────────────┐   ┌────────────┴──────────────┐
        │   Public Editorial Portfolio   │   │ Executive Admin Dashboard │
        └────────────────┬──────────────┘   └────────────┬──────────────┘
                         │                               │
      ┌──────────────────┼──────────────────┐            ├─ 💼 Personal Wallet Operating System
      │                  │                  │            ├─ 🤖 AI Financial Copilot Engine
  🔮 Layouts         💬 AI Chat        📊 Projects       ├─ 🔔 Staggered 5-Slot Dispatch Hub
  Engine              Assistant         & Journal        ├─ 📈 QuickChart Infographic Generator
                                                         └─ 📅 1st-of-Month Auto-Month Lifecycle
```

---

## 🔮 1. Public Portfolio

- **Everything comes from MongoDB.** Projects, services, skills, experience, testimonials, articles, page headings, process, FAQs, menu and SEO are edited in `/admin` and go live on the next visit.
- **Static pages.** `src/lib/site.ts` loads the content once; pages are prerendered and refreshed after each admin save.
- **Images.** Uploads stay in MongoDB, and `/media/...` serves them as resized WebP files with permanent caching (`src/lib/media.ts`).
- **Pages.** `/`, `/work`, `/work/[slug]`, `/blog`, `/blog/[slug]`, in dark and light themes.
- **Motion.** CSS scroll-driven animations and View Transitions, with no animation library.

### Admin

`src/app/admin/config.ts` describes every form. To add a field, add it to the Mongoose model and to that file.

---

## 💼 2. Personal Wealth & AI Financial Operating System (`Personal Wallet`)

A 100% dynamic, MongoDB-backed 9-subtab executive financial operating system:

### 📊 Key Wallet Subtabs & Features

1. **📊 Single Month Ledger & 31-Day Heatmap Matrix:**
   - Real-time tracking of Salary, Freelance Revenues, Addons, Bonuses, and Expenses.
   - Interactive 31-Day expenditure timeline with no-spend streak indicators and peak outlay highlights.

2. **🌐 Global Summary & Lifetime Capital Ledger:**
   - Multi-month performance ledger table with gross inflows, outflows, savings margins, and health status badges.
   - Global Portfolio Capital Allocation & Asset Reserve HUD (`Liquid Savings + Asset Valuation - Active Liabilities`).

3. **📈 Smart Analytics & 4-Week Monthly Phase Breakdown:**
   - Dynamic 4-week phase breakdown (Week 1: Days 1–7, Week 2: Days 8–14, Week 3: Days 15–21, Week 4: Days 22–31).
   - Peak spending velocity detector and Peak Single Spending Date HUD (`exact date, amount, and top item`).

4. **🏦 Wealth Vault & Net Worth Asset Coverage Radar:**
   - Live asset management (Bank Deposits, Equities, Workstation Gear) with automated growth rate tracking and asset-to-liability coverage ratios.

5. **🤖 AI Executive Copilot & Monte Carlo Risk Forecast:**
   - **Monte Carlo 3-Tier Risk Forecast**: 1,000-iteration statistical simulation projecting Optimistic (-20% spend), Expected (current pace), and Conservative (+25% spend) month-end cash.
   - **FIRE Freedom Roadmap Timeline**: Calculates Financial Independence (FIRE) target numbers and zero-income living runway months.

6. **🎯 Category Budget Limits & Over-Spending Warnings:**
   - Strict 8 core sector budget caps (`Food`, `Rent`, `Utility`, `Gadgets`, `Server`, `Entertainment`, `Parents`, `Other`).
   - Unlisted custom expenses automatically map into the `Utility` sector cap, maintaining strict budget boundaries.

7. **📅 1st-of-Month Auto-Month Creation Engine:**
   - Automatically provisions missing month sheets on the 1st of every month (e.g. `August 2026`).
   - Auto-detects total days in month and carries over remaining net cash into `carriedOverSavings`.

8. **🔔 Staggered 5-Slot Automated Dispatch & QuickChart Infographics:**
   - **Staggered Schedules (BST)**:
     - 🌅 **9:00 AM BST**: Morning Kickoff & Daily Spending Cap Allowance.
     - 🕒 **3:00 PM BST**: Mid-Day Pace & Category Over-Spending Alerts.
     - 🕕 **6:00 PM BST**: Wealth Vault Net Worth & Active Debt Recovery Reminders.
     - 🕘 **9:00 PM BST**: AI Executive Copilot, Monte Carlo Risk & Lifestyle Guidance.
     - 🕛 **11:30 PM BST**: Day-End Closing Audit & Smart Analytics Infographics.
   - **QuickChart Image Generation**: Automatically renders PNG chart infographics for Telegram dispatches alongside HTML monospace `<pre>` table summaries.

9. **🔔 Dispatch Command Center Tab:**
   - Dedicated interactive testing hub to preview, trigger, and audit all 5 daily slots, month-end closing dispatches, and weekly reports with 1-click test buttons.

---

## 💬 3. Interactive AI Chat Assistant

- Embedded conversational AI chat widget for site visitors.
- Powered by a smart AI persona representing Refayet Hossen.
- Persists all conversation logs directly into MongoDB for admin review.

---

## 🛠️ Tech Stack & Dependencies

| Category | Technology |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router, Turbopack) |
| **Language** | TypeScript (Strict Mode) |
| **Database & ODM** | MongoDB & Mongoose |
| **Infographic Engine** | QuickChart API (PNG Chart Rendering) |
| **Styling System** | Vanilla CSS Modules with Luxury Design Tokens |
| **Animations** | CSS scroll-driven animations and View Transitions |
| **Icons** | Lucide React |
| **Push Notifications** | Telegram Bot API (`sendPhoto`, `sendMessage`), Nodemailer |
| **Auth** | JWT Tokens with HTTP-only Cookies |
| **Hosting & Edge** | Vercel Serverless & Edge Network |

---

## 🔒 Enterprise Security & Encryption Architecture

- **Bank-Grade AES-256-GCM Encryption**: All sensitive communication payloads, token structures, and configuration keys are protected using native AES-256-GCM authenticated encryption with dynamic Initialization Vectors (IV) and 128-bit authentication tags.
- **Server-Side Zero-Knowledge Isolation**: Database credentials, SMTP tokens, and Push Bot secrets are restricted strictly to server-side runtime environments (`process.env`), keeping client-side bundles 100% clean and zero-leak.
- **HTTP-Only JWT Authentication**: Executive Admin routes enforce HTTP-Only, SameSite strict JWT cookie verification to prevent CSRF, XSS, or unauthorized API access.

---

## 🚀 Installation & Local Setup

### 2. Install Dependencies & Launch
```bash
# Install package dependencies
npm install

# Run local development server
npm run dev
```

Visit `http://localhost:3000` for the main portfolio, or `http://localhost:3000/admin` for the Executive Admin Portal & Financial OS.

---

## 🎨 Design

The site is a small shop: projects hang on a rail, services sit on a watch dial, the process is a receipt, the portrait is a fitting-room mirror that comes together from slices and the contact form is a parcel label. Colours are CSS variables at the top of `src/app/(site)/site.css` (public site) and `src/app/admin/admin.css` (admin and wallet).

- **Headlines** are set in Anybody (`src/fonts`, Open Font License). `src/lib/wide.ts` changes the letter width so every line fills its column, and does so on the server, so nothing moves while the page loads.
- **Motion** is one loop in `src/app/(site)/_ui/Motion.tsx`. It writes a few CSS variables (scroll progress, swing angle) and the CSS does the rest. Visitors who prefer reduced motion get the finished page without it.
- **Silk** (`_ui/Silk.tsx`) is a small WebGL shader at a third of the resolution. It stops when it is off screen.
- **Loaded only when needed:** Lenis (smooth wheel scrolling, desktop) and Matter.js (the skills box).

## ☁️ Deploying on Vercel

Set `MONGODB_URI` for **Production and Preview**: pages are built from the database, so a build without it fails. Also set `JWT_SECRET` (long and random), `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `CRON_SECRET`.
