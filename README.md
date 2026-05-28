# 🛰️ Social Media Intelligence Dashboard

> **Production-grade AI-powered real-time social media monitoring platform for passport-related content**

[![Node.js](https://img.shields.io/badge/Node.js-20-green)](https://nodejs.org)
[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-teal)](https://fastapi.tiangolo.com)
[![MongoDB](https://img.shields.io/badge/MongoDB-7-green)](https://mongodb.com)
[![Redis](https://img.shields.io/badge/Redis-7-red)](https://redis.io)
[![Docker](https://img.shields.io/badge/Docker-Compose-blue)](https://docker.com)

---

## 📐 Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                        SOCIAL MEDIA PLATFORMS                    │
│  Reddit API │ YouTube API │ Twitter(X) │ LinkedIn │ Instagram    │
│             Facebook │ TikTok │ Government News Portals          │
└────────────────────────────┬─────────────────────────────────────┘
                             │ HTTP / Playwright scraping
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│                    SCRAPER WORKERS (BullMQ)                      │
│  • 10-minute scheduled scrape cycles                             │
│  • Rotating user agents                                          │
│  • Rate-limit aware with exponential back-off                    │
│  • Deduplication via post_url unique index                       │
└────────────────────────────┬─────────────────────────────────────┘
                             │
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│               EXPRESS BACKEND  (port 5000)                       │
│  REST API │ Socket.IO │ JWT Auth │ BullMQ │ Redis Cache          │
│  Rate limiting │ Helmet │ Validation │ PDF/CSV export            │
└─────────────┬──────────────────────────────┬────────────────────┘
              │                              │
              ▼                              ▼
┌─────────────────────┐          ┌──────────────────────────────┐
│   MongoDB Atlas     │          │   NLP FastAPI  (port 8000)   │
│   Post documents    │          │  LangDetect │ TextBlob        │
│   User accounts     │          │  SentenceTransformers        │
│   Indexes + TTL     │          │  HuggingFace zero-shot       │
└─────────────────────┘          │  Deep Translator             │
                                 │  DBSCAN Clustering           │
                                 └──────────────────────────────┘
                                              │
                                              ▼
┌──────────────────────────────────────────────────────────────────┐
│                  NEXT.JS 15 DASHBOARD  (port 3000)               │
│  • Animated stats cards         • Recharts area/bar/pie charts   │
│  • Live posts feed + expand     • Translation dropdown (10 langs)│
│  • Cluster topic threads        • Trending keywords              │
│  • Filter bar (8 dimensions)    • Real-time Socket.IO updates    │
│  • Dark / Light mode            • CSV + PDF export               │
└──────────────────────────────────────────────────────────────────┘
```

---

## 🗂️ Project Structure

```
social-intel/
├── backend/                    # Express.js API server
│   ├── src/
│   │   ├── app.js              # Express middleware stack
│   │   ├── server.js           # Entry point
│   │   ├── config/             # DB + Redis + Queue setup
│   │   ├── controllers/        # Route handler logic
│   │   ├── middleware/         # Auth, error, validate
│   │   ├── models/             # Mongoose schemas
│   │   ├── routes/             # Express routers
│   │   ├── scrapers/           # Platform-specific scrapers
│   │   ├── services/           # Business logic layer
│   │   ├── workers/            # BullMQ worker manager
│   │   └── utils/              # Helpers (logger, agents, queryBuilder)
│   ├── Dockerfile
│   └── package.json
│
├── frontend/                   # Next.js 15 dashboard
│   ├── src/
│   │   ├── app/                # App Router pages
│   │   ├── components/         # React components
│   │   │   ├── charts/         # Recharts wrappers
│   │   │   ├── dashboard/      # Dashboard-specific UI
│   │   │   ├── filters/        # Filter bar
│   │   │   └── ui/             # Shared UI (CardWrapper, Toaster)
│   │   ├── hooks/              # useSocket, useTheme
│   │   ├── lib/                # API client (axios), utils
│   │   └── store/              # Zustand stores
│   ├── Dockerfile
│   └── package.json
│
├── nlp-service/                # Python FastAPI NLP microservice
│   ├── main.py                 # FastAPI app
│   ├── src/services/
│   │   ├── pipeline.py         # Full NLP pipeline
│   │   └── clustering.py       # DBSCAN / cosine clustering
│   ├── requirements.txt
│   └── Dockerfile
│
├── docker-compose.yml          # Full stack orchestration
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- Docker + Docker Compose
- Node.js 20+ (for local dev)
- Python 3.11+ (for local NLP dev)
- Reddit API credentials
- YouTube Data API v3 key

### 1. Clone & Configure

```bash
git clone https://github.com/your-org/social-intel.git
cd social-intel

# Backend
cp backend/.env.example backend/.env
# → Fill in REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET, YOUTUBE_API_KEY, JWT_SECRET

# Frontend
cp frontend/.env.local.example frontend/.env.local
# → Set NEXT_PUBLIC_API_URL and NEXT_PUBLIC_WS_URL
```

### 2. Launch with Docker Compose

```bash
docker-compose up --build -d

# Tail logs
docker-compose logs -f backend nlp workers
```

Services:
| Service    | URL                     |
|------------|-------------------------|
| Dashboard  | http://localhost:3000   |
| API        | http://localhost:5000   |
| NLP        | http://localhost:8000   |
| MongoDB    | localhost:27017         |
| Redis      | localhost:6379          |

### 3. Create Admin User

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@socialintel.io","password":"password123","role":"admin"}'
```

### 4. Trigger First Scrape

```bash
TOKEN="<your-jwt-token>"
curl -X POST http://localhost:5000/api/scrape \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"platforms":["reddit","youtube","news"]}'
```

---

## 🔑 API Keys Setup

### Reddit API
1. Go to https://www.reddit.com/prefs/apps
2. Create **script** app
3. Copy `client_id` and `client_secret` → `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`

### YouTube Data API v3
1. Go to https://console.cloud.google.com
2. Enable **YouTube Data API v3**
3. Create API Key → `YOUTUBE_API_KEY`

### Twitter/X, LinkedIn, Instagram, Facebook, TikTok
These use **Playwright** headless browser scraping — no API keys needed. The scrapers simulate a real browser and rotate user agents automatically.

---

## 📡 API Reference

### Auth
| Method | Endpoint              | Description         |
|--------|-----------------------|---------------------|
| POST   | `/api/auth/register`  | Create account      |
| POST   | `/api/auth/login`     | Login → JWT token   |
| GET    | `/api/auth/me`        | Current user        |

### Posts
| Method | Endpoint          | Query Params                                                          |
|--------|-------------------|-----------------------------------------------------------------------|
| GET    | `/api/posts`      | `platform, sentiment, category, language, region, search, page, limit, sort, startDate, endDate` |
| GET    | `/api/posts/:id`  | —                                                                     |
| DELETE | `/api/posts/:id`  | Admin only                                                            |

### Analytics
| Method | Endpoint                   | Description              |
|--------|----------------------------|--------------------------|
| GET    | `/api/analytics`           | Full 24h analytics dump  |
| GET    | `/api/analytics/clusters`  | Topic cluster groups     |
| GET    | `/api/trending`            | Trending keywords        |

### Operations
| Method | Endpoint           | Description              |
|--------|--------------------|--------------------------|
| POST   | `/api/scrape`      | Trigger manual scrape    |
| GET    | `/api/scrape/status` | Queue health           |
| POST   | `/api/translate`   | Translate a post         |
| POST   | `/api/summary`     | Generate AI summary      |
| GET    | `/api/export/csv`  | Download CSV             |
| GET    | `/api/export/pdf`  | Download PDF report      |

---

## 🤖 NLP Pipeline

For every scraped post, the NLP service runs:

```
Raw Content
    │
    ├─→ Gibberish/Spam Detection  → reject if quality < 0.25
    ├─→ Language Detection        → langdetect
    ├─→ EN Translation (if non-EN)→ deep-translator (Google)
    ├─→ Sentiment Analysis        → TextBlob polarity
    ├─→ Category Classification   → rule-based + HuggingFace zero-shot
    ├─→ Keyword Extraction        → frequency + stop-word filter
    ├─→ Summarisation             → extractive (domain-keyword scoring)
    ├─→ Embedding                 → sentence-transformers/all-MiniLM-L6-v2
    └─→ Cluster Assignment        → cosine similarity → DBSCAN
```

**Supported Translation Languages:**
English · Hindi · Punjabi · Spanish · French · German · Arabic · Chinese · Russian · Japanese

---

## 🔧 Scraping Architecture

| Platform   | Method              | Rate Limit Strategy             |
|------------|---------------------|---------------------------------|
| Reddit     | OAuth2 REST API     | 60 req/min, 1s sleep between kw |
| YouTube    | Data API v3         | Quota-aware (100 units/search)  |
| Twitter/X  | Playwright scraping | 3-5s random delay, UA rotation  |
| LinkedIn   | Playwright scraping | 5s delay, session isolation     |
| Instagram  | Playwright scraping | 4s delay, hashtag pages         |
| Facebook   | Playwright scraping | 4s delay, public search         |
| TikTok     | Playwright scraping | 4s delay, hashtag pages         |
| News/Govt  | RSS feeds (XML)     | 10s timeout, keyword filter     |

---

## 🚢 Deployment

### Vercel (Frontend)
```bash
cd frontend
vercel --prod
# Set env vars in Vercel dashboard
```

### Render / Railway (Backend + Workers)
```bash
# Add render.yaml or railway.json
# Set all .env vars in dashboard
# Backend: npm start
# Workers: node src/workers/workerManager.js standalone
```

### MongoDB Atlas
1. Create free cluster at https://cloud.mongodb.com
2. Whitelist your server IP
3. Get connection string → `MONGODB_URI`

### HuggingFace Spaces (NLP Service)
1. Create Space with Python 3.11 + FastAPI template
2. Upload nlp-service/ contents
3. Set `PYTHONPATH=/app/src`

---

## 📊 Dashboard Features

| Feature               | Description                                    |
|-----------------------|------------------------------------------------|
| Stats Cards           | Animated gradient cards — total posts, sentiment rates |
| Hourly Volume Chart   | Area chart with positive/negative/total layers |
| Platform Bar Chart    | Per-platform post counts with brand colours    |
| Sentiment Pie         | Donut chart + progress bars                    |
| Category Bar          | Top post categories                            |
| Live Posts Feed       | Expandable cards with translation + keywords   |
| Topic Clusters        | DBSCAN-grouped post clusters — click to filter |
| Trending Keywords     | Ranked keyword frequency bars                  |
| Filter Bar            | Multi-dimension chip filters (8 axes)          |
| Search               | Full-text search across content + summaries    |
| Dark / Light Mode     | System-aware, persisted to localStorage        |
| Real-time Updates     | Socket.IO — new posts appear instantly         |
| CSV Export            | Up to 5000 posts as CSV                        |
| PDF Export            | Analytics summary report as PDF                |
| Notification Bell     | Live feed of scraper/NLP events                |

---

## 🔒 Security

- JWT authentication (7d expiry, RS256-compatible)
- Helmet security headers
- MongoDB sanitisation (no-SQL injection)
- Express rate limiting (500 req / 15 min global)
- Input validation via express-validator
- CORS restricted to frontend origin

---

## 📄 License

MIT © SocialIntel 2024
