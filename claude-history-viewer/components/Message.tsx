'use client';

import { ConversationEvent } from '@/lib/types';

interface MessageProps {
  event: ConversationEvent;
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

  return JSON.stringify(parsed, null, 2);
}

function extractToolUses(message: any): any[] {
  if (!message || !message.content || !Array.isArray(message.content)) {
    return [];
  }

  return message.content.filter((item: any) => item.type === 'tool_use');
}

export default function Message({ event }: MessageProps) {
  const content = extractMessageContent(event.message);
  const toolUses = extractToolUses(
    typeof event.message === 'string' ? JSON.parse(event.message) : event.message
  );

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

  const timestamp = new Date(event.timestamp).toLocaleString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div id={`event-${event.id}`} className={`p-4 mb-2 ${getMessageStyle()}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-gray-300">[{getMessageLabel()}]</span>
        <span className="text-xs text-gray-500">{timestamp}</span>
      </div>
      {content && (
        <div className="text-sm text-gray-200 whitespace-pre-wrap break-words">
          {content}
        </div>
      )}
      {toolUses.length > 0 && (
        <div className="mt-3 space-y-2">
          {toolUses.map((tool, idx) => (
            <div
              key={idx}
              className="bg-green-950 border-l-4 border-green-500 p-3 text-xs font-mono"
            >
              <div className="text-green-400 font-semibold mb-1">
                [Tool: {tool.name}]
              </div>
              <div className="text-gray-300">
                {JSON.stringify(tool.input, null, 2)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
