import DecisionHistory from "@/components/decision-history";
import ModerationQueue from "./moderation-queue";

export default function ModerationPage() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-semibold tracking-tight">Moderation</h1>
      <ModerationQueue />
      <DecisionHistory />
    </div>
  );
}
