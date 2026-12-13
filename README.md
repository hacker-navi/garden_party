# 🏆 The Grand Gala Awards — Online Awards Nomination & Voting Platform

A full-stack **Online Awards Nomination and Voting Platform** built with the **MERN Stack** (**MongoDB, Express.js, React + Vite, Node.js**), styled in an obsidian-and-gold awards-night aesthetic with **Tailwind CSS**, interactive **Recharts** analytics, **JWT** authentication, **Multer / Cloudinary** portrait uploads, and **CSV / Excel** eligible-voter bulk import.

---

## ✨ Key Highlights

- **Two Dedicated Interfaces**: A frictionless **User Voting Portal** and a protected **Admin Control Center**.
- **Global & Multi-Category Nominees**: Create one nominee profile and photograph and assign them to **All Award Categories (Global)** (auto-included in future categories too) or **select specific categories** via multi-select checkboxes—without duplicating profiles or erasing votes on edit.
- **Eligible Voter Registry & Verification**: Admin-managed voter allowlist with single/batch add, **CSV & Excel (`.csv`, `.xlsx`, `.xls`) bulk upload**, active/inactive eligibility toggles, unique voting codes (`GP-XXXX`) to distinguish voters with identical names, and automatic exclusion of ineligible users' votes.
- **Awards-Style Winner Showcase & All Winners Gallery**: Visual ceremony presentation with enlarged gold-framed Winner Spotlights, `TIE` detection for tied leaders, `"Voting In Progress"` / `"Final Winners"` indicators, and a dedicated **All Winners** gallery.
- **Server-Side Security**: JWT-protected admin routes (`httpOnly` cookie + Bearer token), signed `voter_token` sessions, and a MongoDB compound unique index `{ voter: 1, category: 1 }` preventing duplicate votes even across page refreshes or concurrent requests.

---

## 🎯 Features

### 🗳️ User Voting Portal
- **Registered Voter Verification (`/`)**: Voters enter their name (no passwords or signups required). The backend validates eligibility against the admin's voter registry:
  - Unregistered names receive: `"You are not registered to vote. Please contact the administrator."`
  - Duplicate registered names automatically prompt for the voter's **Unique Voting Code**.
- **Award Categories Dashboard (`/vote`)**: Interactive category cards displaying ballot progress (`X / Y voted`) and clear `Voted` vs. `Open` badges.
- **Nominee Showcase & Voting (`/vote/category/:id`)**: Large portrait cards, nominee bios, and one-click voting with instant visual confirmation.
- **Safe Confirmation Page (`/vote/confirmation`)**: Displays the recorded vote receipt; refreshing the page never resubmits a ballot.
- **Controlled Live Results (`/results`)**: Hidden from voters by default (`403 Forbidden`) until explicitly enabled by the administrator.

### 🛡️ Admin Panel
- **Secure Admin Login (`/admin/login`)**: Predefined credentials verified with `bcryptjs` and signed JWTs, plus logout support.
- **Analytics Dashboard (`/admin`)**:
  - Live KPI cards: Total Categories, Total Nominees, Total Votes Received, Participating Voters (plus active vs. registered eligible voters).
  - Interactive Recharts **Category-Wise Votes Bar Chart** and **Voting Activity Area Chart**.
  - **Most Voted Nominees** leaderboard and **Recent Voting Activity** feed.
  - One-click toggles for **Public Live Results** visibility and **Accepting New Ballots** (Open / Paused).
- **Manage Award Categories (`/admin/categories`)**: Create, edit, reorder, and delete unlimited award categories (e.g., *Best Student*, *Most Stylish Person*, *Best Performer*, *Mr. Personality*, *Ms. Personality*, *Best Entertainer*, *Most Friendly Person*).
- **Manage Nominees (`/admin/nominees`)**:
  - Upload portrait photographs (stored in **Cloudinary** when configured, or locally in `server/uploads/nominees/`).
  - Choose **"Add to All Award Categories"** (Global Nominee) or select multiple specific categories.
  - Search by name, filter by category, edit assignments without losing existing votes, and remove nominees.
- **Manage Eligible Voters (`/admin/voters`)**:
  - Add individual voters or paste multiple names in batch.
  - Bulk import via **CSV or Excel** (`.csv`, `.xlsx`, `.xls`) with a downloadable sample template.
  - Search by name or voting code, filter by Active/Inactive, edit details, toggle eligibility, track category participation, and remove voters.
- **Voting Results Showcase (`/admin/results`) & All Winners Gallery (`/admin/winners`)**:
  - Category selector pills and dropdown switcher.
  - Prominent centered **Winner Spotlight** with large gold-framed portrait, crown/trophy visual, bold typography, vote count, and percentage.
  - **Other Nominees** cards with smaller portraits, vote counts, percentages, visual progress bars, and vote-share donut charts.
  - Explicit **`TIE`** handling when nominees are tied at the top.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 5, React Router DOM 6, Tailwind CSS 3, Lucide Icons, Recharts, Axios |
| **Backend** | Node.js, Express.js, Helmet, CORS, Express Rate Limit, Cookie Parser |
| **Database** | MongoDB, Mongoose 8 |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `httpOnly` Cookies |
| **File & Sheet Processing** | `multer`, `cloudinary`, `xlsx` (SheetJS for CSV/Excel parsing) |

---

## 📁 Project Structure

```text
Garden Party/
├── package.json                  # Root orchestration scripts (install:all, dev, build, start, seed)
├── .env.example                  # Sample environment variables
├── README.md
├── client/                       # React + Vite + Tailwind frontend
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.js            # Proxies /api and /uploads to backend :5000
│   └── src/
│       ├── api/client.js         # Axios client with credentials & token headers
│       ├── context/              # AdminAuthContext & VoterContext
│       ├── components/
│       │   ├── charts/           # Recharts visualizations (Bar, Area, Pie)
│       │   ├── common/           # Modal, ConfirmDialog, LoadingSpinner, ProtectedAdminRoute
│       │   └── layout/           # PublicLayout & AdminLayout
│       └── pages/
│           ├── public/           # HomeEntry, VotingDashboard, CategoryDetails, Confirmation, Results
│           └── admin/            # Login, Dashboard, Categories, Nominees, Voters, Results, AllWinners
└── server/                       # Express + Mongoose backend
    ├── .env                      # Backend runtime configuration
    ├── uploads/nominees/         # Local portrait storage (fallback when Cloudinary is unset)
    └── src/
        ├── app.js                # Express middleware, routes, static uploads, production SPA serving
        ├── server.js             # DB connection, default admin & settings bootstrap, startup migrations
        ├── config/               # env.js, db.js, upload.js (Multer + Cloudinary)
        ├── controllers/          # Auth, Categories, Nominees, Voters, Votes, Analytics
        ├── middleware/           # authAdmin.js, authVoter.js, errorHandler.js
        ├── models/               # Admin, Category, Nominee, Voter, Vote, Settings
        ├── routes/               # Express route definitions
        └── utils/                # seed.js, validators.js, voterUtils.js
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** `v18+` (tested on `v22.12.0`)
- **npm** `v9+`
- **MongoDB** (local `mongod` or MongoDB Atlas connection string)

### 1. Install Dependencies
From the root directory:
```bash
npm run install:all
```

### 2. Configure Environment Variables
Ensure `server/.env` is configured (see `.env.example` for reference):

| Variable | Default / Description |
| :--- | :--- |
| `PORT` | `5000` — Express API server port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/garden_party_awards` — MongoDB connection URI |
| `JWT_SECRET` | Secret key for signing Admin JWTs |
| `VOTER_JWT_SECRET` | Secret key for signing Voter session JWTs |
| `CLIENT_URL` | `http://localhost:5173` — Allowed CORS origin in development |
| `ADMIN_EMAIL` | `admin@gardenparty.com` — Default seeded admin email |
| `ADMIN_USERNAME` | `admin` — Default seeded admin username |
| `ADMIN_PASSWORD` | `Admin@2026` — Default seeded admin password |
| `CLOUDINARY_CLOUD_NAME` | *(Optional)* Cloudinary cloud name; leave blank for local disk uploads |
| `CLOUDINARY_API_KEY` | *(Optional)* Cloudinary API key |
| `CLOUDINARY_API_SECRET` | *(Optional)* Cloudinary API secret |

### 3. Start MongoDB
Make sure MongoDB is running on `127.0.0.1:27017` (or update `MONGODB_URI` in `server/.env`). On Windows, you can run a project-local database with:
```powershell
& "C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe" --dbpath "d:\Garden Party\.mongodb_data" --port 27017 --bind_ip 127.0.0.1
```

### 4. Seed Sample Data *(Optional)*
The default admin account and global settings are created automatically when the server starts. To populate **7 sample award categories**, **17 sample nominees**, and **5 sample eligible voters**, run:
```bash
npm run seed
```

### 5. Run the Application
**Development Mode** (runs Express API on `:5000` and Vite React dev server on `:5173` concurrently):
```bash
npm run dev
```

**Production Build & Start**:
```bash
npm run build
npm start
```
In production, Express serves the compiled `client/dist` bundle alongside `/api` and `/uploads`.

---

## 🔑 Default Credentials & Sample Voters

### Administrator Login (`/admin/login`)
- **Email or Username**: `admin@gardenparty.com` or `admin`
- **Password**: `Admin@2026`

### Sample Eligible Voters (created by `npm run seed`)
| Name | Unique Voting Code |
| :--- | :--- |
| Jordan Taylor | `GP-1001` |
| Maya Lin | `GP-1002` |
| Alex Morgan | `GP-1003` |
| Naveen Kumar | `GP-1004` |
| Priya Sharma | `GP-1005` |

---

## 📡 API Reference Summary

### Public & Voter Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | API health check |
| `POST` | `/api/public/enter` | Verify voter name (and optional `voterCode`) against eligible voter registry |
| `POST` | `/api/public/logout` | Clear voter session |
| `GET` | `/api/public/me` | Restore active voter session, voted categories, and event settings |
| `GET` | `/api/public/categories` | List award categories with voter status *(requires verified voter)* |
| `GET` | `/api/public/categories/:id` | Get category details and assigned + global nominees *(requires verified voter)* |
| `GET` | `/api/public/results` | Public standings *(returns `403` unless admin enables `showPublicResults`)* |
| `POST` | `/api/votes` | Cast one ballot `{ categoryId, nomineeId }` *(verified active voter required)* |

### Admin Endpoints *(Protected by JWT `requireAdmin`)*
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/admin/auth/login` | Authenticate admin and issue JWT |
| `POST` | `/api/admin/auth/logout` | Clear admin cookie |
| `GET` | `/api/admin/auth/me` | Get authenticated admin profile |
| `GET/POST/PUT/DELETE` | `/api/admin/categories` | Manage award categories |
| `GET/POST/PUT/DELETE` | `/api/admin/nominees` | Manage nominees (`multipart/form-data`, `isGlobal`, `categoryIds`) |
| `GET/POST/PUT/DELETE` | `/api/admin/voters` | Manage eligible voters (`POST /bulk` supports CSV & Excel upload) |
| `GET` | `/api/admin/analytics` | Fetch totals, category results, winners/ties, and voting activity |
| `PATCH` | `/api/admin/analytics/settings` | Toggle `showPublicResults`, `votingOpen`, and event title/subtitle |

---

## 🔒 Security & Data Integrity Design

1. **Duplicate-Vote Prevention**: Enforced at the database level via a unique compound index `{ voter: 1, category: 1 }` on the `Vote` collection, backed by server-side checks in `voteController.js`.
2. **Allowlist-Only Voting**: Voters must exist in the `Voter` collection with `isActive: true`; unregistered users are rejected with `403`, and deactivated voters' past votes are excluded from all tallies.
3. **Identical Name Disambiguation**: Each eligible voter has a distinct MongoDB `_id` and unique `voterCode`. If multiple voters share the same name, the backend returns `409` (`requiresCode: true`) until the voter supplies their unique voting code.
4. **Vote Preservation**: Editing a nominee's category assignments (`isGlobal` or `categories`) never deletes existing `Vote` records.
5. **Protected Admin Endpoints**: All `/api/admin/*` management routes (other than login/logout) require a valid admin JWT verified against the `Admin` collection.
