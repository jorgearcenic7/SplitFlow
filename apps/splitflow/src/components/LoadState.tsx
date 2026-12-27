import { Notice } from "./Notice";
import { Skeleton } from "./Skeleton";
import { primaryButton } from "./styles";

/** Shown while the groups load, or when they could not be loaded. */
export function LoadState({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  if (!error) return <Skeleton label="Loading your groups…" />;
  return (
    <div role="alert">
      <Notice title="We could not load your groups" text={error}>
        <button type="button" onClick={onRetry} className={primaryButton}>
          Try again
        </button>
      </Notice>
    </div>
  );
}
