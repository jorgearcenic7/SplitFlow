import type { Member } from "@/lib/groups";

const COLORS: Record<string, string> = { jorge: "bg-[#3b5bdb]", gonzalo: "bg-[#8a6100]", mario: "bg-[#a62d73]" };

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

export function AvatarStack({ members }: { members: Member[] }) {
  return (
    <span className="flex -space-x-2" role="img" aria-label={members.map((m) => m.name).join(", ")}>
      {members.map((m) => (
        <Avatar key={m.id} member={m} className="size-8 border-2 border-surface" />
      ))}
    </span>
  );
}
