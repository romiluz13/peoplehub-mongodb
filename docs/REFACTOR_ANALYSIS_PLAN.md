# MongoDB Refactor Analysis Plan

## Overview
This document outlines a systematic, phase-by-phase analysis to verify the complete migration from Supabase/Redis to MongoDB.

## Summary of Changes

### Dependencies Removed (from archive)
- `@prisma/client` - Prisma ORM
- `ioredis` - Redis client
- `prisma` (devDependency)

### Dependencies Added (to new version)
- `mongoose` - MongoDB ODM

### Files Removed in Refactor
| Archive File | Purpose | MongoDB Replacement |
|-------------|---------|---------------------|
| `src/lib/prisma.ts` | Prisma client singleton | `src/lib/db.ts` |
| `src/lib/redis/client.ts` | Redis connection | Removed (using MongoDB for all) |
| `src/lib/redis/cache.ts` | Generic Redis cache | Removed |
| `src/lib/redis/health.ts` | Redis health checks | Removed |
| `src/lib/redis/profile-cache.ts` | Profile caching | Direct MongoDB queries |
| `src/lib/redis/search-cache.ts` | Search results caching | Direct MongoDB queries |
| `src/lib/cache/index.ts` | Cache barrel export | Removed |

### Files Added in Refactor
| New File | Purpose |
|----------|---------|
| `src/lib/db.ts` | MongoDB connection singleton |
| `src/models/Person.ts` | Mongoose Person model |
| `src/models/Research.ts` | Mongoose Research model |
| `src/models/Search.ts` | Mongoose Search model |

---

## Phase-by-Phase Analysis Plan

### PHASE 1: Database Layer Verification
**Goal:** Verify all MongoDB models correctly map Prisma schema fields

| Task | Archive File | New File | Status |
|------|-------------|----------|--------|
| 1.1 | Person model (prisma/schema.prisma) | src/models/Person.ts | PENDING |
| 1.2 | Research model (prisma/schema.prisma) | src/models/Research.ts | PENDING |
| 1.3 | Search model (prisma/schema.prisma) | src/models/Search.ts | PENDING |
| 1.4 | DB Connection (src/lib/prisma.ts) | src/lib/db.ts | PENDING |

**Checklist:**
- [ ] All fields mapped correctly
- [ ] All indexes preserved
- [ ] All relationships preserved
- [ ] Default values match
- [ ] Data types are equivalent

---

### PHASE 2: API Routes Analysis
**Goal:** Verify all API routes use MongoDB instead of Prisma/Redis

| Route | Archive | New | Priority |
|-------|---------|-----|----------|
| 2.1 | src/app/api/profile/[linkedinId]/route.ts | Same path | HIGH |
| 2.2 | src/app/api/profiles/batch/route.ts | Same path | HIGH |
| 2.3 | src/app/api/profiles/recent/route.ts | Same path | HIGH |
| 2.4 | src/app/api/proxy-image/route.ts | Same path | LOW |
| 2.5 | src/app/api/research/route.ts | Same path | HIGH |
| 2.6 | src/app/api/research/[id]/route.ts | Same path | HIGH |
| 2.7 | src/app/api/research/[id]/stream/route.ts | Same path | HIGH |
| 2.8 | src/app/api/search/route.ts | Same path | HIGH |

**Checklist per route:**
- [ ] No Prisma imports remaining
- [ ] No Redis imports remaining
- [ ] MongoDB dbConnect() called
- [ ] Mongoose models used correctly
- [ ] Same functionality preserved
- [ ] Error handling equivalent

---

### PHASE 3: Library/Service Layer Analysis
**Goal:** Verify all lib files use MongoDB

| Library | Archive Path | New Path | Priority |
|---------|-------------|----------|----------|
| 3.1 | src/lib/cache/research-cache.ts | Same path | HIGH |
| 3.2 | src/lib/brightdata/client.ts | Same path | MEDIUM |
| 3.3 | src/lib/brightdata/linkedin.ts | Same path | MEDIUM |
| 3.4 | src/lib/brightdata/research.ts | Same path | MEDIUM |
| 3.5 | src/lib/brightdata/search.ts | Same path | MEDIUM |
| 3.6 | src/lib/research/graph.ts | Same path | HIGH |
| 3.7 | src/lib/research/llm-service.ts | Same path | MEDIUM |
| 3.8 | src/lib/research/runner.ts | Same path | HIGH |
| 3.9 | src/lib/research/types.ts | Same path | LOW |
| 3.10 | src/lib/search/parser.ts | Same path | LOW |
| 3.11 | src/lib/utils.ts | Same path | LOW |

**Checklist per file:**
- [ ] No Prisma client imports
- [ ] No Redis client imports
- [ ] Mongoose models imported where needed
- [ ] dbConnect() called before DB operations
- [ ] Query syntax converted from Prisma to Mongoose

---

### PHASE 4: Types Verification
**Goal:** Ensure type definitions are consistent

| File | Archive | New | Status |
|------|---------|-----|--------|
| 4.1 | src/types/linkedin.ts | Same path | PENDING |

**Checklist:**
- [ ] All exported types present
- [ ] No Prisma-generated types used
- [ ] Types match Mongoose schema

---

### PHASE 5: Components & Pages Analysis
**Goal:** Verify frontend components work with new data layer

| File | Category | Priority |
|------|----------|----------|
| 5.1 | src/app/page.tsx | Page | MEDIUM |
| 5.2 | src/app/search/page.tsx | Page | MEDIUM |
| 5.3 | src/app/previous/page.tsx | Page | MEDIUM |
| 5.4 | src/app/research/[id]/page.tsx | Page | MEDIUM |
| 5.5 | src/app/layout.tsx | Layout | LOW |
| 5.6 | src/components/*.tsx | Components | LOW |

**Checklist:**
- [ ] No direct Prisma/Redis imports
- [ ] API responses handled correctly
- [ ] Data shapes match expectations

---

### PHASE 6: Test Files Analysis
**Goal:** Verify tests are updated for MongoDB

| Archive Test | Status in New | Action Needed |
|--------------|--------------|---------------|
| test-cache.ts | REMOVED | Not needed |
| test-prisma-client.ts | REMOVED | Not needed |
| test-profile-cache.ts | REMOVED | Not needed |
| test-redis.ts | REMOVED | Not needed |
| test-research-cache.ts | REMOVED | Not needed |
| test-research-schema.ts | REMOVED | Not needed |
| test-search-cache.ts | REMOVED | Not needed |
| test-brightdata-research.ts | EXISTS | Verify |
| test-full-research-graph.ts | EXISTS | Verify |
| test-graph-nodes.ts | EXISTS | Verify |
| test-graph-parallel.ts | EXISTS | Verify |
| test-graph-structure.ts | EXISTS | Verify |
| test-linkedin.ts | EXISTS | Verify |
| test-llm-service.ts | EXISTS | Verify |
| test-meir.ts | EXISTS | Verify |
| test-parser.ts | EXISTS | Verify |
| test-recent-api.ts | EXISTS | Verify |
| test-research-types.ts | EXISTS | Verify |
| test-search-flow.ts | EXISTS | Verify |

---

### PHASE 7: Configuration & Environment
**Goal:** Verify configuration is correct for MongoDB

| Item | Check |
|------|-------|
| 7.1 | .env uses MONGODB_URI instead of DATABASE_URL |
| 7.2 | No Redis environment variables needed |
| 7.3 | package.json scripts updated |
| 7.4 | No prisma folder in new version |

---

## Execution Order

1. **PHASE 1** - Database models (Foundation)
2. **PHASE 2** - API Routes (Core functionality)
3. **PHASE 3** - Library Layer (Business logic)
4. **PHASE 4** - Types (Data contracts)
5. **PHASE 5** - Frontend (User-facing)
6. **PHASE 6** - Tests (Quality assurance)
7. **PHASE 7** - Configuration (Deployment readiness)

---

## Progress Tracking

| Phase | Status | Findings | Issues Found |
|-------|--------|----------|--------------|
| 1 | COMPLETED | MongoDB models correctly map all Prisma schema fields | None - All fields, indexes, types match |
| 2 | COMPLETED | All 8 API routes migrated correctly | Minor: search route returns `parsedQuery: null` for cached results |
| 3 | COMPLETED | 8/8 unchanged lib files are identical, research-cache refactored | None - All functionality preserved |
| 4 | COMPLETED | Types file updated correctly | Expected change: source type simplified |
| 5 | COMPLETED | All pages and components identical | None - No frontend changes needed |
| 6 | COMPLETED | 12 tests identical, 7 Redis/Prisma tests correctly removed | None - Correct test selection |
| 7 | COMPLETED | .env uses MONGODB_URI, package.json updated | Documentation needs update |

---

## FINAL ANALYSIS RESULTS

### CODE MIGRATION STATUS: COMPLETE

#### Files Changed (Correctly):
| File | Change | Status |
|------|--------|--------|
| `src/app/api/profile/[linkedinId]/route.ts` | Prisma+Redis → MongoDB | CORRECT |
| `src/app/api/profiles/batch/route.ts` | Prisma+Redis → MongoDB | CORRECT |
| `src/app/api/profiles/recent/route.ts` | Prisma → MongoDB | CORRECT |
| `src/app/api/search/route.ts` | Redis → MongoDB | CORRECT |
| `src/lib/cache/research-cache.ts` | Prisma+Redis → MongoDB | CORRECT |
| `src/lib/db.ts` | NEW - MongoDB connection | CORRECT |
| `src/models/Person.ts` | NEW - Mongoose model | CORRECT |
| `src/models/Research.ts` | NEW - Mongoose model | CORRECT |
| `src/models/Search.ts` | NEW - Mongoose model | CORRECT |
| `src/types/linkedin.ts` | source type simplified | CORRECT |
| `package.json` | Dependencies updated | CORRECT |

#### Files Unchanged (Correctly - Verified Identical):
| Category | Files Verified |
|----------|---------------|
| API Routes | proxy-image, research/*, research/[id]/* |
| Lib Files | brightdata/*, research/graph, research/llm-service, research/types, research/runner, search/parser, utils |
| Frontend | All pages (page.tsx, layout.tsx, search, previous, research) |
| Components | All 8 components (LoadingState, Navigation, PersonCard, ProfileDetails, ProfileSummaryCard, ResearchProgress, ResearchReport, SearchBar) |
| Tests | 12 remaining tests all identical |
| UI Components | All shadcn UI components |

#### Files Removed (Correctly):
| File | Reason |
|------|--------|
| `src/lib/prisma.ts` | Replaced by db.ts |
| `src/lib/redis/client.ts` | Redis removed |
| `src/lib/redis/cache.ts` | Redis removed |
| `src/lib/redis/health.ts` | Redis removed |
| `src/lib/redis/profile-cache.ts` | Direct MongoDB now |
| `src/lib/redis/search-cache.ts` | Direct MongoDB now |
| `src/lib/cache/index.ts` | Profile caching now inline in API routes |
| `prisma/schema.prisma` | Using Mongoose models |
| 7 test files | Redis/Prisma specific tests |

### MINOR ITEMS TO ADDRESS

1. **Documentation Updates Needed:**
   - `README.md` still references Supabase/Redis setup
   - `docs/TASKS.MD` has outdated Redis documentation

2. **Code Comments (cosmetic only):**
   - `src/types/linkedin.ts:96` - Comment mentions "Prisma schema"
   - `src/lib/cache/research-cache.ts:206` - Comment mentions Redis

3. **Search Route Behavior Change (minor):**
   - Cached searches now return `parsedQuery: null` instead of original parsed query
   - Profile summaries no longer cached separately (was Redis-only optimization)

### VERIFICATION CHECKLIST

- [x] No `import { prisma }` in new codebase
- [x] No `import { redis }` in new codebase
- [x] No `@prisma/client` imports
- [x] No `ioredis` imports
- [x] All API routes use `dbConnect()`
- [x] All API routes use Mongoose models
- [x] MongoDB connection singleton works correctly
- [x] All indexes preserved in Mongoose schemas
- [x] Default values preserved
- [x] Relationships preserved (Research → Person)

---

## Key Patterns to Search For (Red Flags)

In new version, these should NOT exist:
- `import { prisma }` or `from '@prisma/client'`
- `import { redis }` or `from 'ioredis'`
- `prisma.` method calls
- `redis.` method calls
- `@prisma/client` types
- `DATABASE_URL` environment variable references
- `REDIS_URL` environment variable references

In new version, these SHOULD exist:
- `import dbConnect from '@/lib/db'`
- `import Person from '@/models/Person'`
- `import Research from '@/models/Research'`
- `import Search from '@/models/Search'`
- `await dbConnect()`
- Mongoose query methods (`.find()`, `.findOne()`, `.findById()`, etc.)
