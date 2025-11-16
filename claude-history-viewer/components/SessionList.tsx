'use client';

import { Session } from '@/lib/types';
import { List } from 'react-window';

interface SessionListProps {
  sessions: Session[];
  selectedSession: Session | null;
  onSessionClick: (session: Session) => void;
}

interface RowComponentProps {
  index: number;
  style: React.CSSProperties;
  sessions: Session[];
  selectedSession: Session | null;
  onSessionClick: (session: Session) => void;
}

function formatDuration(createdAt: string, lastActive: string) {
  const start = new Date(createdAt);
  const end = new Date(lastActive);
  const diffMs = end.getTime() - start.getTime();
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

function RowComponent({ index, style, sessions, selectedSession, onSessionClick }: RowComponentProps) {
  const session = sessions[index];
  const isSelected = selectedSession?.session_id === session.session_id;
  const date = new Date(session.created_at).toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  const duration = formatDuration(session.created_at, session.last_active);

  return (
    <div
      style={style}
      className={`px-2 py-1 cursor-pointer ${
        isSelected ? 'bg-blue-900' : 'hover:bg-gray-800'
      }`}
      onClick={() => onSessionClick(session)}
    >
      <div className="p-3 rounded">
        <div className="flex items-center mb-1">
          <span className={`text-xl mr-2 ${isSelected ? 'text-blue-400' : 'text-gray-500'}`}>
            {isSelected ? '●' : '○'}
          </span>
          <span className="text-sm font-medium text-gray-200">{date}</span>
        </div>
        <div className="ml-7">
          <div className="text-xs text-gray-400">({duration})</div>
          <div className="text-xs text-gray-500 truncate mt-1">
            {session.project_path}
          </div>
          <div className="text-xs text-gray-600 mt-1">
            {session.model} • {session.event_count} events
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SessionList({
  sessions,
  selectedSession,
  onSessionClick,
}: SessionListProps) {
  return (
    <div className="flex flex-col h-full bg-gray-900">
      <div className="p-4 border-b border-gray-700">
        <h3 className="text-lg font-semibold text-gray-100">
          Sessions ({sessions.length})
        </h3>
      </div>
      <div className="flex-1 overflow-hidden">
        {sessions.length > 0 ? (
          <List
            rowCount={sessions.length}
            rowHeight={100}
            rowComponent={(props) => (
              <RowComponent
                {...props}
                sessions={sessions}
                selectedSession={selectedSession}
                onSessionClick={onSessionClick}
              />
            )}
            rowProps={{
              sessions,
              selectedSession,
              onSessionClick,
            }}
            style={{ height: '500px', width: '100%' }}
          />
        ) : (
          <div className="p-4 text-sm text-gray-500">
            No sessions found. Select a project to view sessions.
          </div>
        )}
      </div>
    </div>
  );
}
