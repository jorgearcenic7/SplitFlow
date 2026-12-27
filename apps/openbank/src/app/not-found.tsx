import Link from "next/link";
import { Notice, primaryButton } from "@/components/Notice";

export default function NotFoundPage() {
  return (
    <Notice title="Page not found" text="Tessel Bank has no page at this address.">
      <Link href="/" className={primaryButton}>
        See your accounts
      </Link>
    </Notice>
  );
}
