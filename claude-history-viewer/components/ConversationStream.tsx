'use client';

import { ConversationEvent } from '@/lib/types';
import InfiniteScroll from 'react-infinite-scroll-component';
import Message from './Message';
import SessionHeader from './SessionHeader';
import React from 'react';

interface ConversationStreamProps {
  events: ConversationEvent[];
  hasMore: boolean;
  loadMore: () => void;
  searchQuery?: string;
}

export default function ConversationStream({
  events,
  hasMore,
  loadMore,
  searchQuery = '',
}: ConversationStreamProps) {
  let lastSessionId: string | null = null;

  if (events.length === 0) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900">
        <div className="text-center">
          <p className="text-gray-500 text-lg">No conversation selected</p>
          <p className="text-gray-600 text-sm mt-2">
            Select a session from the left sidebar to view the conversation
          </p>
        </div>
      </div>
    );
  }

  return (
    <div id="conversation-scroll" className="h-full overflow-auto bg-gray-900">
      <InfiniteScroll
        dataLength={events.length}
        next={loadMore}
        hasMore={hasMore}
        loader={
          <div className="p-4 text-center text-gray-500">Loading more...</div>
        }
        scrollableTarget="conversation-scroll"
        scrollThreshold={0.9}
      >
        {events.map((event) => {
          const showSessionHeader = event.session_id !== lastSessionId;
          lastSessionId = event.session_id;

          return (
            <React.Fragment key={event.id}>
              {showSessionHeader && (
                <SessionHeader
                  sessionId={event.session_id}
                  projectPath={event.project_path}
                  timestamp={event.timestamp}
                  model={event.model}
                />
              )}
              <Message event={event} searchQuery={searchQuery} />
            </React.Fragment>
          );
        })}
      </InfiniteScroll>
    </div>
  );
}
