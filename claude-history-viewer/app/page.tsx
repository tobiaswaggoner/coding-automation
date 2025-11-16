'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import ProjectFilter from '@/components/ProjectFilter';
import SessionList from '@/components/SessionList';
import ConversationStream from '@/components/ConversationStream';
import SearchBar from '@/components/SearchBar';
import { Project, Session, ConversationEvent } from '@/lib/types';

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>(() => {
    // Load from localStorage on mount
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('selectedProjects');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });
  const [projectSearch, setProjectSearch] = useState('');

  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);

  const [conversationStream, setConversationStream] = useState<ConversationEvent[]>([]);
  const [conversationHasMore, setConversationHasMore] = useState(true);
  const [conversationOffset, setConversationOffset] = useState(0);

  const [loading, setLoading] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchIndex, setSearchIndex] = useState(0);

  // Load projects on mount
  useEffect(() => {
    fetchProjects();
  }, []);

  // Save selected projects to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('selectedProjects', JSON.stringify(selectedProjects));
    }
  }, [selectedProjects]);

  // Load sessions when selected projects change
  useEffect(() => {
    if (selectedProjects.length > 0) {
      fetchSessions();
    } else {
      setSessions([]);
      setSelectedSession(null);
      setConversationStream([]);
    }
  }, [selectedProjects]);

  const fetchProjects = async () => {
    try {
      const response = await fetch('/api/projects?limit=100');
      const data = await response.json();
      setProjects(data.projects);
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  };

  const fetchSessions = async () => {
    try {
      const projectParams = selectedProjects.map((p) => `projects[]=${encodeURIComponent(p)}`).join('&');
      const url = selectedProjects.length > 0
        ? `/api/sessions?${projectParams}&limit=10000`
        : '/api/sessions?limit=10000';

      const response = await fetch(url);
      const data = await response.json();
      setSessions(data.sessions);
    } catch (error) {
      console.error('Error fetching sessions:', error);
    }
  };

  const fetchConversation = async (projectPaths: string[], offset: number, limit: number) => {
    try {
      setLoading(true);
      const projectParams = projectPaths.map((p) => `projects[]=${encodeURIComponent(p)}`).join('&');
      const url = `/api/conversation?${projectParams}&limit=${limit}&offset=${offset}`;

      const response = await fetch(url);
      const data = await response.json();

      if (offset === 0) {
        setConversationStream(data.events);
      } else {
        setConversationStream((prev) => [...prev, ...data.events]);
      }

      setConversationHasMore(data.events.length === limit);
    } catch (error) {
      console.error('Error fetching conversation:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleProjectSelection = (projectPath: string) => {
    setSelectedProjects((prev) =>
      prev.includes(projectPath)
        ? prev.filter((p) => p !== projectPath)
        : [...prev, projectPath]
    );
    setSelectedSession(null);
    setConversationStream([]);
    setConversationOffset(0);
  };

  const handleSessionClick = async (session: Session) => {
    setSelectedSession(session);
    setConversationOffset(0);
    setConversationHasMore(true);

    // Load conversation for this session's project - load more initially
    const projectPath = session.project_path;
    await fetchConversation([projectPath], 0, 1000);

    // After loading, scroll to the session
    setTimeout(() => {
      const targetEvent = document.querySelector(`[data-session-id="${session.session_id}"]`);
      if (targetEvent) {
        targetEvent.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 300);
  };

  const loadMoreConversation = useCallback(() => {
    if (selectedSession && !loading) {
      const projectPath = selectedSession.project_path;
      const newOffset = conversationOffset + 1000;
      setConversationOffset(newOffset);
      fetchConversation([projectPath], newOffset, 1000);
    }
  }, [selectedSession, conversationOffset, loading]);

  // Search functionality
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];

    const query = searchQuery.toLowerCase();
    return conversationStream
      .map((event, index) => {
        const parsed = typeof event.message === 'string' ? JSON.parse(event.message) : event.message;
        let content = '';

        if (typeof parsed.content === 'string') {
          content = parsed.content;
        } else if (Array.isArray(parsed.content)) {
          content = parsed.content
            .filter((item: any) => item.type === 'text' || item.type === 'thinking')
            .map((item: any) => item.text || item.thinking || '')
            .join(' ');
        }

        if (content.toLowerCase().includes(query)) {
          return { eventId: event.id, index };
        }
        return null;
      })
      .filter(Boolean) as { eventId: number; index: number }[];
  }, [conversationStream, searchQuery]);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    setSearchIndex(0);
  }, []);

  const handleNextResult = useCallback(() => {
    if (searchResults.length > 0) {
      const newIndex = (searchIndex + 1) % searchResults.length;
      setSearchIndex(newIndex);
      const result = searchResults[newIndex];
      const element = document.getElementById(`event-${result.eventId}`);
      element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [searchResults, searchIndex]);

  const handlePreviousResult = useCallback(() => {
    if (searchResults.length > 0) {
      const newIndex = searchIndex === 0 ? searchResults.length - 1 : searchIndex - 1;
      setSearchIndex(newIndex);
      const result = searchResults[newIndex];
      const element = document.getElementById(`event-${result.eventId}`);
      element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [searchResults, searchIndex]);

  // Auto-scroll to first search result when query changes
  useEffect(() => {
    if (searchResults.length > 0 && searchIndex === 0) {
      const result = searchResults[0];
      setTimeout(() => {
        const element = document.getElementById(`event-${result.eventId}`);
        element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }, [searchResults, searchIndex]);

  return (
    <div className="flex h-screen bg-gray-950">
      {/* Left Sidebar */}
      <div className="w-64 flex flex-col border-r border-gray-700">
        {/* Project Filter - Collapsible at top */}
        <ProjectFilter
          projects={projects}
          selectedProjects={selectedProjects}
          onToggle={toggleProjectSelection}
          searchTerm={projectSearch}
          onSearchChange={setProjectSearch}
        />

        {/* Session List - Takes remaining space */}
        <div className="flex-1 min-h-0">
          <SessionList
            sessions={sessions}
            selectedSession={selectedSession}
            onSessionClick={handleSessionClick}
          />
        </div>
      </div>

      {/* Main Content - Conversation Stream */}
      <div className="flex-1 flex flex-col">
        <div className="bg-gray-900 border-b border-gray-700 p-4">
          <h1 className="text-2xl font-bold text-gray-100">
            Claude Code Session History Viewer
          </h1>
          {selectedSession && (
            <p className="text-sm text-gray-400 mt-1">
              Viewing: {selectedSession.project_path} - {new Date(selectedSession.last_active).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })} {new Date(selectedSession.last_active).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', hour12: false })}
            </p>
          )}
        </div>
        {conversationStream.length > 0 && (
          <SearchBar
            onSearch={handleSearch}
            currentIndex={searchIndex}
            totalResults={searchResults.length}
            onNext={handleNextResult}
            onPrevious={handlePreviousResult}
          />
        )}
        <div className="flex-1 overflow-hidden">
          <ConversationStream
            events={conversationStream}
            hasMore={conversationHasMore}
            loadMore={loadMoreConversation}
            searchQuery={searchQuery}
          />
        </div>
      </div>
    </div>
  );
}
