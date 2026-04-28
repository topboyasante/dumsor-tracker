import { Link } from "react-router-dom"
import {
  ChevronLeft,
  ClipboardList,
  Clock,
  MapPin,
  Megaphone,
  Radar,
  SearchCheck,
  Users,
} from "lucide-react"

import { BottomNav } from "@/components/zones/bottom-nav"

const CONTRIBUTORS = [
  { handle: "thesarfo", name: "Ernest Sarfo" },
  { handle: "topboyasante", name: "Nana Kwasi Asante" },
  { handle: "blackprince001", name: "Prince Kwabena Appiah Boadu" },
  { handle: "PYAG1", name: "Papa Yaw Agyeman Gyekye" },
  { handle: "heyEdem", name: "Edem Akato" },
  { handle: "abena07", name: "Phillipa Benett-Eghan" },
  { handle: "JerryAgbesi", name: "Jerry Agbesi" },
  { handle: "georgeey123", name: "George Ohene Adjei" },
  { handle: "AmoabaKelvin", name: "Kelvin Amoaba" },
  { handle: "aikins01", name: "Aikins Laryea" },
] as const

export function AboutPage() {
  return (
    <div className="relative min-h-svh bg-background pb-[calc(env(safe-area-inset-bottom)+8rem)]">
      <div className="mx-auto flex w-full max-w-md flex-col gap-8 px-5 pt-[max(env(safe-area-inset-top),3rem)]">
        <Header />

        <section className="flex flex-col gap-3">
          <h2 className="font-serif text-2xl leading-7 tracking-tight">
            Why this exists
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Power instability, what most people in Ghana call{" "}
            <span className="font-medium text-foreground">dumsor</span>, cuts
            off entire neighbourhoods at unpredictable hours. Published load
            management calendars rarely match what's actually happening on the
            ground. <span className="font-medium text-foreground">Odumsor</span>{" "}
            turns that frustration into useful information by letting anyone
            report power status in their area, and showing live state across
            the city.
          </p>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="font-serif text-2xl leading-7 tracking-tight">
            How it works
          </h2>
          <div className="flex flex-col gap-3">
            <Step
              icon={<Megaphone className="size-4" aria-hidden />}
              title="Report"
              body={
                <>
                  Tap the red button to log{" "}
                  <span className="font-medium text-foreground">Dum</span> (out)
                  or <span className="font-medium text-foreground">Sor</span>{" "}
                  (on) for your zone. Your location keeps reports honest: you
                  can only log for zones you're inside.
                </>
              }
            />
            <Step
              icon={<MapPin className="size-4" aria-hidden />}
              title="See the map"
              body={
                <>
                  Confirmed outages turn{" "}
                  <span className="font-medium text-red-600 dark:text-red-500">
                    red
                  </span>
                  , restored zones turn{" "}
                  <span className="font-medium text-emerald-600 dark:text-emerald-500">
                    green
                  </span>
                  . Areas without recent reports stay grey until enough people
                  weigh in.
                </>
              }
            />
            <Step
              icon={<Radar className="size-4" aria-hidden />}
              title="Track schedules"
              body={
                <>
                  Published ECG load management windows sit alongside live
                  reports so you can tell what's planned from what's
                  unexpected.
                </>
              }
            />
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            <h2 className="font-serif text-2xl leading-7 tracking-tight">
              How we keep the data honest
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Schedules trace back to official ECG notices, live status is
              community-verified, and restoration times come from each zone's
              own outage history. No login, no gatekeeping. Anyone can check
              or contribute, across every major Ghanaian region we cover.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Step
              icon={<ClipboardList className="size-4" aria-hidden />}
              title="Scheduled outages from ECG"
              body={
                <>
                  Pulled directly from ECG's published load management notices.
                  We parse them and seed schedules so what you see lines up
                  with what the utility announced.
                </>
              }
            />
            <Step
              icon={<Users className="size-4" aria-hidden />}
              title="Crowd-verified zone status"
              body={
                <>
                  Status comes from community reports inside each zone, not a
                  single person's word. We aggregate reports from the last six
                  hours and require multiple agreeing voices before flipping a
                  zone, so false alarms get filtered out.
                </>
              }
            />
            <Step
              icon={<Clock className="size-4" aria-hidden />}
              title="ETAs based on history"
              body={
                <>
                  Restoration estimates draw on each zone's own past outages.
                  You see the average duration, how long the current outage
                  has been running, and a rough estimate of when light is
                  likely to come back.
                </>
              }
            />
            <Step
              icon={<SearchCheck className="size-4" aria-hidden />}
              title="Forgiving zone matching"
              body={
                <>
                  ECG notices use casual area names that don't always match
                  our records. We compare each name letter by letter against
                  every known zone and only accept a match when the
                  similarity is high enough, so typos and alternate
                  spellings reach the right place.
                </>
              }
            />
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h2 className="font-serif text-2xl leading-7 tracking-tight">
              Core team
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              The folks who built it, broke it, and patched it back together.
            </p>
          </div>
          <ul className="flex flex-col gap-2">
            {CONTRIBUTORS.map((person) => (
              <li key={person.handle}>
                <a
                  href={`https://github.com/${person.handle}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3 transition-colors hover:bg-muted"
                >
                  <img
                    src={`https://github.com/${person.handle}.png?size=80`}
                    alt=""
                    className="size-10 shrink-0 rounded-full bg-muted object-cover"
                    loading="lazy"
                  />
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium text-foreground">
                      {person.name}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      @{person.handle}
                    </span>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-serif text-2xl leading-7 tracking-tight">
            Built for Ghana
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Odumsor is community-powered. Every report sharpens the picture for
            everyone else. Reports decay over time so the map reflects current
            reality, not yesterday's outage.
          </p>
        </section>
      </div>

      <BottomNav />
    </div>
  )
}

function Header() {
  return (
    <header className="flex flex-col items-start gap-2">
      <div className="flex items-center gap-1">
        <Link
          to="/"
          aria-label="Back to feed"
          className="-ml-2 inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="font-serif text-[34px] leading-8 tracking-tight text-foreground">
          About
        </h1>
      </div>
      <p className="text-sm text-muted-foreground">
        A live, crowd-powered view of power across Ghana.
      </p>
    </header>
  )
}

function Step({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode
  title: string
  body: React.ReactNode
}) {
  return (
    <article className="flex gap-3 rounded-xl border bg-muted/40 p-4">
      <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
        {icon}
      </span>
      <div className="flex flex-col gap-1">
        <h3 className="font-serif text-base leading-tight tracking-tight text-foreground">
          {title}
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
      </div>
    </article>
  )
}

export default AboutPage
