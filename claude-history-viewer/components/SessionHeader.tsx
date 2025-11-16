'use client';

interface SessionHeaderProps {
  sessionId: string;
  projectPath: string;
  timestamp: string;
  model: string;
}

export default function SessionHeader({
  sessionId,
  projectPath,
  timestamp,
  model,
}: SessionHeaderProps) {
  const date = new Date(timestamp).toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="bg-gray-800 border-t-2 border-b-2 border-gray-600 p-4 mb-2 sticky top-0 z-10">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <span className="text-lg font-bold text-gray-300">
            ══ Session {sessionId.substring(0, 8)}... ══
          </span>
          <span className="text-sm text-gray-400">{date}</span>
        </div>
        <div className="flex items-center space-x-4">
          <span className="text-xs text-gray-500">{model}</span>
          <span className="text-xs text-gray-600">{projectPath}</span>
        </div>
      </div>
    </div>
  );
}
