"use client";

import { useEffect } from "react";
import { Notice, primaryButton } from "@/components/Notice";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);

  return (
    <div role="alert">
      <Notice title="We could not load your accounts" text="Tessel Bank is not answering right now. Try again in a moment.">
        <button type="button" onClick={retry} className={primaryButton}>
          Try again
        </button>
      </Notice>
    </div>
  );
}
