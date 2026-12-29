import { useEffect, useRef } from "react";
import { useBlocker } from "react-router";

/**
 * Warns before unsaved edits are lost: `blocker` covers in-app navigation (render <LeaveGuardDialog>),
 * a beforeunload prompt covers closing/reloading the tab.
 * Call `allowNext()` right before navigating away after a successful save, so that navigation is not blocked.
 */
export function useUnsavedGuard(dirty: boolean) {
  const allowed = useRef(false);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      !allowed.current &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search),
  );

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (allowed.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const allowNext = () => {
    allowed.current = true;
  };

  return { blocker, allowNext };
}
