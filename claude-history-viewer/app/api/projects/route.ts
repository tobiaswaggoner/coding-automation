import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');
    const search = searchParams.get('search') || '';

    let query;
    let params;

    if (search) {
      query = `
        SELECT
          project_path,
          COUNT(DISTINCT session_id) as session_count,
          MIN(created_at) as first_session,
          MAX(last_active) as last_session,
          SUM(event_count) as total_events
        FROM sessions
        WHERE project_path ILIKE $1
          AND event_count >= 4
        GROUP BY project_path
        ORDER BY MAX(last_active) DESC
        LIMIT $2 OFFSET $3
      `;
      params = [`%${search}%`, limit, offset];
    } else {
      query = `
        SELECT
          project_path,
          COUNT(DISTINCT session_id) as session_count,
          MIN(created_at) as first_session,
          MAX(last_active) as last_session,
          SUM(event_count) as total_events
        FROM sessions
        WHERE event_count >= 4
        GROUP BY project_path
        ORDER BY MAX(last_active) DESC
        LIMIT $1 OFFSET $2
      `;
      params = [limit, offset];
    }

    const result = await pool.query(query, params);

    // Get total count - only count sessions with at least 4 events
    const countQuery = search
      ? 'SELECT COUNT(DISTINCT project_path) as total FROM sessions WHERE project_path ILIKE $1 AND event_count >= 4'
      : 'SELECT COUNT(DISTINCT project_path) as total FROM sessions WHERE event_count >= 4';
    const countParams = search ? [`%${search}%`] : [];
    const countResult = await pool.query(countQuery, countParams);

    return NextResponse.json({
      projects: result.rows,
      total: parseInt(countResult.rows[0]?.total || '0'),
    });
  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json(
      { error: 'Failed to fetch projects' },
      { status: 500 }
    );
  }
}
