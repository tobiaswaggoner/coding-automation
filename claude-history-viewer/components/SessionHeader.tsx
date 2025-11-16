'use client';

interface SessionHeaderProps {
  sessionId: string;
  projectPath: string;
  timestamp: string;
  model: string;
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

export default function SessionHeader({
  sessionId,
  projectPath,
  timestamp,
  model,
}: SessionHeaderProps) {
  const date = new Date(timestamp);
  const dateStr = date.toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const timeStr = date.toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const projectName = parseProjectName(projectPath);
  const projectColor = getProjectColor(projectPath);

  return (
    <div className="bg-gray-800 border-t-2 border-b-2 border-gray-600 p-4 mb-2 sticky top-0 z-10">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded text-sm font-bold text-white ${projectColor}`}>
            {projectName}
          </span>
          <span className="text-lg font-bold text-gray-200">
            {dateStr} {timeStr}
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs text-gray-600">ID: {sessionId.substring(0, 8)}</span>
        </div>
      </div>
    </div>
  );
}
