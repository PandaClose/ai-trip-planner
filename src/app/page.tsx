import { Header } from "@/components/layout/header";
import { TripPlannerWorkspace } from "@/components/workspace/trip-planner-workspace";

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col bg-background lg:h-dvh lg:overflow-hidden">
      <Header />
      <TripPlannerWorkspace />
    </div>
  );
}
