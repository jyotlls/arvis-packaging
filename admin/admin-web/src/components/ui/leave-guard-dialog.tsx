import type { Blocker } from "react-router";
import { Button } from "./button";
import { Modal } from "./modal";

/** Confirmation shown when the user tries to leave a form with unsaved changes (pair with useUnsavedGuard). */
export function LeaveGuardDialog({ blocker }: { blocker: Blocker }) {
  const blocked = blocker.state === "blocked";
  return (
    <Modal
      open={blocked}
      onClose={() => blocker.state === "blocked" && blocker.reset()}
      title="Leave without saving?"
    >
      <p className="text-sm text-slate-600">
        You have unsaved changes on this page. If you leave now, they will be
        lost.
      </p>
      <div className="mt-6 flex justify-end gap-3">
        <Button
          variant="secondary"
          onClick={() => blocker.state === "blocked" && blocker.reset()}
        >
          Keep editing
        </Button>
        <Button
          variant="danger"
          onClick={() => blocker.state === "blocked" && blocker.proceed()}
        >
          Leave without saving
        </Button>
      </div>
    </Modal>
  );
}
