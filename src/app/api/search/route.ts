import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Search from '@/models/Search';
import { parseSearchQuery } from '@/lib/search/parser';
import { searchLinkedInProfiles } from '@/lib/brightdata/search';

export async function POST(request: NextRequest) {
  try {
    const { query } = await request.json();

    if (!query || typeof query !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Query is required' },
        { status: 400 },
      );
    }

    if (query.length < 2 || query.length > 100) {
      return NextResponse.json(
        { success: false, error: 'Query must be 2-100 characters' },
        { status: 400 },
      );
    }

    await dbConnect();

    console.log('[Search API] Query:', query);

    // 1. Check if we have a recent search for this query (optional caching strategy)
    // For now, we'll just log the search and always fetch fresh results as per "Pro" requirements usually imply freshness,
    // but the original code had caching. Let's implement basic caching in Mongo.
    const cachedSearch = await Search.findOne({ query }).sort({ createdAt: -1 });

    // Cache for 24 hours
    if (cachedSearch && (Date.now() - cachedSearch.createdAt.getTime() < 24 * 60 * 60 * 1000)) {
      console.log('[Search API] Returning cached search results from MongoDB');
      return NextResponse.json({
        success: true,
        count: cachedSearch.resultCount,
        results: cachedSearch.results,
        parsedQuery: null, // We can store this if needed
        cached: true,
        timestamp: cachedSearch.createdAt.getTime(),
      });
    }

    const parsedQuery = await parseSearchQuery(query);
    console.log('[Search API] Parsed query:', parsedQuery);

    const summaries = await searchLinkedInProfiles(
      parsedQuery.googleQuery,
      parsedQuery.count,
      parsedQuery.countryCode,
    );

    // Save search results to MongoDB
    await Search.create({
      query,
      results: summaries,
      resultCount: summaries.length,
    });

    console.log('[Search API] Returning fresh search results:', summaries.length);

    return NextResponse.json({
      success: true,
      count: summaries.length,
      results: summaries,
      parsedQuery,
      cached: false,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error('[Search API] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Search failed',
      },
      { status: 500 },
    );
  }
}
