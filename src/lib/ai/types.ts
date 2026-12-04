import type { InferUITools, UIDataTypes, UIMessage } from "ai";
import type { TripPlannerTools } from "@/lib/ai/tools";

export type TripPlannerUITools = InferUITools<TripPlannerTools>;

export type TripPlannerUIMessage = UIMessage<
  never,
  UIDataTypes,
  TripPlannerUITools
>;
