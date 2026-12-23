import { useMatch } from "react-router"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AssistantChat } from "@/features/assistant/AssistantChat"
import type { AssistantChatState } from "@/features/assistant/useAssistantChat"
import { useList } from "@/features/lists/queries"
import { ComingSoon } from "@/features/panel/ComingSoon"
import { PANEL_TABS, type PanelTab } from "@/features/panel/panel-tabs"
import { PeoplePanel } from "@/features/share/PeoplePanel"

type RightPanelProps = { tab: PanelTab; onTabChange: (tab: PanelTab) => void; chat: AssistantChatState }

// Next to an open list. Assistant and People work; Activity waits on the backend (BACKLOG.md B14), so it only
// says what it will do.
export function RightPanel({ tab, onTabChange, chat }: RightPanelProps) {
  const listId = useMatch("/lists/:listId")?.params.listId
  return (
    <Tabs value={tab} onValueChange={(value) => onTabChange(value as PanelTab)} className="h-full gap-0">
      <TabsList
        variant="line"
        className="w-full justify-start gap-4 border-b px-5.5 pt-5 pb-0 group-data-horizontal/tabs:h-auto"
      >
        {PANEL_TABS.map(({ value, label }) => (
          <TabsTrigger
            key={value}
            value={value}
            className="h-auto flex-none cursor-pointer rounded-md px-1 pt-2.5 pb-3 font-bold text-foreground/70 after:bg-primary group-data-horizontal/tabs:after:-bottom-px group-data-horizontal/tabs:after:h-[3px]"
          >
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {PANEL_TABS.map(({ value, label, text }) => (
        <TabsContent
          key={value}
          value={value}
          className={`flex flex-col items-start gap-3 px-5.5 pt-5 pb-6 ${value === "assistant" ? "min-h-100 xl:min-h-0" : ""}`}
        >
          {value === "assistant" ? (
            listId ? <ListAssistant listId={listId} chat={chat} /> : <AssistantChat chat={chat} />
          ) : value === "people" && listId ? (
            <PeoplePanel listId={listId} />
          ) : (
            <>
              <h2 className="text-xl font-extrabold">{label}</h2>
              <ComingSoon text={text} />
            </>
          )}
        </TabsContent>
      ))}
    </Tabs>
  )
}

// On an empty list the chat starts with "Need a hand filling it?".
function ListAssistant({ listId, chat }: { listId: string; chat: AssistantChatState }) {
  const { data: list } = useList(listId) // already in the cache: the list page loaded it
  return <AssistantChat chat={chat} emptyListTitle={list?.items.length === 0 ? list.title : undefined} />
}
