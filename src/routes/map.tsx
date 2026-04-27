import { BottomNav } from "@/components/zones/bottom-nav"
import { ZonesMap } from "@/components/zones/zones-map"

export function MapRoute() {
  return (
    <div className="relative min-h-svh bg-background pb-24">
      <div className="mx-auto flex h-svh w-full max-w-md flex-col gap-4 px-5 pt-12 pb-28">
        <h1 className="font-serif text-2xl leading-tight tracking-tight text-foreground">
          See in real-time where dumsor is happening
        </h1>
        <div className="relative isolate flex-1 overflow-hidden rounded-2xl border border-border">
          <ZonesMap />
          <Legend />
        </div>
      </div>
      <BottomNav />
    </div>
  )
}

function Legend() {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-[1000] flex justify-center">
      <div className="pointer-events-auto flex items-center gap-4 rounded-full border border-border bg-background/95 px-4 py-2 text-sm shadow-sm backdrop-blur">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-red-500" aria-hidden />
          <span className="font-medium">Dum</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-yellow-400" aria-hidden />
          <span className="font-medium">Sor</span>
        </span>
      </div>
    </div>
  )
}

export default MapRoute
