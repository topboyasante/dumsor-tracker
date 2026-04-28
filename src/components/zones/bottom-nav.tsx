import { Link, useLocation } from "react-router-dom"
import { CalendarDays, Info, Map as MapIcon, Rss } from "lucide-react"

import { cn } from "@/lib/utils"

const ITEMS = [
  { to: "/", label: "Feed", icon: Rss },
  { to: "/schedules", label: "Schedules", icon: CalendarDays },
  { to: "/map", label: "Maps", icon: MapIcon },
  { to: "/about", label: "About", icon: Info },
]

export function BottomNav() {
  const location = useLocation()

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-1/2 z-30 flex w-full max-w-md -translate-x-1/2 items-center justify-around border-t border-border bg-background/95 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] backdrop-blur"
    >
      {ITEMS.map((item) => {
        const active =
          item.to === "/"
            ? location.pathname === "/"
            : location.pathname === item.to ||
              location.pathname.startsWith(`${item.to}/`)
        const Icon = item.icon
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex flex-col items-center justify-center gap-1.5 transition-opacity hover:opacity-100",
              active ? "opacity-100" : "opacity-30"
            )}
          >
            <Icon className="size-5" aria-hidden />
            <span className="text-sm font-bold">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
