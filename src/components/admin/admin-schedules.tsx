import { useState } from "react"
import { CalendarPlus, Loader2, Repeat, Trash2 } from "lucide-react"
import { sileo } from "sileo"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { ApiError, useAdminSchedules, useCreateSchedule, useDeleteSchedule, useGenerateRotation } from "@/lib/api"
import type { ScheduleListItem } from "@/lib/api"
import { formatGhanaDate, formatGhanaWindow } from "@/lib/format-time"

export function AdminSchedulesPanel({ adminKey }: { adminKey: string }) {
  return (
    <div className="flex flex-col gap-6">
      <SchedulesList adminKey={adminKey} />
      <CreateScheduleForm adminKey={adminKey} />
      <GenerateRotationForm adminKey={adminKey} />
    </div>
  )
}

function SchedulesList({ adminKey }: { adminKey: string }) {
  const { data, isLoading, isError, error } = useAdminSchedules(adminKey)
  const deleteMut = useDeleteSchedule(adminKey)
  const [pendingDelete, setPendingDelete] = useState<ScheduleListItem | null>(null)

  if (isLoading) {
    return (
      <Section title="Schedules">
        <Skeleton className="h-32 rounded-xl" />
      </Section>
    )
  }

  if (isError) {
    return (
      <Section title="Schedules">
        <Alert variant="destructive">
          <AlertTitle>Couldn't load schedules</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : "Unknown error"}
          </AlertDescription>
        </Alert>
      </Section>
    )
  }

  return (
    <Section title="Schedules" description="All admin-visible schedules.">
      {!data || data.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-muted/20 px-3 py-4 text-center text-sm text-muted-foreground">
          No schedules yet. Use the form below to create one.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {data.map((s) => (
            <li
              key={s.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-sm font-medium">{s.title}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {formatGhanaDate(s.start_at)} · {formatGhanaWindow(s.start_at, s.end_at)} · {s.zone_count} zone{s.zone_count === 1 ? "" : "s"}
                </span>
                {s.reason && (
                  <span className="text-xs text-muted-foreground">{s.reason}</span>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete schedule ${s.title}`}
                onClick={() => setPendingDelete(s)}
              >
                <Trash2 className="size-4 text-destructive" aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this schedule?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.title}. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!pendingDelete) return
                deleteMut.mutate(pendingDelete.id, {
                  onSuccess: () => {
                    sileo.success({ title: "Schedule deleted" })
                    setPendingDelete(null)
                  },
                  onError: (err) => {
                    sileo.error({
                      title: "Couldn't delete schedule",
                      description: messageOf(err),
                    })
                  },
                })
              }}
            >
              {deleteMut.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Section>
  )
}

function CreateScheduleForm({ adminKey }: { adminKey: string }) {
  const create = useCreateSchedule(adminKey)
  const [title, setTitle] = useState("")
  const [reason, setReason] = useState("")
  const [startAt, setStartAt] = useState("")
  const [endAt, setEndAt] = useState("")
  const [areaNames, setAreaNames] = useState("")

  const reset = () => {
    setTitle("")
    setReason("")
    setStartAt("")
    setEndAt("")
    setAreaNames("")
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const areas = parseAreaNames(areaNames)
    if (!title || !startAt || !endAt || areas.length === 0) {
      sileo.error({ title: "Fill title, start, end, and at least one area" })
      return
    }
    create.mutate(
      {
        title: title.trim(),
        reason: reason.trim() ? reason.trim() : null,
        start_at: localToUtcIso(startAt),
        end_at: localToUtcIso(endAt),
        area_names: areas,
      },
      {
        onSuccess: () => {
          sileo.success({ title: "Schedule created" })
          reset()
        },
        onError: (err) =>
          sileo.error({
            title: "Couldn't create schedule",
            description: messageOf(err),
          }),
      }
    )
  }

  return (
    <Section
      title="Create schedule"
      description="Datetimes are interpreted as Ghana time."
      icon={<CalendarPlus className="size-4 text-muted-foreground" aria-hidden />}
    >
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field label="Title" htmlFor="sch-title">
          <Input
            id="sch-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Load Management · Group A · ACCRA B"
          />
        </Field>
        <Field label="Reason (optional)" htmlFor="sch-reason">
          <Input
            id="sch-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="800MW Global Load Management"
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Start (Ghana time)" htmlFor="sch-start">
            <Input
              id="sch-start"
              type="datetime-local"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
            />
          </Field>
          <Field label="End (Ghana time)" htmlFor="sch-end">
            <Input
              id="sch-end"
              type="datetime-local"
              value={endAt}
              onChange={(e) => setEndAt(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Area names (one per line)" htmlFor="sch-areas">
          <Textarea
            id="sch-areas"
            rows={4}
            value={areaNames}
            onChange={(e) => setAreaNames(e.target.value)}
            placeholder={"Kotobabi\nDubois Center"}
          />
        </Field>
        <Button type="submit" disabled={create.isPending} className="self-start">
          {create.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Creating...
            </>
          ) : (
            "Create schedule"
          )}
        </Button>
      </form>
    </Section>
  )
}

function GenerateRotationForm({ adminKey }: { adminKey: string }) {
  const generate = useGenerateRotation(adminKey)
  const [reason, setReason] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [startingGroup, setStartingGroup] = useState("A")
  const [region, setRegion] = useState("")

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!reason || !startDate || !endDate || !startingGroup || !region) {
      sileo.error({ title: "All fields are required" })
      return
    }
    generate.mutate(
      {
        reason: reason.trim(),
        start_date: startDate,
        end_date: endDate,
        starting_group: startingGroup.trim().toUpperCase(),
        region: region.trim(),
      },
      {
        onSuccess: (res) => {
          sileo.success({
            title: `Created ${res.schedules_created} schedule${res.schedules_created === 1 ? "" : "s"}`,
            description: `${res.region} · ${res.start_date} → ${res.end_date}`,
          })
        },
        onError: (err) =>
          sileo.error({
            title: "Rotation failed",
            description: messageOf(err),
          }),
      }
    )
  }

  return (
    <Section
      title="Generate rotation"
      description="Generates schedules for every group across the date range."
      icon={<Repeat className="size-4 text-muted-foreground" aria-hidden />}
    >
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field label="Reason" htmlFor="rot-reason">
          <Input
            id="rot-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="800MW Global Load Management"
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Start date" htmlFor="rot-start">
            <Input
              id="rot-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </Field>
          <Field label="End date" htmlFor="rot-end">
            <Input
              id="rot-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Starting group" htmlFor="rot-group">
            <Input
              id="rot-group"
              value={startingGroup}
              onChange={(e) => setStartingGroup(e.target.value)}
              placeholder="A"
            />
          </Field>
          <Field label="Region" htmlFor="rot-region">
            <Input
              id="rot-region"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              placeholder="ACCRA B"
            />
          </Field>
        </div>
        <Button type="submit" disabled={generate.isPending} className="self-start">
          {generate.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Generating...
            </>
          ) : (
            "Generate rotation"
          )}
        </Button>
      </form>
    </Section>
  )
}

function Section({
  title,
  description,
  icon,
  children,
}: {
  title: string
  description?: string
  icon?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-background p-4">
      <header className="flex flex-col gap-1">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold">
          {icon}
          {title}
        </h2>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </header>
      {children}
    </section>
  )
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string
  htmlFor: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor} className="text-xs">
        {label}
      </Label>
      {children}
    </div>
  )
}

function parseAreaNames(input: string): string[] {
  return input
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function localToUtcIso(value: string): string {
  // value is "YYYY-MM-DDTHH:MM" interpreted as Ghana time (UTC+0).
  return `${value}:00Z`
}

function messageOf(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.detail && err.detail.length > 0) {
      return err.detail.map((d) => d.msg).join(", ")
    }
    return err.message
  }
  return err instanceof Error ? err.message : "Unknown error"
}
