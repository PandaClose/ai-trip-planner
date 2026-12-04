import {
  BedDouble,
  Landmark,
  ShoppingBag,
  Sparkles,
  TrainFront,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import type { ItineraryItemType } from "@/lib/schemas/itinerary";

export interface ItineraryItemMeta {
  label: string;
  icon: LucideIcon;
  /** 时间轴圆点背景与图标色 */
  dotClassName: string;
  /** 卡片内类型徽章样式 */
  badgeClassName: string;
}

/**
 * 行程项类型与视觉元信息映射（时间轴与后续高德地图打点可共用）
 */
export const ITINERARY_ITEM_META: Record<ItineraryItemType, ItineraryItemMeta> =
  {
    attraction: {
      label: "景点",
      icon: Landmark,
      dotClassName: "bg-blue-50 text-blue-600 ring-blue-200/80",
      badgeClassName: "bg-blue-50 text-blue-700 border-blue-200/70",
    },
    food: {
      label: "餐饮",
      icon: Utensils,
      dotClassName: "bg-amber-50 text-amber-600 ring-amber-200/80",
      badgeClassName: "bg-amber-50 text-amber-700 border-amber-200/70",
    },
    transport: {
      label: "交通",
      icon: TrainFront,
      dotClassName: "bg-cyan-50 text-cyan-600 ring-cyan-200/80",
      badgeClassName: "bg-cyan-50 text-cyan-700 border-cyan-200/70",
    },
    hotel: {
      label: "住宿",
      icon: BedDouble,
      dotClassName: "bg-violet-50 text-violet-600 ring-violet-200/80",
      badgeClassName: "bg-violet-50 text-violet-700 border-violet-200/70",
    },
    shopping: {
      label: "购物",
      icon: ShoppingBag,
      dotClassName: "bg-rose-50 text-rose-600 ring-rose-200/80",
      badgeClassName: "bg-rose-50 text-rose-700 border-rose-200/70",
    },
    other: {
      label: "其他",
      icon: Sparkles,
      dotClassName: "bg-slate-100 text-slate-600 ring-slate-200/80",
      badgeClassName: "bg-slate-100 text-slate-700 border-slate-200/70",
    },
  };
