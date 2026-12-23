import { useEffect, useRef } from 'react';

/**
 * Call `onOutside` when the mouse goes down anywhere but inside the element
 * `inside` returns — how a context menu or a popover closes on a click
 * elsewhere. The companion of `useEscapeLayer`, which closes the same layer
 * from the keyboard.
 *
 * `inside` is asked at the time of the press, not captured: a popover counts
 * the button that opened it as inside (the button toggles it itself), and
 * that is the panel's parent rather than anything the panel has a ref to.
 * While it returns nothing — the layer is not in the document yet — a press
 * closes nothing.
 *
 * @param active for a layer whose component stays mounted while it is shut,
 * as in `useEscapeLayer`: nothing listens while there is nothing to close.
 */
export function useOutsideMouseDown(
  inside: () => Element | null | undefined,
  onOutside: () => void,
  active = true,
): void {
  // Read at the press, so a handler that changes on every render does not
  // take the listener off the document and put it back each time.
  const latest = useRef({ inside, onOutside });
  useEffect(() => {
    latest.current = { inside, onOutside };
  });

  useEffect(() => {
    if (!active) return;
    const onMouseDown = (event: MouseEvent) => {
      const element = latest.current.inside();
      if (element && !element.contains(event.target as Node)) latest.current.onOutside();
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [active]);
}
