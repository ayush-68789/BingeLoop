import { useEffect, useRef } from "react";

export default function DeleteUserDialog({ user, busy, error, onCancel, onConfirm }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (user && !dialog.current.open) dialog.current.showModal();
    if (!user && dialog.current.open) dialog.current.close();
  }, [user]);

  return (
    <dialog
      ref={dialog}
      className="ui-surface ui-ink border border-[var(--hairline)] rounded-2xl p-6 max-w-md w-[90%] m-auto backdrop:bg-black/60"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      aria-labelledby="delete-user-heading"
      aria-describedby="delete-user-description"
    >
      <h2 id="delete-user-heading" className="display-font text-2xl">
        {user?.permanent ? "Permanently delete account?" : "Delete account?"}
      </h2>
      <p id="delete-user-description" className="text-sm ui-muted mt-3">
        {user?.permanent
          ? `The account and activity for ${user.name} will be permanently deleted now. This cannot be undone.`
          : `${user?.name} will lose access immediately. Their account and activity will be permanently deleted after 7 days.`}
      </p>
      {error && <p role="alert" className="text-sm text-[#FF6B76] mt-3">{error}</p>}
      <div className="flex justify-end gap-3 mt-6">
        <button type="button" autoFocus disabled={busy} onClick={onCancel}
          className="rounded-full border px-4 py-2 text-sm">Cancel</button>
        <button type="button" disabled={busy} onClick={onConfirm}
          className="rounded-full bg-[#E11D2E] text-white px-4 py-2 text-sm disabled:opacity-60">
          {busy ? "Deleting..." : user?.permanent ? "Delete permanently" : "Confirm deletion"}
        </button>
      </div>
    </dialog>
  );
}
