import { useRef, type MutableRefObject } from "react";

type Opener = MutableRefObject<Element | null>;

/**
 * Sans déclencheur déclaré (dialogue ouvert par un état), Radix ne sait pas où rendre le focus
 * à la fermeture : il retombe en haut de page. On retient donc l'élément actif à l'ouverture.
 */
export function useReturnFocus(onCloseAutoFocus?: (event: Event) => void) {
  const opener: Opener = useRef<Element | null>(null);
  const handleClose = (event: Event) => {
    onCloseAutoFocus?.(event);
    const element = opener.current;
    opener.current = null;
    if (event.defaultPrevented) return;
    if (element instanceof HTMLElement && element.isConnected && element !== document.body) {
      event.preventDefault();
      element.focus();
    }
  };
  return { opener, handleClose };
}

/** Monté seulement quand le dialogue est ouvert : lit l'élément actif avant que le focus n'y entre. */
export function OpenerCapture({ opener }: { opener: Opener }) {
  if (opener.current === null && typeof document !== "undefined") opener.current = document.activeElement;
  return null;
}
