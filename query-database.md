# Claude Code Session History Viewer - Implementation Plan

## Overview

A web-based UI to visualize Claude Code session history from PostgreSQL, allowing chronological browsing of conversations across projects and sessions.

## User Stories

1. **View all sessions chronologically** - See all work across all projects in timeline order
2. **Filter by project** - Select a project to view only its sessions
3. **View continuous conversation** - Click a session to see the full conversation stream for that project, scrolling through all sessions chronologically
4. **Color-coded messages** - Distinguish between user, assistant, system messages visually

## Technology Stack

**Recommendation: React + Express**
- **Frontend**: React (better for complex state management and dynamic filtering)
- **Backend**: Express.js (simple REST API for database queries)
- **Database**: PostgreSQL (existing)
- **Styling**: CSS with color coding for message types

## Database Queries Needed

### 1. Get All Projects with Stats (Paginated)
```sql
-- Get total count
SELECT COUNT(DISTINCT project_path) as total FROM sessions;

-- Get projects with pagination
SELECT
  project_path,
  COUNT(DISTINCT session_id) as session_count,
  MIN(created_at) as first_session,
  MAX(last_active) as last_session,
  SUM(event_count) as total_events
FROM sessions
GROUP BY project_path
ORDER BY last_session DESC
LIMIT $1 OFFSET $2;
```

### 2. Search Projects
```sql
SELECT
  project_path,
  COUNT(DISTINCT session_id) as session_count,
  MAX(last_active) as last_session
FROM sessions
WHERE project_path ILIKE $1  -- e.g., '%search-term%'
GROUP BY project_path
ORDER BY last_session DESC
LIMIT 20;
```

### 3. Get Sessions for Selected Projects (Paginated for Infinite Scroll)
```sql
-- Multiple projects selected
SELECT
  session_id,
  project_path,
  is_agent,
  created_at,
  last_active,
  event_count,
  model
FROM sessions
WHERE project_path = ANY($1)  -- Array of selected project paths
ORDER BY created_at DESC
LIMIT $2 OFFSET $3;

-- All projects (no filter)
SELECT
  session_id,
  project_path,
  is_agent,
  created_at,
  last_active,
  event_count,
  model
FROM sessions
ORDER BY created_at DESC
LIMIT $1 OFFSET $2;
```

### 4. Get Conversation Stream (Infinite Scroll with Pagination)
```sql
-- For selected projects (multi-select support)
SELECT
  e.id,
  e.session_id,
  e.uuid,
  e.type,
  e.timestamp,
  e.message,
  e.cwd,
  e.git_branch,
  s.project_path,
  s.is_agent,
  s.model
FROM events e
JOIN sessions s ON e.session_id = s.session_id
WHERE s.project_path = ANY($1)  -- Array of selected project paths
  AND e.type IN ('user', 'assistant', 'system')
ORDER BY e.timestamp ASC
LIMIT $2 OFFSET $3;

-- For all projects (no filter)
SELECT
  e.id,
  e.session_id,
  e.uuid,
  e.type,
  e.timestamp,
  e.message,
  e.cwd,
  e.git_branch,
  s.project_path,
  s.is_agent,
  s.model
FROM events e
JOIN sessions s ON e.session_id = s.session_id
WHERE e.type IN ('user', 'assistant', 'system')
ORDER BY e.timestamp ASC
LIMIT $1 OFFSET $2;

-- Get total count for progress indicator
SELECT COUNT(*) as total
FROM events e
JOIN sessions s ON e.session_id = s.session_id
WHERE s.project_path = ANY($1)
  AND e.type IN ('user', 'assistant', 'system');
```

## UI Layout

```
┌─────────────────────────────┬───────────────────────────────────────────────┐
│  Claude Code History        │                                               │
├─────────────────────────────┤     CONVERSATION STREAM (Project-wide)        │
│                             │                                               │
│  ▼ PROJECTS (3 selected)    │  ┌─────────────────────────────────────────┐ │
│    [Search projects...]     │  │ ══ Session c9cf... ══ 2025-11-15 10:30 │ │
│                             │  ├─────────────────────────────────────────┤ │
│    ☑ coding-automation      │  │ [USER] 10:30:15                         │ │
│    ☑ web-dashboard          │  │ Help me implement...                    │ │
│    □ api-service            │  └─────────────────────────────────────────┘ │
│    □ project-alpha          │                                               │
│    ... (virtual scroll)     │  ┌─────────────────────────────────────────┐ │
│                             │  │ [ASSISTANT] 10:30:45                    │ │
├─────────────────────────────┤  │ I'll help you...                        │ │
│                             │  │   [Tool: Read] file.js                  │ │
│  SESSIONS (filtered)        │  └─────────────────────────────────────────┘ │
│                             │                                               │
│  ● 2025-11-16 14:30 (02:15) │  ┌─────────────────────────────────────────┐ │
│    coding-automation        │  │ ══ Session a1b2... ══ 2025-11-15 11:45 │ │← Jump here when
│                             │  ├─────────────────────────────────────────┤ │  session clicked
│  ○ 2025-11-16 10:00 (01:30) │  │ [USER] 11:45:30                         │ │
│    coding-automation        │  │ Fix the bug...                          │ │
│                             │  └─────────────────────────────────────────┘ │
│  ○ 2025-11-15 14:20 (00:45) │                                               │
│    web-dashboard            │  ┌─────────────────────────────────────────┐ │
│                             │  │ [ASSISTANT] 11:46:00                    │ │
│  ○ 2025-11-15 11:45 (00:15) │  │ Let me fix that...                      │ │
│    web-dashboard            │  └─────────────────────────────────────────┘ │
│                             │                                               │
│  ○ 2025-11-15 10:30 (03:20) │  ... (infinite scroll loads more)            │
│    coding-automation        │                                               │
│                             │  [Loading more...]                            │
│  ... (virtual scroll)       │                                               │
│                             │                                               │
└─────────────────────────────┴───────────────────────────────────────────────┘
```

**Key Features:**
- **Left sidebar - Top**: Project filter (multi-select checkboxes + search)
- **Left sidebar - Bottom**: Chronological session list (filtered by selected projects)
- **Main area**: Infinite scroll showing ALL conversations for the project(s) of the selected session
- **Session selection logic**:
  1. Click session → Shows all conversations for that session's project
  2. Auto-scrolls to the selected session's first message
  3. Session headers mark boundaries in the stream

## Component Structure

### Backend (Express.js)

**File: `server.js`**
```javascript
const express = require('express');
const { Client } = require('pg');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// API Routes with pagination support:
// GET /api/projects?limit=20&offset=0&search=term
//   → Get projects with pagination and optional search
//
// GET /api/sessions?projects[]=path1&projects[]=path2&limit=50&offset=0
//   → Get sessions for selected projects (or all if no filter)
//
// GET /api/conversation?projects[]=path1&projects[]=path2&limit=100&offset=0
//   → Get conversation events with infinite scroll
//
// GET /api/conversation/count?projects[]=path1
//   → Get total event count for progress indicator

// Serve React app
app.use(express.static(path.join(__dirname, 'build')));
```

### Frontend (React)

**File Structure:**
```
src/
├── App.js                      - Main app with state management
├── components/
│   ├── Sidebar.js              - Left sidebar container
│   ├── ProjectFilter.js        - Top: project multi-select with search (virtual scroll)
│   ├── SessionList.js          - Bottom: session list filtered by projects (virtual scroll)
│   ├── ConversationStream.js   - Main area: infinite scroll conversation
│   ├── Message.js              - Individual message component
│   └── SessionHeader.js        - Session divider in stream
├── hooks/
│   ├── useProjects.js          - Load projects with search
│   ├── useSessions.js          - Load sessions filtered by selected projects
│   └── useConversation.js      - Load conversation for selected session's project
├── styles/
│   └── App.css                 - Styling with color coding
└── index.js                    - Entry point
```

**Key Libraries to Add:**
```json
{
  "react-window": "^1.8.10",        // Virtual scrolling for projects/sessions
  "react-infinite-scroll-component": "^6.1.0"  // Infinite scroll for conversation
}
```

## Implementation Details

### Color Coding

```css
.message-user {
  background: #e3f2fd;  /* Light blue */
  border-left: 4px solid #2196f3;
}

.message-assistant {
  background: #f3e5f5;  /* Light purple */
  border-left: 4px solid #9c27b0;
}

.message-system {
  background: #fff3e0;  /* Light orange */
  border-left: 4px solid #ff9800;
  font-style: italic;
}

.tool-use {
  background: #e8f5e9;  /* Light green */
  border-left: 4px solid #4caf50;
  font-family: monospace;
}
```

### Message Content Extraction

Since messages are stored as JSONB, we need to extract readable content:

```javascript
function extractMessageContent(message) {
  if (!message) return '';

  const parsed = typeof message === 'string' ? JSON.parse(message) : message;

  if (typeof parsed.content === 'string') {
    return parsed.content;
  }

  if (Array.isArray(parsed.content)) {
    return parsed.content
      .filter(item => item.type === 'text' || item.type === 'thinking')
      .map(item => item.text || item.thinking || '')
      .join('\n\n');
  }

  return JSON.stringify(parsed, null, 2);
}

function extractToolUses(message) {
  if (!message || !message.content || !Array.isArray(message.content)) {
    return [];
  }

  return message.content.filter(item => item.type === 'tool_use');
}
```

### State Management

```javascript
// App.js state
const [projects, setProjects] = useState([]);
const [selectedProjects, setSelectedProjects] = useState([]);  // Multi-select array for filtering
const [projectSearch, setProjectSearch] = useState('');

const [sessions, setSessions] = useState([]);              // All sessions (filtered by selectedProjects)
const [selectedSession, setSelectedSession] = useState(null);  // Currently selected session

const [conversationStream, setConversationStream] = useState([]);
const [conversationHasMore, setConversationHasMore] = useState(true);
const [conversationOffset, setConversationOffset] = useState(0);

const [loading, setLoading] = useState(false);

// Handlers
const toggleProjectSelection = (projectPath) => {
  setSelectedProjects(prev =>
    prev.includes(projectPath)
      ? prev.filter(p => p !== projectPath)
      : [...prev, projectPath]
  );
  // Reset selected session when project filter changes
  setSelectedSession(null);
};

const handleSessionClick = (session) => {
  setSelectedSession(session);

  // Load conversation for this session's project
  const projectPath = session.project_path;
  loadConversationForProject(projectPath);

  // After loading, scroll to this session's first message
  // (handled in useEffect)
};

const loadConversationForProject = (projectPath) => {
  // Reset and load all conversation for this single project
  setConversationStream([]);
  setConversationOffset(0);
  fetchConversation([projectPath], 0, 200);
};

const loadMoreConversation = () => {
  // Fetch next page of conversation events
  const projectPath = selectedSession?.project_path;
  if (projectPath) {
    fetchConversation([projectPath], conversationOffset, 200);
    setConversationOffset(prev => prev + 200);
  }
};

// Effect: Auto-scroll to selected session
useEffect(() => {
  if (selectedSession && conversationStream.length > 0) {
    // Find first event of selected session
    const targetEvent = conversationStream.find(
      event => event.session_id === selectedSession.session_id
    );

    if (targetEvent) {
      const element = document.getElementById(`event-${targetEvent.id}`);
      element?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}, [selectedSession, conversationStream]);
```

### Conversation Stream Behavior

1. **Initial state** (no session selected): Conversation stream is empty or shows placeholder
2. **Session clicked**:
   - Load ALL conversation events for that session's project (chronologically)
   - Auto-scroll to the first event of the clicked session
3. **Infinite scroll**: Load conversation in chunks of 200 events as user scrolls
4. **Session headers**: Show session boundaries with date/time
5. **Navigation**: User can scroll freely through entire project history, seeing context before/after selected session

### Infinite Scroll with Session Headers

```javascript
// ConversationStream.js
import InfiniteScroll from 'react-infinite-scroll-component';

function ConversationStream({ events, hasMore, loadMore }) {
  // Group events by session for headers
  let lastSessionId = null;

  return (
    <InfiniteScroll
      dataLength={events.length}
      next={loadMore}
      hasMore={hasMore}
      loader={<div className="loading">Loading more...</div>}
      scrollThreshold={0.9}
    >
      {events.map((event, index) => {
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
            <Message event={event} />
          </React.Fragment>
        );
      })}
    </InfiniteScroll>
  );
}
```

### Virtual Scrolling for Projects

```javascript
// ProjectFilter.js
import { FixedSizeList as List } from 'react-window';

function ProjectFilter({ projects, selectedProjects, onToggle, searchTerm, onSearchChange }) {
  const filteredProjects = projects.filter(p =>
    p.project_path.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const Row = ({ index, style }) => {
    const project = filteredProjects[index];
    const isSelected = selectedProjects.includes(project.project_path);

    return (
      <div style={style} className="project-row">
        <label>
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggle(project.project_path)}
          />
          <span className="project-name">{project.project_path}</span>
          <span className="session-count">({project.session_count})</span>
        </label>
      </div>
    );
  };

  return (
    <div className="project-filter">
      <h3>Projects</h3>
      <input
        type="text"
        placeholder="Search projects..."
        value={searchTerm}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      <List
        height={300}
        itemCount={filteredProjects.length}
        itemSize={35}
        width="100%"
      >
        {Row}
      </List>
    </div>
  );
}
```

### Virtual Scrolling for Sessions

```javascript
// SessionList.js
import { FixedSizeList as List } from 'react-window';

function SessionList({ sessions, selectedSession, onSessionClick }) {
  const formatDuration = (createdAt, lastActive) => {
    const start = new Date(createdAt);
    const end = new Date(lastActive);
    const diffMs = end - start;
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  };

  const Row = ({ index, style }) => {
    const session = sessions[index];
    const isSelected = selectedSession?.session_id === session.session_id;
    const date = new Date(session.created_at).toLocaleString('de-DE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
    const duration = formatDuration(session.created_at, session.last_active);

    return (
      <div
        style={style}
        className={`session-row ${isSelected ? 'selected' : ''}`}
        onClick={() => onSessionClick(session)}
      >
        <div className="session-date">{date}</div>
        <div className="session-duration">({duration})</div>
        <div className="session-project">{session.project_path}</div>
      </div>
    );
  };

  return (
    <div className="session-list">
      <h3>Sessions ({sessions.length})</h3>
      <List
        height={500}
        itemCount={sessions.length}
        itemSize={60}  // Increased for duration line
        width="100%"
      >
        {Row}
      </List>
    </div>
  );
}
```

## Implementation Steps

### Phase 1: Backend Setup
1. Create `server.js` with Express
2. Implement database connection
3. Create API endpoints:
   - `/api/projects`
   - `/api/sessions`
   - `/api/conversation`
4. Test endpoints with curl/Postman

### Phase 2: React Setup
1. Initialize React app (`npx create-react-app claude-viewer`)
2. Install dependencies (`pg`, `express`, `cors`)
3. Create component structure
4. Set up basic routing and state

### Phase 3: UI Components
1. **ProjectList**: Clickable project list with stats
2. **SessionList**: Sessions with timestamps, filtered by project
3. **ConversationStream**: Scrollable message list
4. **Message**: Individual message with color coding and content extraction

### Phase 4: Integration
1. Connect components to API
2. Implement filtering logic
3. Add auto-scroll behavior
4. Test with real data

### Phase 5: Polish
1. Add loading states
2. Error handling
3. Responsive design
4. Date/time formatting
5. Session metadata display (model, event count, etc.)

## Additional Features (Optional)

1. **Search**: Full-text search across conversations
2. **Export**: Export conversation to markdown
3. **Statistics**: Show tool usage stats for selected project/session
4. **Filters**: Filter by date range, model used, etc.
5. **Themes**: Dark mode toggle
6. **Code highlighting**: Syntax highlighting for code in messages

## File Structure

```
coding-automation/
├── server.js                 # Express backend
├── import-to-postgres.js     # (existing)
├── query-db.js              # (existing)
├── package.json             # Updated with new dependencies
├── src/                     # React frontend
│   ├── App.js
│   ├── App.css
│   ├── index.js
│   ├── components/
│   │   ├── ProjectList.js
│   │   ├── SessionList.js
│   │   ├── ConversationStream.js
│   │   └── Message.js
│   └── hooks/
│       └── useDatabase.js
└── public/
    └── index.html
```

## Dependencies to Add

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-window": "^1.8.10",
    "react-infinite-scroll-component": "^6.1.0",
    "express": "^4.18.2",
    "pg": "^8.11.3",
    "cors": "^2.8.5"
  },
  "devDependencies": {
    "react-scripts": "5.0.1",
    "concurrently": "^8.2.2"
  },
  "scripts": {
    "start": "concurrently \"npm run server\" \"npm run client\"",
    "server": "node server.js",
    "client": "react-scripts start",
    "build": "react-scripts build"
  }
}
```

## Development Workflow

1. `npm install` - Install all dependencies
2. `npm run server` - Start Express server (port 3001)
3. `npm run client` - Start React dev server (port 3000)
4. Or `npm start` - Start both concurrently

## Testing Queries

Before building the UI, verify these queries work:

```bash
node -e "
const { Client } = require('pg');
const client = new Client({
  host: 'localhost',
  port: 5433,
  user: 'codeinventory_test',
  password: 'test123456',
  database: 'claude_sessions'
});

client.connect()
  .then(() => client.query('SELECT project_path, COUNT(*) FROM sessions GROUP BY project_path'))
  .then(res => console.log(res.rows))
  .finally(() => client.end());
"
```

## Performance Considerations

### For 50-60 Projects
- **Virtual scrolling** (react-window) renders only visible project rows
- **Search filter** reduces visible list instantly
- **Collapsible panel** to hide when not needed

### For Thousands of Sessions
- **Infinite scroll** loads conversation in chunks (100-200 events)
- **Pagination** on backend prevents loading all data at once
- **Session headers** show boundaries without loading full session metadata
- **Optional session sidebar** can be hidden by default

### Database Optimization
- Indexes on `timestamp`, `session_id`, `project_path` already exist
- Using `LIMIT/OFFSET` for pagination
- Array parameter `ANY($1)` for multi-project filtering is efficient

## User Flow Summary

1. **App loads**: User sees project list (top-left) and empty session list (bottom-left)
2. **Select projects**: User checks one or more projects → Session list updates to show filtered sessions
3. **Click session**:
   - Conversation stream loads all events for that session's project
   - Auto-scrolls to the selected session's first event
   - User can scroll up/down to see context from other sessions in same project
4. **Infinite scroll**: As user scrolls, more events load automatically
5. **Session headers**: Clear visual markers show session boundaries in the stream

## Summary

This plan creates a React + Express application that:
- **Left sidebar**: Two-part layout
  - Top: Project filter (multi-select checkboxes, search, virtual scroll)
  - Bottom: Session list (filtered by selected projects, virtual scroll)
- **Main area**: Conversation stream
  - Shows all conversation for selected session's project
  - Auto-scrolls to selected session on click
  - Infinite scroll for performance
  - Session headers mark boundaries
- **Handles scale**: 50-60 projects, thousands of sessions via virtual/infinite scrolling
- **Color-coded messages**: User (blue), Assistant (purple), System (orange), Tools (green)

The implementation leverages:
- **react-window** for virtualizing project and session lists
- **react-infinite-scroll-component** for conversation stream
- **Express + pg** for paginated database queries
- **Simple, focused UI** - only project filter (no date/model filters)

The entire build can be completed in a single implementation session.
