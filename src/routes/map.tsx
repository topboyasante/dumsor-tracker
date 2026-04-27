import { BottomNav } from "@/components/zones/bottom-nav"
import { ZonesMap } from "@/components/zones/zones-map"

export function MapRoute() {
  return (
    <div className="fixed inset-y-0 left-1/2 w-full max-w-md -translate-x-1/2 overflow-hidden bg-background">
      <div className="absolute inset-0 isolate">
        <ZonesMap />
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-56"
        style={{
          background:
            "linear-gradient(180deg, var(--color-background) 41%, color-mix(in srgb, var(--color-background) 0%, transparent) 100%)",
        }}
      />

      <h1 className="absolute top-[max(env(safe-area-inset-top),3.25rem)] left-5 z-20 max-w-[calc(100%-2.5rem)] font-serif text-[34px] leading-10 tracking-tight text-foreground">
        See in real-time where dumsor is happening
      </h1>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+3.5rem)] z-10 h-40"
        style={{
          background:
            "linear-gradient(0deg, var(--color-background) 64%, color-mix(in srgb, var(--color-background) 0%, transparent) 100%)",
        }}
      />

      <Legend />

      <BottomNav />
    </div>
  )
}

function Legend() {
  return (
    <div className="absolute bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] left-5 z-20 flex flex-col gap-2">
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-full bg-[#F50000]" aria-hidden />
        <span className="text-base font-bold leading-6 text-foreground">Dum</span>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-full bg-[#F0F300]" aria-hidden />
        <span className="text-base font-bold leading-6 text-foreground">Sor</span>
      </span>
    </div>
  )
}

export default MapRoute
