import Link from "next/link";
import { Notice } from "@/components/Notice";
import { primaryButton } from "@/components/styles";

export default function NotFoundPage() {
  return (
    <Notice title="Page not found" text="This page or group does not exist in your demo.">
      <Link href="/dashboard" className={primaryButton}>
        See your groups
      </Link>
    </Notice>
  );
}
