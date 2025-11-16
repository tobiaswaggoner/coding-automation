import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const projectsParam = searchParams.getAll('projects[]');

    let query;
    let params;

    if (projectsParam.length > 0) {
      query = `
        SELECT COUNT(*) as total
        FROM events e
        JOIN sessions s ON e.session_id = s.session_id
        WHERE s.project_path = ANY($1)
          AND e.type IN ('user', 'assistant', 'system')
      `;
      params = [projectsParam];
    } else {
      query = `
        SELECT COUNT(*) as total
        FROM events e
        JOIN sessions s ON e.session_id = s.session_id
        WHERE e.type IN ('user', 'assistant', 'system')
      `;
      params = [];
    }

    const result = await pool.query(query, params);

    return NextResponse.json({
      total: parseInt(result.rows[0]?.total || '0'),
    });
  } catch (error) {
    console.error('Error counting conversation events:', error);
    return NextResponse.json(
      { error: 'Failed to count conversation events' },
      { status: 500 }
    );
  }
}
