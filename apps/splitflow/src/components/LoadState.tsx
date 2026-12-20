/** Shown while the groups load, or when they could not be loaded. */
export function LoadState({ error }: { error: string | null }) {
  return error ? (
    <p role="alert" className="text-rose-700">
      Could not load your groups: {error}
    </p>
  ) : (
    <p className="text-slate-500">Loading your groups…</p>
  );
}
