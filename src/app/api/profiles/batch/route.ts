import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Person from '@/models/Person';
import { fetchLinkedInProfiles } from '@/lib/brightdata/linkedin';
import type { ProfileData } from '@/types/linkedin';

const MAX_BATCH_SIZE = 50;

function normalizeInputId(id: unknown): string | null {
  if (typeof id !== 'string') {
    return null;
  }

  const trimmed = id.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith('http')) {
    try {
      const url = new URL(trimmed);
      const segments = url.pathname.split('/').filter(Boolean);
      const inIndex = segments.findIndex((segment) => segment === 'in');
      const candidate = inIndex >= 0 ? segments[inIndex + 1] : segments[0];
      if (candidate) {
        return candidate.replace(/\/+$/, '');
      }
    } catch {
      return null;
    }
  }

  return trimmed.replace(/\/+$/, '');
}

function buildLinkedinUrl(linkedinId: string): string {
  return `https://www.linkedin.com/in/${linkedinId}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawIds = body?.linkedinIds;

    if (!Array.isArray(rawIds) || rawIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'linkedinIds array is required' },
        { status: 400 },
      );
    }

    if (rawIds.length > MAX_BATCH_SIZE) {
      return NextResponse.json(
        { success: false, error: `Maximum ${MAX_BATCH_SIZE} profiles per batch` },
        { status: 400 },
      );
    }

    const normalizedIds = Array.from(
      new Set(
        rawIds
          .map((id) => normalizeInputId(id))
          .filter((id): id is string => Boolean(id)),
      ),
    );

    if (normalizedIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid linkedinIds provided' },
        { status: 400 },
      );
    }

    await dbConnect();

    console.log('[Batch Profile API] Fetching profiles:', normalizedIds.length);

    // 1. Fetch existing profiles from MongoDB
    const existingProfiles = await Person.find({
      linkedinId: { $in: normalizedIds },
    });

    const existingProfilesMap = new Map(
      existingProfiles.map((p) => [p.linkedinId, p])
    );

    // 2. Identify missing profiles
    const missingIds = normalizedIds.filter((id) => !existingProfilesMap.has(id));

    let apiProfiles: ProfileData[] = [];

    // 3. Fetch missing from Bright Data
    if (missingIds.length > 0) {
      const apiUrls = missingIds.map((id) => buildLinkedinUrl(id));
      console.log('[Batch Profile API] Fetching from Bright Data:', missingIds.length);

      apiProfiles = await fetchLinkedInProfiles(apiUrls);

      // 4. Save new profiles to MongoDB
      for (const profile of apiProfiles) {
        await Person.findOneAndUpdate(
          { linkedinId: profile.linkedinId },
          { ...profile, lastViewed: new Date(), updatedAt: new Date() },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
      }
    }

    // 5. Combine results
    const now = Date.now();
    const allProfiles = [
      ...existingProfiles.map((p) => ({
        ...p.toObject(),
        source: 'database' as const,
        cachedAt: now, // Using current time for simplicity, or p.updatedAt
      })),
      ...apiProfiles.map((p) => ({
        ...p,
        source: 'api' as const,
        cachedAt: now,
      })),
    ];

    console.log('[Batch Profile API] Results:', {
      total: allProfiles.length,
      database: existingProfiles.length,
      api: apiProfiles.length,
    });

    return NextResponse.json({
      success: true,
      count: allProfiles.length,
      profiles: allProfiles,
      stats: {
        database: existingProfiles.length,
        api: apiProfiles.length,
      },
    });
  } catch (error) {
    console.error('[Batch Profile API] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Batch fetch failed',
      },
      { status: 500 },
    );
  }
}
