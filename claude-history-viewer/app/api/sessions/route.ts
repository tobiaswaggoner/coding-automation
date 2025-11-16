import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');
    const projectsParam = searchParams.getAll('projects[]');

    let query;
    let params;

    if (projectsParam.length > 0) {
      query = `
        SELECT
          s.session_id,
          s.project_path,
          s.is_agent,
          s.created_at,
          COALESCE(
            (SELECT MIN(timestamp) FROM events WHERE session_id = s.session_id),
            s.created_at
          ) as last_active,
          s.event_count,
          s.model
        FROM sessions s
        WHERE s.project_path = ANY($1)
          AND s.event_count >= 4
        ORDER BY last_active DESC
        LIMIT $2 OFFSET $3
      `;
      params = [projectsParam, limit, offset];
    } else {
      query = `
        SELECT
          s.session_id,
          s.project_path,
          s.is_agent,
          s.created_at,
          COALESCE(
            (SELECT MIN(timestamp) FROM events WHERE session_id = s.session_id),
            s.created_at
          ) as last_active,
          s.event_count,
          s.model
        FROM sessions s
        WHERE s.event_count >= 4
        ORDER BY last_active DESC
        LIMIT $1 OFFSET $2
      `;
      params = [limit, offset];
    }

    const result = await pool.query(query, params);

    return NextResponse.json({
      sessions: result.rows,
    });
  } catch (error) {
    console.error('Error fetching sessions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch sessions' },
      { status: 500 }
    );
  }
}
