"use client";

import { useEffect } from "react";
import { Notice } from "@/components/Notice";
import { primaryButton } from "@/components/styles";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);

  return (
    <div role="alert">
      <Notice title="Something went wrong" text="SplitFlow could not show this page. Try again in a moment.">
        <button type="button" onClick={retry} className={primaryButton}>
          Try again
        </button>
      </Notice>
    </div>
  );
}
