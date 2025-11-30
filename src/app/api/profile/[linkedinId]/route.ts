import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Person from '@/models/Person';
import { fetchLinkedInProfile } from '@/lib/brightdata/linkedin';

function normalizeLinkedinId(id: string): string {
  return id.trim().replace(/\/+$/, '');
}

function buildLinkedinUrl(linkedinId: string): string {
  return `https://www.linkedin.com/in/${linkedinId}`;
}

type RouteContext = {
  params: Promise<{ linkedinId: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const params = await context.params;
    const rawId = params.linkedinId ?? '';
    const linkedinId = normalizeLinkedinId(decodeURIComponent(rawId));

    if (!linkedinId) {
      return NextResponse.json(
        { success: false, error: 'linkedinId is required' },
        { status: 400 },
      );
    }

    await dbConnect();

    console.log('[Profile API] Fetching profile:', linkedinId);

    // 1. Check MongoDB
    const existingProfile = await Person.findOne({ linkedinId });

    if (existingProfile) {
      console.log('[Profile API] Found in MongoDB');

      // Update lastViewed asynchronously
      Person.updateOne({ _id: existingProfile._id }, { lastViewed: new Date() }).exec();

      return NextResponse.json({
        success: true,
        profile: existingProfile,
        source: 'database',
      });
    }

    // 2. Fetch from Bright Data
    console.log('[Profile API] Fetching from Bright Data API');
    const linkedinUrl = buildLinkedinUrl(linkedinId);
    const freshProfile = await fetchLinkedInProfile(linkedinUrl);

    // 3. Save to MongoDB
    const savedProfile = await Person.findOneAndUpdate(
      { linkedinId: freshProfile.linkedinId },
      { ...freshProfile, lastViewed: new Date(), updatedAt: new Date() },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    console.log('[Profile API] Returning fresh profile from API');

    return NextResponse.json({
      success: true,
      profile: {
        ...savedProfile.toObject(),
        source: 'api' as const,
        cachedAt: Date.now(),
      },
      source: 'api',
    });
  } catch (error) {
    console.error('[Profile API] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch profile',
      },
      { status: 500 },
    );
  }
}
