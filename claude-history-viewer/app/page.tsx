'use client';

import { useState, useEffect, useCallback } from 'react';
import ProjectFilter from '@/components/ProjectFilter';
import SessionList from '@/components/SessionList';
import ConversationStream from '@/components/ConversationStream';
import { Project, Session, ConversationEvent } from '@/lib/types';

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [projectSearch, setProjectSearch] = useState('');

  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);

  const [conversationStream, setConversationStream] = useState<ConversationEvent[]>([]);
  const [conversationHasMore, setConversationHasMore] = useState(true);
  const [conversationOffset, setConversationOffset] = useState(0);

  const [loading, setLoading] = useState(false);

  // Load projects on mount
  useEffect(() => {
    fetchProjects();
  }, []);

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
        ? `/api/sessions?${projectParams}&limit=100`
        : '/api/sessions?limit=100';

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

  const handleSessionClick = (session: Session) => {
    setSelectedSession(session);
    setConversationOffset(0);
    setConversationHasMore(true);

    // Load conversation for this session's project
    const projectPath = session.project_path;
    fetchConversation([projectPath], 0, 200);
  };

  const loadMoreConversation = useCallback(() => {
    if (selectedSession && !loading) {
      const projectPath = selectedSession.project_path;
      const newOffset = conversationOffset + 200;
      setConversationOffset(newOffset);
      fetchConversation([projectPath], newOffset, 200);
    }
  }, [selectedSession, conversationOffset, loading]);

  // Auto-scroll to selected session
  useEffect(() => {
    if (selectedSession && conversationStream.length > 0) {
      // Find first event of selected session
      const targetEvent = conversationStream.find(
        (event) => event.session_id === selectedSession.session_id
      );

      if (targetEvent) {
        setTimeout(() => {
          const element = document.getElementById(`event-${targetEvent.id}`);
          element?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      }
    }
  }, [selectedSession, conversationStream]);

  return (
    <div className="flex h-screen bg-gray-950">
      {/* Left Sidebar */}
      <div className="w-80 flex flex-col border-r border-gray-700">
        {/* Project Filter - Top */}
        <div className="h-96">
          <ProjectFilter
            projects={projects}
            selectedProjects={selectedProjects}
            onToggle={toggleProjectSelection}
            searchTerm={projectSearch}
            onSearchChange={setProjectSearch}
          />
        </div>

        {/* Session List - Bottom */}
        <div className="flex-1">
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
              Viewing: {selectedSession.project_path}
            </p>
          )}
        </div>
        <div className="flex-1 overflow-hidden">
          <ConversationStream
            events={conversationStream}
            hasMore={conversationHasMore}
            loadMore={loadMoreConversation}
          />
        </div>
      </div>
    </div>
  );
}
