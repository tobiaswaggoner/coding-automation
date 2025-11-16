import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '200');
    const offset = parseInt(searchParams.get('offset') || '0');
    const projectsParam = searchParams.getAll('projects[]');

    let query;
    let params;

    if (projectsParam.length > 0) {
      // Filter by projects - show all sessions from those projects - newest first
      // Only show events from sessions with at least 4 events
      query = `
        SELECT
          e.id,
          e.session_id,
          e.uuid,
          e.type,
          e.timestamp,
          e.message,
          e.cwd,
          e.git_branch,
          s.project_path,
          s.is_agent,
          s.model
        FROM events e
        JOIN sessions s ON e.session_id = s.session_id
        WHERE s.project_path = ANY($1)
          AND s.event_count >= 4
          AND e.type IN ('user', 'assistant', 'system')
        ORDER BY e.timestamp DESC
        LIMIT $2 OFFSET $3
      `;
      params = [projectsParam, limit, offset];
    } else {
      query = `
        SELECT
          e.id,
          e.session_id,
          e.uuid,
          e.type,
          e.timestamp,
          e.message,
          e.cwd,
          e.git_branch,
          s.project_path,
          s.is_agent,
          s.model
        FROM events e
        JOIN sessions s ON e.session_id = s.session_id
        WHERE s.event_count >= 4
          AND e.type IN ('user', 'assistant', 'system')
        ORDER BY e.timestamp DESC
        LIMIT $1 OFFSET $2
      `;
      params = [limit, offset];
    }

    const result = await pool.query(query, params);

    return NextResponse.json({
      events: result.rows,
    });
  } catch (error) {
    console.error('Error fetching conversation:', error);
    return NextResponse.json(
      { error: 'Failed to fetch conversation' },
      { status: 500 }
    );
  }
}
