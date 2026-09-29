import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { primaryKey, withShortcut } from "../../../lib/shortcuts";
import { Keycap } from "../../../components/keycap";

interface SearchBarProps {
  isOpen: boolean;
  searchTerm: string;
  onSearchSubmit: (value: string) => void;
  onClose: () => void;
  currentMatch: number;
  totalMatches: number;
  onNext: () => void;
  onPrevious: () => void;
  focusTrigger?: number;
  initialValue?: string;
}

export function SearchBar({
  isOpen,
  searchTerm,
  onSearchSubmit,
  onClose,
  currentMatch,
  totalMatches,
  onNext,
  onPrevious,
  focusTrigger = 0,
  initialValue = "",
}: SearchBarProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  // Manage input value internally to prevent parent re-renders
  const [localInputValue, setLocalInputValue] = useState(isOpen ? initialValue : "");

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isOpen, focusTrigger]);

  // Reset local input when search bar is closed. Adjusted during render
  // from the previous value of isOpen, not in an effect
  // (react.dev/learn/you-might-not-need-an-effect).
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (!isOpen) setLocalInputValue("");
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
    } else if (e.key === "Enter") {
      e.preventDefault();
      // The term in force was trimmed on its way in, so the box is compared
      // trimmed as well: " foo " otherwise read as a new term at every
      // Enter, searching again from the first match instead of walking on.
      if (!searchTerm || searchTerm !== localInputValue.trim()) {
        onSearchSubmit(localInputValue);
      } else if (e.shiftKey) {
        // Navigate to previous match
        onPrevious();
      } else {
        // Navigate to next match
        onNext();
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      onPrevious();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      onNext();
    }
    // ⌘G / ⇧⌘G are the viewer's (see data-viewer.tsx): they work wherever
    // the focus is while the search is open.
  };

  const handleClear = () => {
    setLocalInputValue("");
    onSearchSubmit(""); // Clear search results
  };

  if (!isOpen) return null;

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center flex-1 relative">
        <svg
          className="absolute left-3 w-4 h-4 text-slate-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <input
          ref={inputRef}
          type="text"
          value={localInputValue}
          onChange={(e) => setLocalInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('viewer.searchPlaceholder')}
          className="pl-10 pr-3 py-1.5 w-56 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white border-secondary text-slate-800 dark:bg-gray-800 dark:text-gray-100"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        {localInputValue && (
          <button
            onClick={handleClear}
            className="absolute right-2 p-1 hover:bg-slate-100 dark:hover:bg-gray-700 rounded"
            title={t('viewer.clearSearch')}
          >
            <svg
              className="w-4 h-4 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Each button carries its key: the search outlives the box's focus —
          a click on a cell leaves the bar up with the count, and ⌘G / ⇧⌘G
          walk on from the grid — but nothing on screen said so before, and a
          tooltip only answers a hover. The key is drawn where the user is
          looking for the next step, and only once there is one to take. */}
      {searchTerm && totalMatches > 0 && (
        <div className="flex items-center space-x-2 text-sm text-slate-600 dark:text-gray-300">
          <span className="whitespace-nowrap">
            {currentMatch} / {totalMatches}
          </span>
          <div className="flex items-center space-x-1">
            <button
              onClick={onPrevious}
              disabled={totalMatches === 0}
              className="flex items-center gap-1 p-1 hover:bg-slate-100 dark:hover:bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed"
              title={withShortcut(t('viewer.previousMatch'), 'find-previous')}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              <Keycap keys={primaryKey('find-previous')} />
            </button>
            <button
              onClick={onNext}
              disabled={totalMatches === 0}
              className="flex items-center gap-1 p-1 hover:bg-slate-100 dark:hover:bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed"
              title={withShortcut(t('viewer.nextMatch'), 'find-next')}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
              <Keycap keys={primaryKey('find-next')} />
            </button>
          </div>
        </div>
      )}

      {searchTerm && totalMatches === 0 && (
        <span className="text-sm text-slate-500 dark:text-gray-400">{t('viewer.noMatches')}</span>
      )}

      <button
        onClick={onClose}
        className="p-1.5 hover:bg-slate-100 dark:hover:bg-gray-700 rounded-md"
        title={t('viewer.closeTooltip')}
      >
        <svg
          className="w-4 h-4 text-slate-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>
  );
}