import type { Member } from "@/lib/groups";

const COLORS: Record<string, string> = { jorge: "bg-brand", gonzalo: "bg-owed", mario: "bg-[#8a5a00]" };

/** A member's initial. Decorative: the name is always written next to it or in the group. */
export function Avatar({ member, className = "size-9" }: { member: Member; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`${className} flex shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white ${COLORS[member.id] ?? "bg-muted"}`}
    >
      {member.name[0]}
    </span>
  );
}
