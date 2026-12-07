import { Header } from "@/components/layout/header";
import { TripPlannerWorkspace } from "@/components/workspace/trip-planner-workspace";

export default function Home() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <Header />
      <TripPlannerWorkspace />
    </div>
  );
}
