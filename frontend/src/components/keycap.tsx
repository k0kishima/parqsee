/**
 * One key or key combination drawn as a keycap — the shortcut sheet's
 * rows, and the hint the search bar puts beside its ‹ › buttons.
 */
export function Keycap({ keys }: { keys: string }) {
  return (
    <kbd className="inline-block min-w-[1.75rem] px-1.5 py-0.5 rounded border border-primary bg-secondary text-center text-xs font-sans text-secondary">
      {keys}
    </kbd>
  );
}
