# Claude Code Session History Viewer

A Next.js web application to visualize Claude Code session history from PostgreSQL, allowing chronological browsing of conversations across projects and sessions.

## Features

- **Project Filter**: Multi-select projects with search functionality
- **Session List**: View all sessions for selected projects with timestamps and durations
- **Conversation Stream**: Infinite scroll through complete conversation history
- **Color-coded Messages**: Visual distinction between user, assistant, and system messages
- **Dark Theme**: Easy on the eyes with a modern dark interface
- **Virtual Scrolling**: Efficient rendering for large datasets

## Prerequisites

- Node.js 18+ installed
- PostgreSQL database running on localhost:5433
- Database credentials:
  - User: `codeinventory_test`
  - Password: `test123456`
  - Database: `claude_sessions`

## Installation

```bash
cd claude-history-viewer
npm install
```

## Running the Application

### Development Mode

```bash
npm run dev
```

The application will automatically find a free port (avoiding 3000-3002) and start the development server.
Check the console output for the URL (e.g., http://localhost:57826).

### Production Build

```bash
npm run build
npm start
```

## Usage

1. **Select Projects**:
   - Use the search box to filter projects
   - Click checkboxes to select one or more projects
   - The session list will update to show sessions from selected projects

2. **View Sessions**:
   - Browse the chronological session list in the left sidebar
   - Each session shows:
     - Date and time
     - Duration (HH:MM format)
     - Project path
     - Model used
     - Event count

3. **View Conversation**:
   - Click any session to load its full conversation
   - The conversation stream shows all events for that project
   - Scroll down to load more events (infinite scroll)
   - Session headers mark boundaries between different sessions

## Message Color Coding

- **Blue** (User messages): Light blue background with blue border
- **Purple** (Assistant messages): Light purple background with purple border
- **Orange** (System messages): Light orange background with orange border, italicized
- **Green** (Tool uses): Light green background with green border, monospace font

## Technology Stack

- **Frontend**: Next.js 16 with React 19
- **Styling**: Tailwind CSS 4 (dark theme)
- **Database**: PostgreSQL via `pg` client
- **Virtual Scrolling**: `react-window` for projects/sessions
- **Infinite Scroll**: `react-infinite-scroll-component` for conversations
- **Language**: TypeScript

## Project Structure

```
claude-history-viewer/
├── app/
│   ├── api/              # API routes for database queries
│   │   ├── projects/
│   │   ├── sessions/
│   │   └── conversation/
│   ├── globals.css       # Global styles with dark theme
│   ├── layout.tsx        # Root layout
│   └── page.tsx          # Main page with state management
├── components/           # React components
│   ├── ProjectFilter.tsx
│   ├── SessionList.tsx
│   ├── ConversationStream.tsx
│   ├── Message.tsx
│   └── SessionHeader.tsx
├── lib/
│   ├── db.ts            # PostgreSQL connection pool
│   └── types.ts         # TypeScript interfaces
└── package.json
```

## API Endpoints

- `GET /api/projects` - Get all projects with stats
  - Query params: `limit`, `offset`, `search`

- `GET /api/sessions` - Get sessions for selected projects
  - Query params: `projects[]`, `limit`, `offset`

- `GET /api/conversation` - Get conversation events
  - Query params: `projects[]`, `limit`, `offset`

- `GET /api/conversation/count` - Get total event count
  - Query params: `projects[]`

## Database Schema

The application expects the following PostgreSQL schema:

**sessions table**:
- `session_id` (text)
- `project_path` (text)
- `is_agent` (boolean)
- `created_at` (timestamp)
- `last_active` (timestamp)
- `event_count` (integer)
- `model` (text)

**events table**:
- `id` (serial)
- `session_id` (text)
- `uuid` (text)
- `type` (text)
- `timestamp` (timestamp)
- `message` (jsonb)
- `cwd` (text)
- `git_branch` (text)

## Performance

- Projects and sessions use virtual scrolling for efficient rendering
- Conversation uses infinite scroll, loading 200 events at a time
- Database queries use indexed columns for fast lookups
- Pagination prevents loading all data at once

## Troubleshooting

### Port already in use
The application automatically finds a free port. Check the console output for the actual URL.

### Database connection errors
Ensure PostgreSQL is running on localhost:5433 with the correct credentials in `lib/db.ts`.

### No data showing
Verify that your database has data in the `sessions` and `events` tables.

## License

MIT
