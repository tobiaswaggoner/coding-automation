'use client';

import { Session } from '@/lib/types';

interface SessionListProps {
  sessions: Session[];
  selectedSession: Session | null;
  onSessionClick: (session: Session) => void;
}

// Generate consistent color for project based on hash
function getProjectColor(projectPath: string): string {
  const colors = [
    'bg-blue-600',
    'bg-green-600',
    'bg-purple-600',
    'bg-pink-600',
    'bg-yellow-600',
    'bg-red-600',
    'bg-indigo-600',
    'bg-teal-600',
    'bg-orange-600',
    'bg-cyan-600',
  ];

  let hash = 0;
  for (let i = 0; i < projectPath.length; i++) {
    hash = projectPath.charCodeAt(i) + ((hash << 5) - hash);
  }

  return colors[Math.abs(hash) % colors.length];
}

// Parse project name - remove C--src- prefix
function parseProjectName(projectPath: string): string {
  if (projectPath.startsWith('C--src-')) {
    return projectPath.substring(7);
  }
  if (projectPath.startsWith('C--')) {
    return projectPath.substring(3);
  }
  return projectPath;
}

// Group sessions by date (using last_active)
function groupSessionsByDate(sessions: Session[]): Map<string, Session[]> {
  const grouped = new Map<string, Session[]>();

  sessions.forEach((session) => {
    const date = new Date(session.last_active instanceof Date ? session.last_active : new Date(session.last_active));
    const dateKey = date.toLocaleDateString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });

    if (!grouped.has(dateKey)) {
      grouped.set(dateKey, []);
    }
    grouped.get(dateKey)!.push(session);
  });

  return grouped;
}

export default function SessionList({
  sessions,
  selectedSession,
  onSessionClick,
}: SessionListProps) {
  const groupedSessions = groupSessionsByDate(sessions);

  return (
    <div className="flex flex-col h-full bg-gray-900">
      <div className="p-4 border-b border-gray-700">
        <h3 className="text-lg font-semibold text-gray-100">
          Sessions ({sessions.length})
        </h3>
      </div>
      <div className="flex-1 overflow-y-auto">
        {sessions.length > 0 ? (
          <div>
            {Array.from(groupedSessions.entries()).map(([dateKey, dateSessions]) => (
              <div key={dateKey}>
                {/* Date Header */}
                <div className="sticky top-0 bg-gray-800 border-b border-gray-700 px-4 py-2 z-10">
                  <span className="text-sm font-semibold text-gray-300">{dateKey}</span>
                </div>

                {/* Sessions for this date - newest first */}
                {[...dateSessions].reverse().map((session, idx) => {
                  const isSelected = selectedSession?.session_id === session.session_id;
                  const isEven = idx % 2 === 0;

                  // Use last_active for display time
                  const date = new Date(session.last_active instanceof Date ? session.last_active : new Date(session.last_active));
                  const timeStr = date.toLocaleTimeString('de-DE', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  });

                  const projectName = parseProjectName(session.project_path);
                  const projectColor = getProjectColor(session.project_path);

                  return (
                    <div
                      key={session.session_id}
                      className={`px-3 py-2 cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-900 bg-opacity-50'
                          : isEven
                          ? 'bg-gray-900 hover:bg-gray-800'
                          : 'bg-gray-800 bg-opacity-50 hover:bg-gray-800'
                      }`}
                      onClick={() => onSessionClick(session)}
                    >
                      {/* Single line: Time, Project Badge, Event count */}
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-200 min-w-[45px]">
                          {timeStr}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium text-white ${projectColor} truncate max-w-[120px]`}>
                          {projectName}
                        </span>
                        <span className="text-xs text-gray-500 whitespace-nowrap ml-auto">
                          {session.event_count}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ) : (
          <div className="p-4 text-sm text-gray-500">
            No sessions found. Select a project to view sessions.
          </div>
        )}
      </div>
    </div>
  );
}
