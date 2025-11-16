'use client';

import { useState, useEffect } from 'react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  currentIndex: number;
  totalResults: number;
  onNext: () => void;
  onPrevious: () => void;
}

export default function SearchBar({
  onSearch,
  currentIndex,
  totalResults,
  onNext,
  onPrevious,
}: SearchBarProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, onSearch]);

  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-gray-800 border-b border-gray-700">
      <input
        type="text"
        placeholder="Search in conversation..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="flex-1 px-3 py-2 bg-gray-900 border border-gray-700 rounded text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      {totalResults > 0 && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-400">
            {currentIndex + 1} / {totalResults}
          </span>
          <button
            onClick={onPrevious}
            disabled={totalResults === 0}
            className="px-2 py-1 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-600 text-gray-200 rounded text-xs"
          >
            ▲
          </button>
          <button
            onClick={onNext}
            disabled={totalResults === 0}
            className="px-2 py-1 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-600 text-gray-200 rounded text-xs"
          >
            ▼
          </button>
        </div>
      )}
    </div>
  );
}
