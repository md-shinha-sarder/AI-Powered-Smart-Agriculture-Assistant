# AI-Powered-Smart-Agriculture-Assistant

### Crop Disease Detection and Intelligent Farming Recommendation System

![React](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite-20232A?logo=react&logoColor=61DAFB)
![CSS](https://img.shields.io/badge/Styling-Custom%20CSS-1572B6?logo=css3&logoColor=white)
![Node.js](https://img.shields.io/badge/Backend-Node.js%20%2B%20Vercel%20API-1B5E20?logo=nodedotjs&logoColor=white)
![Supabase](https://img.shields.io/badge/Database-Supabase%20PostgreSQL-1F3A7A?logo=postgresql&logoColor=white)
![AI](https://img.shields.io/badge/AI-OpenRouter%20%7C%20Gemini-6A3D9A)
![Course](https://img.shields.io/badge/CSE%204104-Software%20Development%20III-B36B00)

A web application that helps farmers identify possible plant-leaf diseases from a photo and get simple, practical crop-care guidance in a Bangla-friendly interface.


> **Important:** This tool gives early information only. It is not a replacement for a professional agricultural diagnosis. When an image is unclear or the confidence is low, the app advises users to consult a local agricultural extension officer, especially before using any pesticide.

---
 
## Table of Contents

1. [Project Information](#project-information)
2. [Team Info Box](#team-info-box)
3. [Overview](#overview)
4. [Features](#features)
5. [Technology Stack](#technology-stack)
6. [System Architecture](#system-architecture)
7. [How a Diagnosis Works](#how-a-diagnosis-works)
8. [Database Design (ER Diagram)](#database-design-er-diagram)
9. [User Roles and Use Cases](#user-roles-and-use-cases)
10. [Requirements Summary](#requirements-summary)
11. [Planned REST API](#planned-rest-api)
12. [Project Structure](#project-structure)
13. [Getting Started](#getting-started)
14. [Project Documents](#project-documents)
15. [Scope and Limitations](#scope-and-limitations)
16. [Project Plan](#project-plan)
17. [Similar Systems and Research](#similar-systems-and-research)
18. [References](#references)

---

## Project Information

| | |
|---|---|
| **Project Title** | AI-Powered Smart Agriculture Assistant: Crop Disease Detection and Intelligent Farming Recommendation System |
| **Team Name** | 7E-T11 |
| **Course** | CSE 4104 – Software Development III |
| **University** | Northern University of Business and Technology Khulna (NUBT) |
| **Section** | 7E |
| **Submitted To** | Md. Riaz Mahmud, Assistant Professor, Dept. of CSE |
| **Status** | Implemented: bcrypt/JWT email/password authentication and guest mode, AI diagnosis, chat, history, profile and admin panel. Ready for Vercel deployment with hosted PostgreSQL configuration. |

---

## Team Info Box

| Photo | Name | Student ID | Role | GitHub |
|---|---|---|---|---|
| <img src="https://plain-apac-prod-public.komododecks.com/202611/16/ycVLTQggVgcgR1ygFYup/image.jpg" width="100" alt="Md Hanif Sheikh"/> | **Md Hanif Sheikh** | 11230321379 | Team Leader | [@hanif100391](https://github.com/hanif100391) |
| <img src="https://plain-apac-prod-public.komododecks.com/202611/16/wd2OiiKyWwJHzqct3nH9/image.webp" width="100" alt="Md Shinha Sarder"/> | **Md Shinha Sarder** | 11230321372 | Member | [@md-shinha-sarder](https://github.com/md-shinha-sarder) |
| <img src="https://plain-apac-prod-public.komododecks.com/202611/16/piNxvE007q3fC6GIcRAl/image.jpg" width="100" alt="Md Haris Sheikh"/> | **Md Haris Sheikh** | 11230321378 | Member | [@harisbd202-lang](https://github.com/harisbd202-lang) |

---

## Overview

Farmers often notice spots, discolouration or wilting on their crops but cannot tell quickly whether it is a disease, a pest or a nutrient problem. Many diseases look alike, and an agricultural expert is not always nearby. Some farmers end up guessing and spraying pesticides that were never needed.

The AI-Powered Smart Agriculture Assistant gives a quick first opinion. A user uploads or captures a photo of a leaf and selects the crop. The system analyses the image with a multimodal AI model and returns:

- a likely disease, or a healthy result
- a confidence level
- a short, plain-language explanation of the visible symptoms
- prevention and care tips from a curated Bangladeshi crop knowledge base

The app also offers fertilizer, watering and cultivation guidance, a farming chat assistant, and a saved diagnosis history for registered users. The first version focuses on a limited set of crops commonly grown in Bangladesh.

**Why AI?** Many crop diseases have similar visual symptoms, and leaf colour, spot patterns, lighting and backgrounds vary a lot. A fixed rule-based program struggles with this. A multimodal AI model can read the photo and explain what it sees. The app combines the AI result with a curated local knowledge base so the guidance stays relevant. Because AI can be wrong, every result shows a confidence level.

---

## Features

- **Leaf photo upload or camera capture** with crop selection
- **AI-based disease detection** (likely disease or healthy result)
- **Confidence level** shown with every result
- **Symptom explanation** in simple language
- **Prevention and care tips** from the knowledge base
- **Farming recommendations:** fertilizer, watering and cultivation guidance
- **Farming chat assistant** for common questions (Bangla or English)
- **Diagnosis history:** save, view and delete past diagnoses (registered users)
- **Bangla and English interface**
- **Low-confidence guidance:** advises seeing a local agricultural extension officer
- **Guest mode:** try a diagnosis without an account (results are not saved)
- **Admin area:** manage crops, diseases, tips and user accounts

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, React Router, Lucide Icons, Custom CSS (`frontend/src/styles/app.css`) |
| Backend | Node.js HTTP server (`backend/index.js`) & Vercel Serverless Functions (`api/`) |
| Authentication | bcrypt password hashing + JWT (email/password, guest mode) |
| API | REST APIs (JSON over HTTPS) |
| Database | Supabase PostgreSQL with Row-Level Security (`database/schema.sql`) |
| Image Processing | Client-side resize & thumbnail generation via HTML5 Canvas |
| AI and Image Analysis | OpenRouter API or Google Gemini API (multimodal, with local guidance fallback for chat) |
| Knowledge Base | Curated Bangladeshi crops, diseases, and care tips (English & Bangla) |

> The backend calls only one AI provider at a time (`OPENROUTER_API_KEY` or `GEMINI_API_KEY`). Diagnosis photos are resized in the browser before upload.

---

## System Architecture

The system has three layers: a web frontend, a Node.js/Express backend, and a data layer with external services.

```mermaid
flowchart TB
    subgraph Users
        G[Guest]
        U[Registered User - Farmer]
        A[Admin]
    end

    subgraph Frontend["Presentation Layer - React + Vite + React Router + Custom CSS"]
        F1[Photo Upload / Camera]
        F2[Crop Selection]
        F3[Result View]
        F4[Farming Chat]
        F5[Diagnosis History]
        F6[Bangla / English UI]
        F7[Admin Panel]
    end

    subgraph Backend["Application Layer - Node.js + Express.js"]
        B1[Auth Service<br/>JWT, bcrypt]
        B2[Diagnosis Service]
        B3[Recommendation Service]
        B4[Chat Service]
        B5[History Service]
        B6[Admin Service]
    end

    subgraph Data["Data Layer and External Services"]
        D1[(PostgreSQL)]
        D2[Image Storage<br/>Supabase or Cloudinary]
        D3{{OpenRouter API<br/>or Gemini API}}
    end

    G --> Frontend
    U --> Frontend
    A --> Frontend
    Frontend <-->|HTTPS - REST API - JWT| Backend
    Backend <-->|SQL queries| D1
    Backend <-->|upload / fetch photos| D2
    Backend <-->|image + crop to result| D3
```

---

## How a Diagnosis Works

1. The user chooses a crop and uploads or captures a leaf photo.
2. The frontend sends the photo and crop name to the Express REST API over HTTPS (logged-in users also send their JWT).
3. The Diagnosis Service checks the file type and size, then stores the photo in image storage.
4. The service sends the photo and crop name to the AI API (OpenRouter or Gemini).
5. The AI model returns a likely disease or healthy result, a confidence level and a symptom description.
6. The Recommendation Service matches the result with the knowledge base in PostgreSQL and adds prevention and care tips. If confidence is low, it adds advice to see a local agricultural extension officer.
7. The backend returns the full result to the frontend.
8. If the user is registered and presses **Save**, the History Service stores the record in PostgreSQL.

---

## Database Design (ER Diagram)

The database is PostgreSQL with five tables.

```mermaid
erDiagram
    users ||--o{ diagnoses : saves
    crops ||--o{ diagnoses : "analysed for"
    crops ||--|{ diseases : has
    diseases |o--o{ diagnoses : "detected as"
    crops ||--o{ care_tips : "has general tips"
    diseases |o--o{ care_tips : "has tips"

    users {
        serial user_id PK
        varchar name
        varchar email UK
        varchar password_hash
        varchar role "user or admin"
        varchar preferred_language "bn or en"
        boolean is_active
        timestamp created_at
    }
    crops {
        serial crop_id PK
        varchar name_en
        varchar name_bn
        timestamp created_at
    }
    diseases {
        serial disease_id PK
        int crop_id FK
        varchar name_en
        varchar name_bn
        text symptoms_en
        text symptoms_bn
    }
    diagnoses {
        serial diagnosis_id PK
        int user_id FK
        int crop_id FK
        int disease_id FK "NULL when healthy"
        text image_url
        boolean is_healthy
        decimal confidence
        text symptom_summary
        timestamp created_at
    }
    care_tips {
        serial tip_id PK
        int crop_id FK
        int disease_id FK "NULL for general crop tips"
        varchar tip_type
        text content_en
        text content_bn
    }
```

**Notes**

- Guest diagnoses are not stored (FR-18), so only registered users have rows in `diagnoses`.
- `image_url` points to the photo in Supabase Storage or Cloudinary.
- `diagnoses.disease_id` is `NULL` when the plant is healthy.
- `care_tips.disease_id` is `NULL` for general crop tips (fertilizer, watering, cultivation, FR-19).
- Passwords are stored as bcrypt hashes (NFR-04).

---

## User Roles and Use Cases

| Role | What they can do |
|---|---|
| **Guest** | Switch language, view crop guidance, diagnose a leaf (not saved), ask the chat assistant, register |
| **Registered User (Farmer)** | Everything a guest can do, plus log in/out, manage profile, save diagnoses, view and delete diagnosis history |
| **Admin** | Log in, manage the knowledge base (crops, diseases, symptoms, tips), manage user accounts, view usage statistics |
| **AI Service** *(external system)* | OpenRouter / Gemini. Analyses leaf images and answers chat questions |

**Main use cases**

| ID | Use case | Actor |
|---|---|---|
| UC-01 | User Registration | Guest |
| UC-02 | User Login | Registered User, Admin |
| UC-03 | Diagnose a Leaf *(includes: select crop, upload/capture photo, validate image, analyze with AI, show result and care tips)* | Guest, Registered User |
| UC-04 | Handle a Low-Confidence Result *(extends Diagnose a Leaf)* | Guest, Registered User |
| UC-05 | Ask the Chat Assistant | Guest, Registered User |
| UC-06 | Save a Diagnosis | Registered User |
| UC-07 | View and Delete Diagnosis History | Registered User |
| UC-08 | Update the Knowledge Base | Admin |

---

## Requirements Summary

The full list is in the [SRS](documentation/CSE4104-7E-T11_SRS.pdf). Here is a short summary.

### Functional requirements (FR-01 to FR-30)

| Area | Requirements |
|---|---|
| Account management | FR-01 to FR-05: register, validate, log in, log out, update profile |
| Leaf diagnosis | FR-06 to FR-18: upload or capture photo, choose crop, validate image, call AI, show disease or healthy result, confidence, symptoms, care tips, low-confidence advice, no chemical dosages, AI-down handling, guest diagnosis |
| Recommendations and chat | FR-19 to FR-22: fertilizer, watering and cultivation tips, chat assistant, replies in the user's language, expert referral |
| Diagnosis history | FR-23 to FR-26: save, list, open and delete diagnoses |
| Language | FR-27: switch between Bangla and English |
| Administration | FR-28 to FR-30: manage knowledge base, manage users, view usage numbers |

### Non-functional requirements (NFR-01 to NFR-18)

| Area | Targets |
|---|---|
| Performance | Pages load in 3 s or less; diagnosis returned within 15 s; photos shrunk in the browser before upload |
| Security and privacy | bcrypt password hashing, JWT sessions, HTTPS only, users see only their own diagnoses, API keys kept on the server |
| Usability | Responsive on phone and desktop, simple first-time use, full Bangla and English support, works in current Chrome, Firefox, Edge and Safari |
| Reliability and safety | Confidence level and "early information" reminder on every result; the rest of the app keeps working if the AI or storage service is down |
| Maintainability and scalability | Crops, diseases and tips live in the database, clear frontend / backend / data layers, design handles growing data |

---

## Planned REST API

> These endpoints are the planned design and may change during development.
>
> **Implemented today:** The local Node/Express server and the Vercel function
> entry point expose the routes below, including `GET /api/health`,
> authentication, diagnoses, crop guidance, chat, profiles, and admin APIs.
> The frontend calls this API; the backend enforces JWT authentication and
> role/ownership checks before accessing PostgreSQL or local SQLite.

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/auth/register` | Create an account | Public |
| POST | `/api/auth/login` | Log in and receive a JWT | Public |
| GET / PUT | `/api/users/me` | View or update own profile | User |
| GET | `/api/crops` | List supported crops | Public |
| GET | `/api/crops/:id/tips` | Fertilizer, watering and cultivation tips | Public |
| POST | `/api/diagnoses/analyze` | Analyse a leaf photo (guests allowed) | Public |
| POST | `/api/diagnoses` | Save a diagnosis | User |
| GET | `/api/diagnoses` | List own saved diagnoses | User |
| GET | `/api/diagnoses/:id` | View one saved diagnosis | User |
| DELETE | `/api/diagnoses/:id` | Delete a saved diagnosis and its photo | User |
| POST | `/api/chat` | Ask the farming chat assistant | Public |
| CRUD | `/api/admin/crops`, `/diseases`, `/tips` | Manage the knowledge base | Admin |
| GET / PATCH | `/api/admin/users` | List users, deactivate an account | Admin |
| GET | `/api/admin/stats` | Basic usage numbers | Admin |

---

## Project Structure

```text
AI-Powered-Smart-Agriculture-Assistant/
├── frontend/                # React + Vite web client
│   ├── index.html
│   └── src/
│       ├── common/          # Header, Footer, SiteLayout, AdminLayout, shared UI
│       ├── context/         # Session, profile, diagnoses and chat state
│       ├── lib/             # API client, AI helpers, translations and admin queries
│       ├── pages/           # One file per route
│       ├── styles/app.css   # Royal-blue design system
│       ├── App.jsx          # Route table
│       └── main.jsx
├── backend/                 # Local Node API server, AI logic, and admin CLI scripts
│   ├── ai.js                # Gemini/OpenRouter prompts and requests
│   ├── index.js             # Local API server; serves dist in production
│   └── scripts/             # create-admin.mjs, check-setup.mjs
├── api/                     # Vercel serverless API entry point
├── database/                # Supabase PostgreSQL schema and setup guides
│   ├── schema.sql
│   ├── create-admin.sql
│   ├── cleanup-demo-data.sql
│   └── SUPABASE_SETUP.md
├── documentation/           # Course deliverables (Proposal, Team Info, SRS, System Design)
├── design/                  # Architecture, ER, Use Case, and Activity diagrams
├── vercel.json              # Vercel build, headers, and SPA rewrites
├── vite.config.js           # Vite config pointing to frontend/
├── eslint.config.js
├── package.json
└── .env.example
```

### Routes

| Route | Page | Who can open it |
| --- | --- | --- |
| `/` | Landing / home | Everyone |
| `/login` | Farmer login (email/password and guest) | Everyone |
| `/register` | Create an account | Everyone |
| `/dashboard` | Farmer dashboard and recent diagnoses | Signed-in farmer or guest |
| `/diagnose` | Choose a crop and add a leaf photo | Signed-in farmer or guest |
| `/result` | Latest diagnosis result | Signed-in farmer or guest |
| `/guidance` | Crop guidance and common diseases | Everyone |
| `/chat` | Farming chat assistant | Everyone |
| `/history` | Saved diagnoses table | Signed-in farmer |
| `/history/:id` | Saved diagnosis details and delete | Signed-in farmer |
| `/profile` | Name, email and language | Signed-in farmer |
| `/admin/login` | Administrator email/password login | Everyone |
| `/admin` | Admin dashboard (counts only) | Administrator |
| `/admin/users` | Activate or deactivate accounts | Administrator |
| `/admin/knowledge-base` | Crops, diseases and care tips | Administrator |
| `/admin/settings` | Site name, tagline, theme color and maintenance setting | Administrator |

Guests can use home, guidance, chat and diagnose. They start on an **empty** dashboard and nothing they do is saved to an account.

---

## Getting Started

The implemented app uses its own **bcrypt + JWT authentication**, PostgreSQL/Supabase PostgreSQL (or local SQLite), and a Node API for AI calls. Supabase is optional for PostgreSQL and storage integrations; frontend login does not depend on Supabase Auth.

```bash
npm ci
cp .env.example .env   # then fill in the values below
npm run check-setup    # audits database tables, JWT, admin setup and AI key
```

1. For hosted PostgreSQL, set `DATABASE_URL` to the Supabase/PostgreSQL connection string. The backend creates the application schema automatically when the `users` table is absent.
2. Set a long random `JWT_SECRET`.
3. Create the administrator with `npm run create-admin` (needs `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME`).
4. Add `GEMINI_API_KEY` **or** `OPENROUTER_API_KEY` for leaf diagnosis. Without a key, Diagnose shows the honest "We could not reach the AI service" state and Chat uses local guidance.

```bash
npm run dev      # frontend on http://localhost:5173
npm run server   # AI API on http://localhost:3001 (Vite proxies /api)
```

See [database/SUPABASE_SETUP.md](database/SUPABASE_SETUP.md) for the full checklist and troubleshooting.

### Environment variables

```env
# Database and authentication
DATABASE_URL=postgresql://...
DB_SSL=true
JWT_SECRET=use-a-long-random-production-secret
JWT_EXPIRES_IN=7d

# Optional frontend API override (normally leave empty for same-origin Vercel)
VITE_API_URL=

# AI provider — use one
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
OPENROUTER_API_KEY=
OPENROUTER_MODEL=google/gemini-2.0-flash-001

# Admin script only (never commit; never prefix with VITE_)
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=

# Used by OpenRouter and Supabase redirects
PUBLIC_APP_URL=http://localhost:5173
PORT=3001

# Optional persistent diagnosis-photo storage on Vercel
# SUPABASE_URL=https://your-project-ref.supabase.co
# SUPABASE_SERVICE_ROLE_KEY=
# SUPABASE_STORAGE_BUCKET=leaf-photos
```

### Build and run locally

```bash
npm run lint
npm run build
npm start        # serves dist + /api on http://localhost:3001
```

---

## Deploy to Vercel

The repository is configured for Vercel from the **repository root**. `vercel.json`
selects the Vite build, `dist` output, SPA route fallback, security headers and a
60-second maximum for `api/index.js`. That API entry point forwards requests to the
existing Express routes. Keep the Vercel project root at the repository root (not
`frontend/`) so both the frontend and the `api/` function are included.

1. Import the GitHub repository in Vercel. Use the **Vite** framework preset and
   keep the **Root Directory** set to `.` (repository root). The checked-in
   `vercel.json` supplies the install, build, and output settings.
2. Attach a hosted PostgreSQL database. Set `DATABASE_URL` to its connection
   string and `DB_SSL=true` when the provider requires TLS. SQLite is suitable for
   local development only; Vercel's filesystem is ephemeral.
3. Add `JWT_SECRET` as a unique, long random production secret and set
   `JWT_EXPIRES_IN=7d`.
4. Add **one** AI provider key (`GEMINI_API_KEY` or `OPENROUTER_API_KEY`).
   `GEMINI_MODEL` and `OPENROUTER_MODEL` are optional overrides.
5. Set `PUBLIC_APP_URL` to the deployed production URL. For Preview deployments,
   leave it unset unless you need a fixed URL; the backend can use Vercel's
   deployment URL for provider metadata.
6. Optionally configure `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and
   `SUPABASE_STORAGE_BUCKET` (`leaf-photos`) for persistent photo storage. Keep
   the service-role key server-side only. Without remote storage, Vercel uses
   database-backed inline image data rather than persistent local files.
7. Create the first administrator with `npm run create-admin`, using the
   production database URL and secure `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and
   `ADMIN_NAME` values locally. Do not commit these values.
8. Connect the production branch (commonly `main`) in Vercel. Git pushes to that
   branch create production deployments; other branches and pull requests create
   previews. Add the required environment variables separately for Preview if
   preview deployments need database or AI access.
9. After deployment, check `https://<deployment-domain>/api/health`, then test
   registration, sign-in, one diagnosis, and a direct refresh on `/dashboard`,
   `/history`, and `/admin`. Re-run deployment after changing environment values.

> Never prefix database credentials, JWT secrets, AI keys, or the Supabase
> service-role key with `VITE_`; Vite exposes `VITE_` variables to browser code.
> Keep `VITE_API_URL` empty for the same-origin Vercel deployment.

Before release, run `npm ci`, `npm run lint`, `npm test`, and `npm run build`.
Diagnosis photos are resized in the browser before upload, and the Vercel API
function is configured with a 60-second maximum duration.

---

## Project Documents & Design

### Documentation (`documentation/`)

| Week | Document | File |
|---|---|---|
| Week 1 | Preliminary Project Description & Team Info | [documentation/CSE4104-7E-T11_Week01.pdf](documentation/CSE4104-7E-T11_Week01.pdf) |
| Week 2 | Project Proposal | [documentation/CSE4104-7A-T01_Proposal.pdf](documentation/CSE4104-7A-T01_Proposal.pdf) |
| Week 2 | Team Information | [documentation/CSE4104-7E-T11_TeamInfo.pdf](documentation/CSE4104-7E-T11_TeamInfo.pdf) |
| Week 3 | Software Requirements Specification (SRS) | [documentation/CSE4104-7E-T11_SRS.pdf](documentation/CSE4104-7E-T11_SRS.pdf) |
| Week 4 | System Design Document | [documentation/CSE4104-7E-T11_SystemDesign.pdf](documentation/CSE4104-7E-T11_SystemDesign.pdf) |
| Frontend | Frontend implementation and Vercel deployment progress | [documentation/Frontend-Setup-and-Vercel-Progress.pdf](documentation/Frontend-Setup-and-Vercel-Progress.pdf) |

### System Design Diagrams (`design/`)

| Week | Diagram | File |
|---|---|---|
| Week 3 | System Architecture Diagram | [design/CSE4104-7E-T11_ArchitectureDiagram.pdf](design/CSE4104-7E-T11_ArchitectureDiagram.pdf) |
| Week 3 | Entity Relationship (ER) Diagram | [design/CSE4104-7E-T11_ErDiagram.pdf](design/CSE4104-7E-T11_ErDiagram.pdf) |
| Week 3 | Use Case Diagram | [design/CSE4104-7E-T11_UseCaseDiagram.pdf](design/CSE4104-7E-T11_UseCaseDiagram.pdf) |
| Week 4 | Activity Diagrams | [design/CSE4104-7E-T11_ActivityDiagram.pdf](design/CSE4104-7E-T11_ActivityDiagram.pdf) |
| Week 4 | Entity Relationship (ER) Diagram (Updated) | [design/CSE4104-7E-T11_ErDiagram-updated.pdf](design/CSE4104-7E-T11_ErDiagram-updated.pdf) |
| Week 4 | Use Case Diagram (Updated) | [design/CSE4104-7E-T11_UseCaseDiagram-updated.pdf](design/CSE4104-7E-T11_UseCaseDiagram-updated.pdf) |

---

## Scope and Limitations

- The first version supports a limited selection of crops and diseases.
- The application is an early-information and guidance tool. It does not replace professional agricultural diagnosis.
- It does **not** provide chemical or pesticide dosages.
- Unclear images or low-confidence results should be checked with a local agricultural extension officer.
- AI predictions can be wrong, and field photos with busy backgrounds or poor lighting can reduce accuracy.
- Not included in version 1: a native mobile app, online buying and selling, payments and weather forecasting.

---

## Project Plan

The project runs for 14 weeks.

| Weeks | Phase | Main deliverables |
|---|---|---|
| 1 - 2 | Planning and design | Proposal, UI designs, ER diagram, API list, GitHub repository |
| 3 - 4 | Foundation | Database schema, crop and disease seed data, authentication, page layout |
| 5 - 7 | Core features | Image upload, crop selection, image storage, diagnosis history |
| 8 - 11 | AI development and integration | AI API integration, result and confidence display, care tips, chat assistant, Bangla interface |
| 12 - 13 | Testing and deployment | Integration testing, accuracy checks, bug fixes, online deployment |
| 14 | Final delivery | Final report, presentation and live demo |

---

## Similar Systems and Research

| System / Research | What it does | Gap addressed by this project |
|---|---|---|
| Plantix | Photo-based crop diagnosis and treatment suggestions | Targets a smaller set of Bangladeshi crops and adds web-based diagnosis history and local learning content |
| YOLOv8 Bangladeshi crops study (Abid et al., 2024) | Detects diseases in five Bangladeshi crops | Adds a farmer-focused workflow, Bangla explanations and care tips |
| PlantVillage (Mohanty et al., 2016) | Public leaf-image dataset for training models | Builds an application with user accounts, diagnosis history and guidance |
| PlantDoc (Singh et al., 2020) | Dataset with real-world field backgrounds | Builds a usable web app and warns that field-photo conditions can reduce accuracy |
| GreenAid (2026) | Deep-learning detection with a dashboard and chatbot | Scoped prototype with local crops and a Bangladesh-focused knowledge base |

---

## References

1. Plantix. *Crop Diagnosis and Treatments*. https://plantix.net/en/
2. Abid, Z., et al. (2024). *Bangladeshi crops leaf disease detection using YOLOv8*. Heliyon, 10(18), e36694.
3. Mohanty, S. P., Hughes, D. P., & Salathé, M. (2016). *Using deep learning for image-based plant disease detection*. Frontiers in Plant Science, 7, 1419.
4. Singh, D., et al. (2020). *PlantDoc: A dataset for visual plant disease detection*. https://github.com/pratikkayal/PlantDoc-Dataset
5. *GreenAid: a confidence-weighted ensemble deep learning system for real-time plant disease detection and management*. Scientific Reports (2026).

---

<p align="center">
  Team <b>CSE4104-7E-T11</b> &nbsp;|&nbsp; CSE 4104 – Software Development III &nbsp;|&nbsp; Northern University of Business and Technology Khulna
</p>

## Current Web Application

The implemented app is a farmer-focused assistant for crop questions, irrigation planning, soil health and possible leaf-disease identification. It follows the CSE4104-7E-T11 UI design, runs in English and Bangla, and uses bcrypt/JWT authentication plus PostgreSQL/SQLite storage for accounts, diagnoses and chat history.

### Requirements and setup

- Node.js 20.19+ or 22.12+
- PostgreSQL/Supabase PostgreSQL for hosted data (SQLite is used locally when `DATABASE_URL` is empty)
- One AI key (`GEMINI_API_KEY` or `OPENROUTER_API_KEY`) for leaf diagnosis

```bash
npm ci
cp .env.example .env
npm run check-setup
npm run dev      # frontend on http://localhost:5173
npm run server   # AI API on http://localhost:3001
```

For production, run `npm run build` followed by `npm start` to serve `dist` and `/api` from one Node process, or deploy the repository to Vercel (see [Deploy to Vercel](#deploy-to-vercel)).

### Checks

- `npm run lint` runs the project linter.
- `npm test` runs backend and API tests.
- `npm run build` creates the production bundle.
- `npm run check-setup` audits database tables, JWT configuration, the AI provider and related setup.

Advice is educational, not a confirmed diagnosis; consult local agricultural experts for high-risk decisions and follow product labels.
