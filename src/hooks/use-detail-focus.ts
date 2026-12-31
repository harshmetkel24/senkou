import { useRef } from "react";

// These dialogs have many openers, so Radix has no single Dialog.Trigger to restore.
export function useDetailFocus(onCloseAutoFocus?: (event: Event) => void) {
  const opener = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus() {
      const element = document.activeElement;
      opener.current = element instanceof HTMLElement ? element : null;
    },
    onCloseAutoFocus(event: Event) {
      onCloseAutoFocus?.(event);
      if (event.defaultPrevented || !opener.current?.isConnected) return;
      event.preventDefault();
      opener.current.focus({ preventScroll: true });
    },
  };
}
