'use client';

import { useState } from 'react';
import { ConversationEvent } from '@/lib/types';

interface MessageProps {
  event: ConversationEvent;
  searchQuery?: string;
}

function extractMessageContent(message: any): string {
  if (!message) return '';

  const parsed = typeof message === 'string' ? JSON.parse(message) : message;

  if (typeof parsed.content === 'string') {
    return parsed.content;
  }

  if (Array.isArray(parsed.content)) {
    return parsed.content
      .filter((item: any) => item.type === 'text' || item.type === 'thinking')
      .map((item: any) => item.text || item.thinking || '')
      .join('\n\n');
  }

  return '';
}

function extractToolUses(message: any): any[] {
  if (!message || !message.content || !Array.isArray(message.content)) {
    return [];
  }

  return message.content.filter((item: any) => item.type === 'tool_use');
}

function extractToolResults(message: any): any[] {
  if (!message || !message.content || !Array.isArray(message.content)) {
    return [];
  }

  return message.content.filter((item: any) => item.type === 'tool_result');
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

function highlightText(text: string, query: string): JSX.Element {
  if (!query.trim()) {
    return <>{text}</>;
  }

  const parts = text.split(new RegExp(`(${query})`, 'gi'));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === query.toLowerCase() ? (
          <mark key={i} className="bg-yellow-500 text-black">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

export default function Message({ event, searchQuery = '' }: MessageProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const parsed = typeof event.message === 'string' ? JSON.parse(event.message) : event.message;
  const content = extractMessageContent(event.message);
  const toolUses = extractToolUses(parsed);
  const toolResults = extractToolResults(parsed);

  // Skip rendering if it's a user message with no content and only tool results
  if (event.type === 'user' && !content && toolResults.length > 0 && toolUses.length === 0) {
    return null;
  }

  const getMessageStyle = () => {
    switch (event.type) {
      case 'user':
        return 'bg-blue-950 border-l-4 border-blue-500';
      case 'assistant':
        return 'bg-purple-950 border-l-4 border-purple-500';
      case 'system':
        return 'bg-orange-950 border-l-4 border-orange-500 italic';
      default:
        return 'bg-gray-800 border-l-4 border-gray-500';
    }
  };

  const getMessageLabel = () => {
    switch (event.type) {
      case 'user':
        return 'USER';
      case 'assistant':
        return 'ASSISTANT';
      case 'system':
        return 'SYSTEM';
      default:
        return event.type.toUpperCase();
    }
  };

  const date = new Date(event.timestamp);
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

  const hasContent = content || toolUses.length > 0 || toolResults.length > 0;

  if (!hasContent) {
    return null;
  }

  const projectName = parseProjectName(event.project_path);
  const projectColor = getProjectColor(event.project_path);

  return (
    <div
      id={`event-${event.id}`}
      data-session-id={event.session_id}
      className={`p-4 mb-2 ${getMessageStyle()}`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-3">
          <span className="text-xs font-semibold text-gray-300">[{getMessageLabel()}]</span>
          <span className={`px-2 py-0.5 rounded text-xs font-medium text-white ${projectColor}`}>
            {projectName}
          </span>
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-xs text-gray-500">{dateStr} {timeStr}</span>
          {event.git_branch && (
            <span className="text-xs text-gray-600">
              {event.git_branch}
            </span>
          )}
        </div>
      </div>
      {content && (
        <div className="relative">
          <div
            className={`text-sm text-gray-200 whitespace-pre-wrap break-words overflow-hidden ${
              !isExpanded ? 'max-h-[150px]' : ''
            }`}
          >
            {highlightText(content, searchQuery)}
          </div>
          {content.length > 500 && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="mt-2 text-xs text-blue-400 hover:text-blue-300 underline"
            >
              {isExpanded ? '▲ Show less' : '▼ Show more'}
            </button>
          )}
        </div>
      )}
      {toolUses.length > 0 && (
        <div className="mt-3 space-y-2">
          {toolUses.map((tool, idx) => (
            <div
              key={idx}
              className="bg-green-950 border-l-4 border-green-500 p-3 rounded"
            >
              <div className="text-green-400 font-semibold mb-2 text-xs">
                🔧 Tool Call: {tool.name}
              </div>
              <div className="text-gray-300 text-xs font-mono bg-black bg-opacity-30 p-2 rounded">
                {JSON.stringify(tool.input, null, 2)}
              </div>
            </div>
          ))}
        </div>
      )}
      {toolResults.length > 0 && (
        <div className="mt-3 space-y-2">
          {toolResults.map((result, idx) => {
            const isError = result.is_error || result.content?.includes('error');
            return (
              <div
                key={idx}
                className={`border-l-4 p-3 rounded ${
                  isError
                    ? 'bg-red-950 border-red-500'
                    : 'bg-cyan-950 border-cyan-500'
                }`}
              >
                <div className={`font-semibold mb-2 text-xs ${
                  isError ? 'text-red-400' : 'text-cyan-400'
                }`}>
                  {isError ? '❌' : '✓'} Tool Result: {result.tool_use_id?.substring(0, 8)}...
                </div>
                <div className="text-gray-300 text-xs font-mono bg-black bg-opacity-30 p-2 rounded max-h-40 overflow-y-auto">
                  {typeof result.content === 'string'
                    ? result.content.substring(0, 500) + (result.content.length > 500 ? '...' : '')
                    : JSON.stringify(result.content, null, 2).substring(0, 500)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
