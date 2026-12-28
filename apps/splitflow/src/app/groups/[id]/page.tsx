import { GroupView } from "@/components/GroupView";
import { DEMO_GROUPS } from "@/lib/groups";
import { OPENBANK_ORIGIN } from "@/lib/openbank-origin";

// Every visitor starts with the same groups, so their pages are built once. The ones a visitor creates render on demand.
export const generateStaticParams = () => DEMO_GROUPS.map(({ id }) => ({ id }));

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GroupView groupId={id} openbankOrigin={OPENBANK_ORIGIN} />;
}
