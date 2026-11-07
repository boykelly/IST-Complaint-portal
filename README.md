# ATU Information Systems Complaint Portal

Official digital complaint submission, tracking, and resolution portal for the **Information Systems Department** at **Accra Technical University (ATU)**.

Digitises the university's paper **Student's Complaint Form** into an equitable, accountable, and tamper-evident workflow with granular Role-Based Access Control (RBAC) and cryptographically secure anonymous student tracking.

---

## 🏛 Institutional Core Design

- **Institution:** ACCRA TECHNICAL UNIVERSITY (ATU)
- **Department:** INFORMATION SYSTEMS DEPARTMENT (ISD)
- **Primary Color:** Deep Navy (`#002147`)
- **Accent Color:** Restrained University Gold (`#D4AF37`)
- **Branding:** ATU initials-based monogram with support for uploaded official seal in Settings.

---

## 🔐 Access Model & Security Architecture

1. **Students (Public, No Account Required)**
   - Open `/` or `/complaints/new` and submit a complaint without registering or logging in.
   - Preserves Section A of the ATU complaint form: Name, Index Number, Phone (+233 supported), optional Email, Programme, Course Code, Course Title, Academic Level (100–400), Semester (First/Second).
   - Multi-select Nature of Complaint checkboxes: `CONT. ASS.` (Continuous Assessment), `MIDSEM.` (Mid-Semester), `END OF SEM.` (End of Semester), and `OTHERS` (reveals a required *Specify Nature of Complaint* field).
   - Detailed Statement of Complaint with file upload (result slips, receipts, screenshots).
   - Receives a human-readable **Complaint Reference Number** (e.g. `ISD-2026-000101`) and a confidential **Private Tracking Code** (e.g. `TRK-8F92-K4X9-2M7B`).
   - Tracking codes are stored **hashed (SHA-256)** in PostgreSQL; staff cannot view or recover lost codes.
   - Track progress at `/track` with identical generic messages on wrong lookups to prevent enumeration attacks, backed by database rate limiting and temporary lockouts.
   - Reply to information requests and upload supplementary evidence directly from the tracking timeline.
   - Download or print official A4 PDF complaint records.
   - **Never sees private internal notes or staff identities beyond official role titles.**

2. **Staff (Login Required, Provisioned by Administrator)**
   - No public registration or sign-up. All staff accounts are created by an Administrator.
   - Server-managed sessions in PostgreSQL with secure HTTP-only cookies and bcrypt password hashing.
   - Immediate session revocation upon account deactivation.
   - Self-deactivation and demotion protections; prevention of deleting the last active Administrator.
   - Forced password change on first sign-in for newly created or reset accounts.
   - Pre-configured roles with granular permissions:
     - **Administrator:** Full administrative root across complaints, users, roles, and settings.
     - **Head of Department (HOD):** Oversees all complaints, assigns reviewers, changes statuses, posts responses, views analytics.
     - **Secretary:** Searches complaints, transcribes physical paper forms received at the office (`source: staff_recorded`), assigns reviewers, prints complaint slips.
     - **Reviewer / Lecturer:** Assigned investigation of specific assessment discrepancies, adds private internal notes, posts public responses.

---

## 🛠 Technology Stack

- **Backend:** Node.js, Express, PostgreSQL with Drizzle ORM, Drizzle Kit.
- **Frontend:** React 19, Vite, React Router, Tailwind CSS.
- **Visuals & Charts:** Recharts (complaint intake trend, status donut, category distribution, level breakdown), Lucide React icons.
- **Documents & Print:** jsPDF for official A4 university document generation.
- **Security:** BcryptJS password hashing, SHA-256 tracking hashes, database-backed rate limiting with lockouts, file magic bytes signature validation.

---

## 🚀 Environment Variables

See `.env.example`:

```bash
# Server & App URL
APP_URL="http://localhost:3000"
PORT=3000

# Initial Administrator Bootstrap Credentials
ADMIN_EMAIL="admin@atu.edu.gh"
ADMIN_INITIAL_PASSWORD="ChangeMe2026!"

# Cloud SQL / PostgreSQL Connection (Object Method)
SQL_HOST="/cloudsql/project:region:instance" # or localhost
SQL_DB_NAME="atu_portal"
SQL_USER="postgres"
SQL_PASSWORD="your-password"
SQL_ADMIN_USER="postgres"
SQL_ADMIN_PASSWORD="your-password"
```

---

## 🔑 Default Seed Credentials for Evaluation

The database is pre-seeded with initial accounts:

| Role | Email | Password | Note |
|---|---|---|---|
| **Administrator** | `admin@atu.edu.gh` | `AdminATU2026!` | Forced password change on first login |
| **Head of Department** | `hod.isd@atu.edu.gh` | `StaffATU2026!` | Ready for login |
| **Secretary** | `secretary.isd@atu.edu.gh` | `StaffATU2026!` | Ready for login |

---

## 📄 Available Routes

### Public
- `/` — University portal landing page with complaint scope & trust signals.
- `/complaints/new` — Public Section A student complaint form.
- `/complaints/submitted/:reference` — Instant submission confirmation with Reference and Tracking Code.
- `/track` — Status lookup form.
- `/privacy` — Departmental privacy and data governance notice.
- `/login` — Staff portal login.

### Staff Administration (`/admin`)
- `/admin/dashboard` — Overview metric counters and interactive Recharts analytics.
- `/admin/complaints` — Paginated complaint registry with multi-filters and CSV export.
- `/admin/complaints/new` — Physical paper form intake module for secretary.
- `/admin/complaints/:id` — Full complaint detail, status change, reviewer assignment, official response, and private internal notes.
- `/admin/users` — Staff user management: create, edit, activate/deactivate, reset passwords.
- `/admin/roles` — Role-based permission matrix.
- `/admin/settings` — Institutional branding, headings, categories, and programmes manager.
- `/admin/audit-log` — Administrative audit trail.
- `/admin/profile` — Change staff password and view account permissions.
