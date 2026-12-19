import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PANEL_TABS, type PanelTab } from "@/features/panel/panel-tabs"

// The three tabs wait on the backend (BACKLOG.md B5, B14, B15), so each one only says what it will do.
export function RightPanel({ tab, onTabChange }: { tab: PanelTab; onTabChange: (tab: PanelTab) => void }) {
  return (
    <Tabs value={tab} onValueChange={(value) => onTabChange(value as PanelTab)} className="h-full gap-0">
      <TabsList
        variant="line"
        className="w-full justify-start gap-4.5 border-b px-6 pt-5 pb-0 group-data-horizontal/tabs:h-auto"
      >
        {PANEL_TABS.map(({ value, label }) => (
          <TabsTrigger
            key={value}
            value={value}
            className="h-auto flex-none cursor-pointer rounded-md px-1.5 pt-2.5 pb-3 font-bold text-foreground/70 after:bg-primary group-data-horizontal/tabs:after:-bottom-px group-data-horizontal/tabs:after:h-[3px]"
          >
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {PANEL_TABS.map(({ value, label, text }) => (
        <TabsContent key={value} value={value} className="flex flex-col items-start gap-3 px-6 pt-5 pb-6">
          <h2 className="text-xl font-extrabold">{label}</h2>
          <span className="rounded-full bg-tile-lavender px-2.5 py-0.5 text-xs font-bold">Coming soon</span>
          <p className="text-muted-foreground">{text}</p>
        </TabsContent>
      ))}
    </Tabs>
  )
}
