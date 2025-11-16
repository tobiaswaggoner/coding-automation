export interface Project {
  project_path: string;
  session_count: number;
  first_session: string;
  last_session: string;
  total_events: number;
}

export interface Session {
  session_id: string;
  project_path: string;
  is_agent: boolean;
  created_at: string | Date;
  last_active: string | Date;
  event_count: number;
  model: string;
}

export interface ConversationEvent {
  id: number;
  session_id: string;
  uuid: string;
  type: string;
  timestamp: string;
  message: any;
  cwd: string;
  git_branch: string;
  project_path: string;
  is_agent: boolean;
  model: string;
}
