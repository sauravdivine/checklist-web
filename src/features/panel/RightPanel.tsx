import { useMatch } from "react-router"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ComingSoon } from "@/features/panel/ComingSoon"
import { PANEL_TABS, type PanelTab } from "@/features/panel/panel-tabs"
import { PeoplePanel } from "@/features/share/PeoplePanel"

// Next to an open list. People works; Assistant and Activity wait on the backend (BACKLOG.md B14, B15), so they only say what they will do.
export function RightPanel({ tab, onTabChange }: { tab: PanelTab; onTabChange: (tab: PanelTab) => void }) {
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
        <TabsContent key={value} value={value} className="flex flex-col items-start gap-3 px-5.5 pt-5 pb-6">
          {value === "people" && listId ? (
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
