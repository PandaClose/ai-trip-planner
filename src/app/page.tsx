import { ChatPanel } from "@/components/chat/chat-panel";
import { ItineraryPanel } from "@/components/itinerary/itinerary-panel";
import { Header } from "@/components/layout/header";

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col bg-background lg:h-dvh lg:overflow-hidden">
      <Header />

      <main className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        {/* 左侧：对话区 */}
        <section
          aria-label="对话区"
          className="flex min-h-[420px] flex-col border-b lg:min-h-0 lg:w-[420px] lg:shrink-0 lg:border-r lg:border-b-0 xl:w-[460px]"
        >
          <ChatPanel />
        </section>

        {/* 右侧：行程区（上地图 + 下卡片） */}
        <section
          aria-label="行程区"
          className="flex flex-1 flex-col lg:min-h-0 lg:min-w-0"
        >
          <ItineraryPanel />
        </section>
      </main>
    </div>
  );
}
