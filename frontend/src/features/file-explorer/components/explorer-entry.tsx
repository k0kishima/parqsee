import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight, ChevronDown, Folder, FileText, File, X } from 'lucide-react';
import { FileEntry } from '../api';
import { formatFileSize } from '../../../lib/format';
import { isWithin } from '../../../lib/path';

interface ExplorerEntryProps {
  entry: FileEntry;
  level: number;
  selectedFile: string | null;
  /** Set of expanded directory paths. Stable across selection changes. */
  expandedDirs: Set<string>;
  onEntryClick: (entry: FileEntry) => void;
  onEntryContextMenu: (e: React.MouseEvent, entry: FileEntry) => void;
  /** Top-level rows are workspace roots; this closes one. */
  onRemoveRoot?: (path: string) => void;
  /**
   * Set on the root the user just picked in the folder dialog, a new
   * number per pick: the row is scrolled to the top of the explorer and
   * lit once (`.arrived`), because a pick adds it to the end of a tree
   * that may already fill the sidebar, where nothing says it took. Both
   * wait for the folder's listing, so that what fills the view under the
   * row is the folder's contents and not a row at the bottom edge with
   * them still to come.
   */
  arrivalSeq?: number;
  /** The light has faded; the explorer drops `arrivalSeq`. */
  onArrivalEnd?: () => void;
}

/**
 * One row of the explorer tree (and, when expanded, its children).
 *
 * Memoized so that a tab switch — which only moves the selection highlight —
 * re-renders the two affected rows instead of the whole listing; with large
 * directories the full re-render was a visible part of the switch.
 */
export const ExplorerEntry: React.FC<ExplorerEntryProps> = React.memo(function ExplorerEntry({
  entry,
  level,
  selectedFile,
  expandedDirs,
  onEntryClick,
  onEntryContextMenu,
  onRemoveRoot,
  arrivalSeq,
  onArrivalEnd,
}) {
  const { t } = useTranslation();
  const isExpanded = expandedDirs.has(entry.path);
  const isSelected = selectedFile === entry.path;
  const isDisabled = !entry.is_directory && !entry.is_parquet;
  const isRoot = level === 0 && onRemoveRoot !== undefined;
  const rowRef = useRef<HTMLDivElement>(null);
  // A listing that failed counts as in: the reason is drawn where the
  // children would be, and that is what the user should be looking at.
  const arrived = arrivalSeq !== undefined && entry.children !== undefined;
  useEffect(() => {
    if (arrived) rowRef.current?.scrollIntoView({ block: 'start' });
  }, [arrived, arrivalSeq]);

  return (
    <div>
      <div
        ref={rowRef}
        onAnimationEnd={arrived ? onArrivalEnd : undefined}
        className={`
          group flex items-center px-2 py-1
          ${arrived ? 'arrived' : ''}
          ${isDisabled
            ? 'cursor-not-allowed opacity-50'
            : 'cursor-pointer'
          }
          ${isSelected
            ? 'bg-selected'
            : isDisabled
              ? ''
              : 'hover:bg-tertiary'
          }
        `}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        title={isRoot ? entry.path : undefined}
        onClick={() => onEntryClick(entry)}
        onContextMenu={(e) => onEntryContextMenu(e, entry)}
      >
        {entry.is_directory ? (
          <>
            {isExpanded ? (
              <ChevronDown className="w-4 h-4 mr-1 text-tertiary" />
            ) : (
              <ChevronRight className="w-4 h-4 mr-1 text-tertiary" />
            )}
            <Folder className="w-4 h-4 mr-2 text-blue-500" />
          </>
        ) : (
          <>
            <div className="w-4 h-4 mr-1" />
            {entry.is_parquet ? (
              <FileText className="w-4 h-4 mr-2 text-green-500" />
            ) : (
              <File className="w-4 h-4 mr-2 text-tertiary" />
            )}
          </>
        )}
        <span className={`flex-1 text-sm truncate ${isDisabled ? 'text-tertiary' : 'text-primary'}`}>
          {entry.name}
        </span>
        {!entry.is_directory && (
          <span className="text-xs ml-2 text-tertiary">
            {formatFileSize(entry.size)}
          </span>
        )}
        {isRoot && (
          <button
            onClick={(e) => { e.stopPropagation(); onRemoveRoot(entry.path); }}
            className="ml-2 p-0.5 rounded opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-tertiary text-tertiary hover:text-primary"
            title={t('fileExplorer.removeFolder')}
            aria-label={t('fileExplorer.removeFolder')}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {entry.is_directory && isExpanded && entry.loadError && (
        <p
          className="py-1 text-xs text-red-600 dark:text-red-400"
          style={{ paddingLeft: `${(level + 1) * 16 + 8}px` }}
          role="alert"
        >
          {t('fileExplorer.loadError', { reason: entry.loadError })}
        </p>
      )}
      {entry.is_directory && isExpanded && entry.children && (
        <div>
          {entry.children.map(child => (
            <ExplorerEntry
              key={child.path}
              entry={child}
              level={level + 1}
              selectedFile={selectedFile}
              expandedDirs={expandedDirs}
              onEntryClick={onEntryClick}
              onEntryContextMenu={onEntryContextMenu}
            />
          ))}
        </div>
      )}
    </div>
  );
}, (prev, next) => {
  if (prev.entry !== next.entry || prev.level !== next.level) return false;
  if (prev.expandedDirs !== next.expandedDirs) return false;
  if (prev.onEntryClick !== next.onEntryClick || prev.onEntryContextMenu !== next.onEntryContextMenu) return false;
  if (prev.onRemoveRoot !== next.onRemoveRoot) return false;
  if (prev.arrivalSeq !== next.arrivalSeq || prev.onArrivalEnd !== next.onArrivalEnd) return false;
  // Selection only matters to this row (and its subtree, when it has one).
  const selectionTouchesRow = (file: string | null) =>
    file !== null && (file === prev.entry.path || (prev.entry.is_directory && isWithin(prev.entry.path, file)));
  if (prev.selectedFile !== next.selectedFile) {
    return !selectionTouchesRow(prev.selectedFile) && !selectionTouchesRow(next.selectedFile);
  }
  return true;
});
