import { createItineraryTool } from "@/lib/ai/tools/itinerary";
import { searchPoiTool } from "@/lib/ai/tools/poi";
import { getWeatherTool } from "@/lib/ai/tools/weather";

export const tripPlannerTools = {
  getWeather: getWeatherTool,
  searchPOI: searchPoiTool,
  createItinerary: createItineraryTool,
};

export type TripPlannerTools = typeof tripPlannerTools;
