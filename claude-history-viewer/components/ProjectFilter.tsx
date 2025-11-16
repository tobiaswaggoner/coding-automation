'use client';

import { useState } from 'react';
import { Project } from '@/lib/types';
import { List } from 'react-window';

interface ProjectFilterProps {
  projects: Project[];
  selectedProjects: string[];
  onToggle: (projectPath: string) => void;
  searchTerm: string;
  onSearchChange: (value: string) => void;
}

interface RowComponentProps {
  index: number;
  style: React.CSSProperties;
  filteredProjects: Project[];
  selectedProjects: string[];
  onToggle: (projectPath: string) => void;
}

function RowComponent({ index, style, filteredProjects, selectedProjects, onToggle }: RowComponentProps) {
  const project = filteredProjects[index];
  const isSelected = selectedProjects.includes(project.project_path);

  return (
    <div style={style} className="px-2 py-1">
      <label className="flex items-center cursor-pointer hover:bg-gray-800 p-2 rounded">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onToggle(project.project_path)}
          className="mr-3 w-4 h-4 cursor-pointer"
        />
        <div className="flex-1 min-w-0">
          <span className="text-sm text-gray-200 truncate block">
            {project.project_path}
          </span>
          <span className="text-xs text-gray-500">
            {project.session_count} sessions
          </span>
        </div>
      </label>
    </div>
  );
}

export default function ProjectFilter({
  projects,
  selectedProjects,
  onToggle,
  searchTerm,
  onSearchChange,
}: ProjectFilterProps) {
  const [isCollapsed, setIsCollapsed] = useState(true);

  const filteredProjects = projects.filter((p) =>
    p.project_path.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="relative">
      {/* Header - always visible */}
      <div
        className="p-4 cursor-pointer hover:bg-gray-800 flex items-center justify-between bg-gray-900 border-b border-gray-700"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <h3 className="text-lg font-semibold text-gray-100">
          Projects {selectedProjects.length > 0 && `(${selectedProjects.length} selected)`}
        </h3>
        <span className="text-gray-400">
          {isCollapsed ? '▼' : '▲'}
        </span>
      </div>

      {/* Overlay panel when expanded */}
      {!isCollapsed && (
        <div className="absolute top-full left-0 right-0 bg-gray-900 border-b border-gray-700 shadow-lg z-50">
          <div className="px-4 py-3 border-b border-gray-700">
            <input
              type="text"
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="overflow-hidden" style={{ height: '400px' }}>
            {filteredProjects.length > 0 ? (
              <List
                rowCount={filteredProjects.length}
                rowHeight={60}
                rowComponent={(props) => (
                  <RowComponent
                    {...props}
                    filteredProjects={filteredProjects}
                    selectedProjects={selectedProjects}
                    onToggle={onToggle}
                  />
                )}
                rowProps={{
                  filteredProjects,
                  selectedProjects,
                  onToggle,
                }}
                style={{ height: '400px', width: '100%' }}
              />
            ) : (
              <div className="p-4 text-sm text-gray-500">No projects found</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
