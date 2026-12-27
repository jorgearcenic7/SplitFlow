import { Notice } from "./Notice";
import { Skeleton } from "./Skeleton";
import { primaryButton } from "./styles";

/** Shown while a page's data loads, or when it could not be loaded. */
export function LoadState({ what = "groups", error, onRetry }: { what?: string; error: string | null; onRetry: () => void }) {
  if (!error) return <Skeleton label={`Loading your ${what}…`} />;
  return (
    <div role="alert">
      <Notice title={`We could not load your ${what}`} text={error}>
        <button type="button" onClick={onRetry} className={primaryButton}>
          Try again
        </button>
      </Notice>
    </div>
  );
}
