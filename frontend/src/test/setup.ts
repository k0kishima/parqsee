import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// jsdom has no AnimationEvent, and React decides at load time from its
// absence to listen for the vendor-prefixed `webkitAnimationEnd` instead of
// `animationend` — which `fireEvent.animationEnd` dispatches, so an
// `onAnimationEnd` handler would never run in a test. Declaring the class
// before react-dom loads makes React listen for the standard name.
if (!('AnimationEvent' in window)) {
  Object.defineProperty(window, 'AnimationEvent', { value: class AnimationEvent extends Event {}, configurable: true, writable: true });
}

// jsdom lays nothing out and has no scrollIntoView; a test that expects a
// scroll asserts on the spy.
Element.prototype.scrollIntoView = vi.fn();

// Mock react-i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      const translations: Record<string, string> = {
        'common.fileExplorer': 'File Explorer',
        'common.closeTab': 'Close tab',
        'common.openFolder': 'Open Folder',
        'fileExplorer.searchPlaceholder': 'Filter files...',
        'fileExplorer.clearSearch': 'Clear search',
        'fileExplorer.contextMenu.copyPath': 'Copy Path',
        'fileExplorer.contextMenu.revealInFinder': 'Reveal in Finder',
        'fileExplorer.contextMenu.openInNewTab': 'Open',
        'fileExplorer.empty': 'Open a folder to browse Parquet files',
        'fileExplorer.removeFolder': 'Remove folder from workspace',
        'fileExplorer.loadError': 'Cannot read this folder: {{reason}}',
        'tabs.contextMenu.copyPath': 'Copy Path',
        'tabs.contextMenu.revealInFinder': 'Reveal in Finder',
        'tabs.contextMenu.close': 'Close Tab',
        'tabs.contextMenu.closeOthers': 'Close Other Tabs',
        'tabs.contextMenu.closeToRight': 'Close Tabs to the Right',
        'tabs.contextMenu.reopenClosed': 'Reopen Closed Tab',
        // Interpolated, so a test can tell an estimate from a count.
        'viewer.profile.distinctApproximate': '≈ {{value}}',
        // Interpolated, so a test can read which rows the footer claims are
        // on screen — the bounds are the point of it.
        'viewer.pagination.showing': 'Showing {{start}} to {{end}} of {{total}} entries',
      };
      const text = translations[key] ?? key;
      return text.replace(/\{\{(\w+)\}\}/g, (_, name) => String(options?.[name] ?? ''));
    },
    i18n: { language: 'en' },
  }),
}));

// Mock @tauri-apps/api/core
vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
  // The default is what a plain browser answers; tests that need the Tauri
  // path mock `lib/tauri` themselves.
  isTauri: () => false,
}));

// Mock @tauri-apps/api/event: a listener that never fires and unsubscribes
// cleanly. Tests that expect an event drive the handler through
// `vi.mocked(listen)`.
vi.mock('@tauri-apps/api/event', () => ({
  listen: vi.fn(() => Promise.resolve(() => {})),
}));

// Mock @tauri-apps/api/app. Tests that need the failure path reject it
// themselves; the value is what a build of this repository reports.
vi.mock('@tauri-apps/api/app', () => ({
  getVersion: vi.fn().mockResolvedValue('1.0.0'),
}));

// Mock @tauri-apps/plugin-opener
vi.mock('@tauri-apps/plugin-opener', () => ({
  revealItemInDir: vi.fn(),
  openUrl: vi.fn(),
}));
