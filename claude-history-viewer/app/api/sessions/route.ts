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
          session_id,
          project_path,
          is_agent,
          created_at,
          last_active,
          event_count,
          model
        FROM sessions
        WHERE project_path = ANY($1)
        ORDER BY created_at DESC
        LIMIT $2 OFFSET $3
      `;
      params = [projectsParam, limit, offset];
    } else {
      query = `
        SELECT
          session_id,
          project_path,
          is_agent,
          created_at,
          last_active,
          event_count,
          model
        FROM sessions
        ORDER BY created_at DESC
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
