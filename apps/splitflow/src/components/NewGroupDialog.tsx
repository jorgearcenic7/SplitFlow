"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { DEMO_MEMBERS } from "@/lib/groups";
import { useStore } from "@/lib/store";
import { Avatar } from "./Avatar";
import { field, iconButton, primaryButton } from "./styles";

/** Creates a group with some of the demo's people and opens it. The visitor's persona is always in it. */
export function NewGroupDialog({ onClose }: { onClose: () => void }) {
  const { persona, createGroup } = useStore();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const others = form.getAll("member").map(String);
    if (!name) return setError("Add a name");
    if (others.length === 0) return setError("Choose at least one more person");
    setSaving(true);
    setError(null);
    try {
      router.push(`/groups/${await createGroup(name, [persona, ...others])}`);
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="new-group-title"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-canvas p-5 text-ink backdrop:bg-ink/50 sm:p-6"
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 id="new-group-title" className="text-lg font-semibold">
            New group
          </h2>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className={iconButton}>
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        <label className="flex flex-col gap-1.5 text-[13px] text-muted">
          Name
          <input name="name" maxLength={60} autoComplete="off" placeholder="Ski weekend" className={`${field} text-ink`} />
        </label>
        <fieldset>
          <legend className="mb-1.5 text-[13px] text-muted">Who is in it, from the demo&apos;s people</legend>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface px-4">
            {DEMO_MEMBERS.map((m) => (
              <li key={m.id}>
                <label className="flex min-h-15 cursor-pointer items-center gap-3 font-medium">
                  <Avatar member={m} />
                  <span className="grow">
                    {m.name}
                    {m.id === persona && " (you)"}
                  </span>
                  <input type="checkbox" name="member" value={m.id} defaultChecked disabled={m.id === persona} className="size-5 accent-brand" />
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        {error && (
          <p role="alert" className="text-sm text-owe">
            {error}
          </p>
        )}
        <button type="submit" disabled={saving} className={`${primaryButton} min-h-14`}>
          {saving ? "Creating…" : "Create group"}
        </button>
      </form>
    </dialog>
  );
}
