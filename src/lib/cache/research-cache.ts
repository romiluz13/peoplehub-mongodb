import dbConnect from '@/lib/db';
import Research, { IResearch } from '@/models/Research';

const RESEARCH_CACHE_FRESHNESS_HOURS = 24;

export type ResearchStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface ResearchRecord {
  id: string;
  personId: string | null;
  linkedinUrl: string;
  personName: string;
  report: string;
  sources: Array<{ url: string; summary: string }>;
  metadata: Record<string, unknown> | null;
  status: ResearchStatus;
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CachedResearch extends ResearchRecord {
  cachedAt: number;
  source: 'database';
}

function normalizeLinkedInUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const pathParts = parsed.pathname.split('/').filter(Boolean);
    if (pathParts[0] === 'in' && pathParts[1]) {
      return `https://www.linkedin.com/in/${pathParts[1]}`;
    }
    return null;
  } catch {
    return null;
  }
}

function transformResearch(doc: IResearch): ResearchRecord {
  return {
    id: doc._id.toString(),
    personId: doc.personId || null,
    linkedinUrl: doc.linkedinUrl,
    personName: doc.personName,
    report: doc.report,
    sources: doc.sources,
    metadata: doc.metadata || null,
    status: doc.status as ResearchStatus,
    errorMessage: doc.errorMessage || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function getCachedResearch(
  linkedinUrl: string
): Promise<CachedResearch | null> {
  const normalizedUrl = normalizeLinkedInUrl(linkedinUrl);
  if (!normalizedUrl) return null;

  await dbConnect();

  const research = await Research.findOne({
    linkedinUrl: normalizedUrl,
    status: 'completed',
  }).sort({ createdAt: -1 });

  if (!research) return null;

  const hoursSinceUpdate = Math.floor(
    (Date.now() - research.updatedAt.getTime()) / (1000 * 60 * 60)
  );

  if (hoursSinceUpdate >= RESEARCH_CACHE_FRESHNESS_HOURS) {
    return null;
  }

  return {
    ...transformResearch(research),
    cachedAt: Date.now(),
    source: 'database',
  };
}

export async function createResearchRecord(
  linkedinUrl: string,
  personName: string,
  personId?: string
): Promise<ResearchRecord> {
  const normalizedUrl = normalizeLinkedInUrl(linkedinUrl);
  if (!normalizedUrl) throw new Error('Invalid LinkedIn URL');

  await dbConnect();

  const research = await Research.create({
    linkedinUrl: normalizedUrl,
    personName,
    personId: personId || undefined,
    report: '',
    sources: [],
    metadata: { startedAt: new Date().toISOString() },
    status: 'pending',
  });

  return transformResearch(research);
}

export async function updateResearchStatus(
  id: string,
  status: ResearchStatus,
  metadata?: Record<string, unknown>
): Promise<void> {
  await dbConnect();

  const update: Record<string, unknown> = { status, updatedAt: new Date() };
  if (metadata) {
    // We can't easily merge deep metadata in one atomic op without fetching, 
    // but for now let's just use $set for specific fields if needed or replace.
    // Mongoose/Mongo allows dot notation for updates if we knew the keys.
    // Here we might overwrite or need to fetch-merge-save.
    // For simplicity in this refactor, let's fetch first if we want to merge, 
    // or just use $set if we treat metadata as a bag.
    // Let's try to merge via $set
    // Actually, let's just fetch and save to be safe and simple.
    const doc = await Research.findById(id);
    if (doc) {
      doc.status = status;
      if (metadata) {
        doc.metadata = { ...doc.metadata, ...metadata };
      }
      await doc.save();
    }
  } else {
    await Research.findByIdAndUpdate(id, update);
  }
}

export async function saveResearchReport(
  id: string,
  report: string,
  sources: Array<{ url: string; summary: string }>,
  metadata?: Record<string, unknown>
): Promise<CachedResearch> {
  await dbConnect();

  const doc = await Research.findById(id);
  if (!doc) throw new Error('Research not found');

  doc.report = report;
  doc.sources = sources;
  doc.status = 'completed';
  if (metadata) {
    doc.metadata = { ...doc.metadata, ...metadata, completedAt: new Date().toISOString() };
  }
  await doc.save();

  return {
    ...transformResearch(doc),
    cachedAt: Date.now(),
    source: 'database',
  };
}

export async function markResearchFailed(
  id: string,
  errorMessage: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  await dbConnect();

  const doc = await Research.findById(id);
  if (doc) {
    doc.status = 'failed';
    doc.errorMessage = errorMessage;
    if (metadata) {
      doc.metadata = { ...doc.metadata, ...metadata, failedAt: new Date().toISOString() };
    }
    await doc.save();
  }
}

export async function getResearchById(id: string): Promise<ResearchRecord | null> {
  await dbConnect();
  const research = await Research.findById(id);
  return research ? transformResearch(research) : null;
}

export async function listRecentResearch(
  limit: number = 20,
  offset: number = 0,
  status?: ResearchStatus
): Promise<ResearchRecord[]> {
  await dbConnect();
  const filter = status ? { status } : {};
  const researches = await Research.find(filter)
    .sort({ createdAt: -1 })
    .skip(offset)
    .limit(limit);

  return researches.map(transformResearch);
}

export async function invalidateResearchCache(linkedinUrl: string): Promise<void> {
  // No-op for Mongo-only implementation, or we could delete the record?
  // Usually invalidation means clearing Redis. Here we just rely on DB.
  // We could delete the record if we want to force re-fetch.
  const normalizedUrl = normalizeLinkedInUrl(linkedinUrl);
  if (!normalizedUrl) return;

  await dbConnect();
  // Maybe just delete? Or do nothing as the freshness check handles it.
  // Let's delete to be consistent with "invalidate".
  await Research.deleteMany({ linkedinUrl: normalizedUrl });
}
