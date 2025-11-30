<div align="center">

# PeopleHub MongoDB Edition

### AI-Powered LinkedIn Intelligence Platform

**A MongoDB-powered fork** of the original [PeopleHub](https://github.com/MeirKaD/pepolehub) by [Meir Kadosh](https://github.com/MeirKaD)

Refactored for **simplicity, performance, and cost-effectiveness** using MongoDB Atlas.

[Why MongoDB?](#-why-mongodb-vs-supabase--redis) • [Features](#-features) • [Quick Start](#-quick-start) • [Architecture](#-architecture)

</div>

---

## 🙏 Credits & Attribution

This project is a **MongoDB refactor** of the excellent [PeopleHub](https://github.com/MeirKaD/pepolehub) originally created by **[Meir Kadosh](https://github.com/MeirKaD)**.

The original implementation used:
- **Supabase** (PostgreSQL) for persistent storage
- **Redis** for hot caching
- **Prisma** as the ORM

This fork replaces the entire data layer with **MongoDB Atlas**, demonstrating why a unified database approach is superior for modern applications.

---

## 🚀 Why MongoDB vs Supabase + Redis?

### The Problem with Multi-Database Architecture

The original PeopleHub used a **3-tier caching strategy**:
```
Redis (hot cache) → PostgreSQL (persistent) → Bright Data API (fresh)
```

While clever, this introduces significant complexity:

| Issue | Supabase + Redis | MongoDB |
|-------|------------------|---------|
| **Services to manage** | 3 (Supabase, Redis, App) | 2 (MongoDB, App) |
| **Connection strings** | 2+ | 1 |
| **Data sync issues** | Cache invalidation complexity | Single source of truth |
| **Cost** | $25/mo Supabase + $30/mo Redis | $0 MongoDB Atlas free tier |
| **Cold starts** | Multiple connection pools | Single connection pool |
| **Schema migrations** | Prisma migrations required | Schema-flexible |

### MongoDB Advantages

#### 1. **Unified Data Layer**
```
Before: App → Redis → PostgreSQL → API
After:  App → MongoDB → API
```
No more cache invalidation bugs, no more data inconsistencies.

#### 2. **Native Document Model**
LinkedIn profiles are **documents** with nested arrays (experience, education, languages). MongoDB stores them naturally:

```javascript
// MongoDB - Natural fit
{
  linkedinId: "john-doe",
  experience: [
    { company: "Google", title: "Engineer", ... },
    { company: "Meta", title: "Senior Engineer", ... }
  ]
}

// PostgreSQL - Requires JSON columns or joins
// Plus separate Redis serialization/deserialization
```

#### 3. **Built-in TTL Indexes**
MongoDB handles cache expiration natively:
```javascript
// Automatic document expiration
PersonSchema.index({ updatedAt: 1 }, { expireAfterSeconds: 180 * 24 * 60 * 60 });
```

No need for separate Redis TTL management.

#### 4. **Cost Comparison**

| Service | Free Tier | Paid (Production) |
|---------|-----------|-------------------|
| **MongoDB Atlas** | 512MB storage, shared cluster | $9/mo (M10 dedicated) |
| **Supabase** | 500MB, pauses after 1 week | $25/mo |
| **Redis Cloud** | 30MB (unusable) | $30+/mo |
| **Total (Original)** | Limited | **$55+/mo** |
| **Total (MongoDB)** | Fully functional | **$9/mo** |

#### 5. **Developer Experience**

| Aspect | Prisma + Redis | Mongoose |
|--------|----------------|----------|
| **Schema definition** | schema.prisma + Redis keys | Single model file |
| **Migrations** | `prisma migrate` | Not needed (schema-flexible) |
| **Type safety** | Good (generated) | Good (TypeScript interfaces) |
| **Learning curve** | 2 ORMs, 2 paradigms | 1 ODM |
| **Connection management** | 2 pools | 1 pool |

#### 6. **Operational Simplicity**

```bash
# Original setup
1. Create Supabase project
2. Configure connection pooling
3. Create Redis Cloud instance
4. Configure TLS for Redis
5. Run Prisma migrations
6. Seed database

# MongoDB setup
1. Create MongoDB Atlas cluster
2. Get connection string
3. npm run dev
```

#### 7. **Performance**

MongoDB Atlas provides:
- **Global clusters** with automatic failover
- **Built-in caching** at the database level
- **Aggregation pipeline** for complex queries
- **Change streams** for real-time updates

No need for a separate caching layer when your database is already fast.

---

## 🎯 What is PeopleHub?

PeopleHub solves a common problem: **finding and researching professionals is either slow (manual LinkedIn searching) or expensive (premium tools charging $5+ per profile)**.

Just type what you're looking for in plain English:

- "10 AI engineers in Israel"
- "Product managers in San Francisco with startup experience"
- "Elon Musk"

PeopleHub combines Google Gemini 2.0 for intelligent query parsing, Bright Data APIs for LinkedIn scraping, and LangGraph for automated research workflows.

## ✨ Features

### 🗣️ Natural Language Search
Search for professionals using plain English. No complex filters or Boolean operators needed.

### ⚡ Smart Caching
- **MongoDB-native caching** with TTL indexes
- **180-day freshness tracking** on profiles
- **Automatic cache invalidation** via document timestamps

### 🔬 AI Research Reports
Automated due diligence with LangGraph workflows:
- LinkedIn profile analysis
- Web scraping for recent projects and achievements
- AI-powered summarization
- Comprehensive reports with sources

### 🎨 Beautiful UI
- Glassmorphism design with aurora background effects
- 3D magnifying glass animations
- Expandable profile cards

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) account (free tier works!)
- [Bright Data](https://brightdata.com) account with API token
- [Google AI Studio](https://makersuite.google.com) API key (Gemini)

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/romiluz13/peoplehub-mongodb
cd peoplehub-mongodb
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up MongoDB Atlas**
   - Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
   - Create a database user
   - Whitelist your IP (or use 0.0.0.0/0 for development)
   - Get your connection string

4. **Set up environment variables**
```bash
cp .env.example .env
```

Edit `.env`:
```env
# MongoDB Atlas
MONGODB_URI="mongodb+srv://username:password@cluster.mongodb.net/peoplehub?retryWrites=true&w=majority"

# Bright Data API
BRIGHTDATA_API_TOKEN="your-brightdata-api-token"

# Google AI (Gemini 2.0)
GOOGLE_GENERATIVE_AI_API_KEY="your-google-ai-api-key"

# Next.js
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

5. **Run the development server**
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

**That's it!** No migrations, no Redis setup, no connection pooling configuration.

## 🏗️ Architecture

### System Flow

```
User Query → AI Parser (Gemini 2.0) → MongoDB Check → LinkedIn Scraper → MongoDB → Results
                                              ↓
                                         Research Engine (LangGraph)
                                              ↓
                                     Web Scraping + Summarization
                                              ↓
                                         Research Report
```

### Data Models (Mongoose)

```
src/models/
├── Person.ts      # LinkedIn profiles with experience, education
├── Research.ts    # AI-generated research reports
└── Search.ts      # Search query history and results
```

### Project Structure

```
peoplehub-mongodb/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── search/            # Main search endpoint
│   │   │   ├── research/          # Research engine endpoint
│   │   │   ├── profiles/          # Profile CRUD endpoints
│   │   │   └── proxy-image/       # LinkedIn avatar proxy
│   │   ├── search/                # Search results page
│   │   ├── previous/              # Search history page
│   │   └── research/[id]/         # Research report page
│   ├── components/                # React components
│   ├── lib/
│   │   ├── db.ts                  # MongoDB connection singleton
│   │   ├── brightdata/            # Bright Data API integration
│   │   ├── cache/                 # Research caching layer
│   │   ├── research/              # LangGraph research engine
│   │   └── search/                # AI query parsing
│   ├── models/                    # Mongoose schemas
│   └── types/                     # TypeScript definitions
└── package.json
```

## 📚 Tech Stack

### Backend
- **Framework:** Next.js 15.5.4 with App Router
- **Database:** MongoDB Atlas with Mongoose ODM
- **Language:** TypeScript 5 (strict mode)

### AI/LLM
- **Query Parsing:** Google Gemini 2.0 Flash
- **Research Workflows:** LangChain + LangGraph

### Frontend
- **UI:** React 19 with Tailwind CSS 4
- **State:** Zustand + TanStack Query
- **3D Graphics:** React Three Fiber

## 🛠️ Available Scripts

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint

# Testing
npx tsx src/tests/test-parser.ts       # Test AI query parsing
npx tsx src/tests/test-search-flow.ts  # Test search pipeline
npx tsx src/tests/test-recent-api.ts   # Test profiles API
```

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a Pull Request

## 📝 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **[Meir Kadosh](https://github.com/MeirKaD)** - Original PeopleHub creator
- [MongoDB](https://mongodb.com) - For the best document database
- [Bright Data](https://brightdata.com) - For web data APIs
- [Google AI](https://ai.google.dev) - For Gemini 2.0
- [LangChain](https://langchain.com) - For LangGraph framework

## 📧 Contact

MongoDB refactor by [Rom Iluz](https://github.com/romiluz13)

Original project by [Meir Kadosh](https://github.com/MeirKaD)

---

<div align="center">

**Star this repo if MongoDB > Supabase + Redis!** ⭐

[Original Project](https://github.com/MeirKaD/pepolehub) • [MongoDB Atlas](https://mongodb.com/atlas)

</div>
