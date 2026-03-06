<h1 align="center">🌿 WasteVisionX</h1>

<p align="center">
  <b>A Multimodal AI Platform for Decentralized Urban Waste Management</b><br/>
  <sub>AI Waste Detector &nbsp;·&nbsp; Barcode Truth Scanner &nbsp;·&nbsp; 3D Climate Impact Simulator</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js&logoColor=white" />
  <img src="https://img.shields.io/badge/TensorFlow.js-4.x-FF6F00?style=for-the-badge&logo=tensorflow&logoColor=white" />
  <img src="https://img.shields.io/badge/Google%20Gemini-AI-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-007ACC?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/TailwindCSS-3.x-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" />
  <img src="https://img.shields.io/badge/PostgreSQL-Neon-316192?style=for-the-badge&logo=postgresql&logoColor=white" />
  <img src="https://img.shields.io/badge/Drizzle-ORM-C5F74F?style=for-the-badge&logo=drizzle&logoColor=black" />
  <img src="https://img.shields.io/badge/Mapbox-GL-000000?style=for-the-badge&logo=mapbox&logoColor=white" />
  <img src="https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel&logoColor=white" />
</p>

---

## 📖 Overview

**WasteVisionX** is a three-module, AI-driven web platform that brings decentralized waste intelligence to every citizen. Instead of relying on centralized sorting infrastructure, it puts real-time guidance and product transparency directly into the browser — no app installs required.

| Module | What it does |
|---|---|
| 🤖 **AI Waste Detector** | Real-time on-device waste detection using TensorFlow.js + COCO-SSD. Classifies objects into Wet, Dry, E-Waste, Paper, Textile, or Bulky categories with live bounding-box overlays. |
| 🔍 **Barcode Truth Scanner** | Scans any product barcode, fetches metadata from OpenFoodFacts, then uses Google Gemini to generate a full sustainability audit — recyclability score, bin guidance, carbon footprint, brand ethics rating, health scan, and disposal steps. |
| 🌍 **3D Climate Simulator** | A Mapbox-powered interactive 3D city map. Place trees 🌳, green roofs 🌿, and solar panels ⚡ on the map and watch real-time simulations of temperature reduction, AQI improvement, and solar energy generation — using live weather data from Open-Meteo. |

Beyond this, the platform includes a full **gamified civic loop**: report unmanaged waste → collectors claim tasks → AI verifies cleanup → rewards credited.

---

## ✨ Feature Highlights

### 🤖 Module 1 — AI Waste Detector (Smart Eye Segregator)
- Runs entirely **in-browser** — no server round-trip, no privacy risk
- COCO-SSD (MobileNet backbone) with **60% confidence threshold** to reduce hallucinations
- Detects 80 COCO classes mapped to practical waste categories with **colour-coded bounding boxes**
- Supports **photo upload**, **video file**, and **live camera** modes

### 🔍 Module 2 — Barcode Truth Scanner
- Enter or upload a **product barcode** (UPC/EAN/ISBN)
- Fetches product data from **OpenFoodFacts open API**
- Sends metadata to **Google Gemini** for structured JSON output:
  - ✅ Recyclability (Red / Green) + disposal steps
  - ♻️ Which bin (Blue / Green / Black)
  - 🏭 Brand ESG/ethics score with real scandals and praise
  - 🌱 Carbon footprint estimate & lifecycle explanation
  - 💊 Health scan — toxins, additives, processing level
  - 🔄 Eco-friendly alternative suggestion
- Built-in **Eco Assistant chat** powered by Gemini for follow-up questions

### 🌍 Module 3 — 3D Climate Impact Simulator
- **Mapbox GL satellite + 3D buildings** view of your city
- Fetches **live temperature and AQI** from Open-Meteo API at your geolocation
- Place interventions anywhere on the map:
  - 🌳 Trees → temperature reduction + AQI improvement
  - 🌿 Green Roofs → stronger temperature + AQI effect
  - ⚡ Solar Panels → energy generation + carbon offset calculation
- Visualises **heat island heatmap** overlay
- Real-time stat panel: Before vs After simulation comparison

### 🏆 Community Report → Collect → Verify Loop
- **Report** waste incidents with geotagged location (OpenStreetMap pin picker) + Gemini AI analysis
- **Collect** page shows a live task marketplace (list + map views)
- **Verification** via two modes:
  1. Live COCO-SSD camera scan that passes only when the area has been waste-free for 5 consecutive seconds
  2. Gemini before/after image comparison for stronger verification
- Points credited via a **Rewards + Transactions ledger**
- **Leaderboard** and reward redemption pages

---

## 🗂 Project Structure

```
WasteVisionX/
├── app/
│   ├── page.tsx              # Home / Landing
│   ├── segregate/page.tsx    # AI Waste Detector (COCO-SSD live + photo/video)
│   ├── scanner/page.tsx      # Barcode Truth Scanner
│   ├── climate/page.tsx      # 3D Climate Impact Simulator
│   ├── report/page.tsx       # Report Waste Incident
│   ├── collect/page.tsx      # Collection Task Marketplace
│   ├── rewards/page.tsx      # Rewards & Transactions
│   ├── leaderboard/page.tsx  # Leaderboard
│   ├── settings/page.tsx     # Settings
│   └── api/
│       └── quick-detect/     # Gemini-powered quick detect API route
├── components/
│   ├── VerificationScanner.tsx  # Live COCO-SSD cleanup verifier
│   ├── WasteMap.tsx             # Leaflet task map
│   ├── LocationPicker.tsx       # OSM location pin picker
│   ├── Navbar.tsx / Sidebar.tsx / Header.tsx
│   └── ui/                      # shadcn/ui components
├── utils/
│   ├── ai/
│   │   ├── GeminiScanner.ts  # All Gemini functions (analyze, audit, verify, chat)
│   │   └── VideoScanner.ts   # Gemini video-frame analysis
│   └── db/
│       ├── schema.ts         # Drizzle schema (users, reports, rewards, etc.)
│       ├── dbConfig.ts       # Neon DB connection
│       └── actions.ts        # All server actions
├── docs/
│   └── IEEE_Report_WasteVisionX.md
└── public/
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18 or higher
- **npm** / yarn / pnpm
- A [Neon](https://neon.tech) serverless PostgreSQL database
- A [Google AI Studio](https://aistudio.google.com) Gemini API key
- A [Mapbox](https://mapbox.com) access token (for the Climate Simulator)
- A [Web3Auth](https://web3auth.io) client ID (for authentication)

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/WasteVisionX.git
cd WasteVisionX
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the project root:

```env
# Google Gemini AI
GEMINI_API_KEY=your_gemini_api_key
NEXT_PUBLIC_GEMINI_API_KEY=your_gemini_api_key

# Neon PostgreSQL
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require

# Mapbox (for 3D Climate Simulator)
NEXT_PUBLIC_MAPBOX_TOKEN=your_mapbox_public_token

# Web3Auth (for authentication — optional for local dev)
NEXT_PUBLIC_WEB3AUTH_CLIENT_ID=your_web3auth_client_id
```

> **Note:** `.env.local` is already in `.gitignore` — your secrets will never be committed.

### 4. Push the Database Schema

```bash
npm run db-push
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🗄 Database Schema

| Table | Purpose |
|---|---|
| `users` | User profiles and email identities |
| `reports` | Waste incident reports with location, type, amount, and AI metadata |
| `collected_wastes` | Records of verified collection events |
| `rewards` | Points balance and level per user |
| `transactions` | Full ledger of earned and redeemed points |
| `notifications` | In-app notifications for rewards and events |

---

## 🌐 Deployment (Vercel)

1. Push your repository to GitHub.
2. Import the repo on [Vercel](https://vercel.com).
3. Add all environment variables from `.env.local` in the **Vercel Project Settings → Environment Variables**.
4. Deploy — Vercel handles the Next.js build automatically.

For the database, run `npm run db-push` once locally pointing at your production `DATABASE_URL` to initialise the schema.

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router, Server Actions) |
| Edge AI | TensorFlow.js + COCO-SSD (MobileNet) |
| LLM / Multimodal AI | Google Gemini (via `@google/generative-ai`) |
| 3D Maps | Mapbox GL JS + react-map-gl |
| 2D Maps / Geolocation | Leaflet.js + react-leaflet |
| Styling | Tailwind CSS + shadcn/ui |
| Camera | react-webcam |
| Barcode Data | OpenFoodFacts public API |
| Weather / AQI | Open-Meteo free API |
| Database | PostgreSQL (Neon Serverless) |
| ORM | Drizzle ORM |
| Auth | Web3Auth |
| Deployment | Vercel |

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository.
2. Create a new branch: `git checkout -b feature/your-feature-name`
3. Make your changes and commit: `git commit -m 'feat: add your feature'`
4. Push to the branch: `git push origin feature/your-feature-name`
5. Open a Pull Request.

Please keep commits focused and use [Conventional Commits](https://www.conventionalcommits.org/) style where possible.

---

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for details.

---

<p align="center">
  Built with ♻️ by the WasteVisionX team — making every citizen a Smart Waste Manager.
</p>
