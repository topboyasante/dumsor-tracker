import { useState } from "react"
import { ChevronDown, FolderPlus, Loader2, Plus, Trash2 } from "lucide-react"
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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import {
  ApiError,
  useAddAreasToGroup,
  useAdminGroups,
  useCreateLoadGroup,
  useDeleteLoadGroup,
} from "@/lib/api"
import type { LoadGroupResponse } from "@/lib/api"

export function AdminGroupsPanel({ adminKey }: { adminKey: string }) {
  return (
    <div className="flex flex-col gap-6">
      <GroupsList adminKey={adminKey} />
      <CreateGroupForm adminKey={adminKey} />
    </div>
  )
}

function GroupsList({ adminKey }: { adminKey: string }) {
  const { data, isLoading, isError, error } = useAdminGroups(adminKey)
  const deleteMut = useDeleteLoadGroup(adminKey)
  const [pendingDelete, setPendingDelete] = useState<LoadGroupResponse | null>(null)

  if (isLoading) {
    return (
      <Section title="Load groups">
        <Skeleton className="h-32 rounded-xl" />
      </Section>
    )
  }

  if (isError) {
    return (
      <Section title="Load groups">
        <Alert variant="destructive">
          <AlertTitle>Couldn't load groups</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : "Unknown error"}
          </AlertDescription>
        </Alert>
      </Section>
    )
  }

  return (
    <Section title="Load groups" description="Each group maps named areas to system zones.">
      {!data || data.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-muted/20 px-3 py-4 text-center text-sm text-muted-foreground">
          No load groups yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {data.map((group) => (
            <GroupRow
              key={group.id}
              group={group}
              adminKey={adminKey}
              onRequestDelete={() => setPendingDelete(group)}
            />
          ))}
        </ul>
      )}

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this load group?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.name} ({pendingDelete?.region}). Areas in this group will be unmapped.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!pendingDelete) return
                deleteMut.mutate(pendingDelete.id, {
                  onSuccess: () => {
                    sileo.success({ title: "Group deleted" })
                    setPendingDelete(null)
                  },
                  onError: (err) =>
                    sileo.error({
                      title: "Couldn't delete group",
                      description: messageOf(err),
                    }),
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

function GroupRow({
  group,
  adminKey,
  onRequestDelete,
}: {
  group: LoadGroupResponse
  adminKey: string
  onRequestDelete: () => void
}) {
  const [open, setOpen] = useState(false)
  const [areaInput, setAreaInput] = useState("")
  const addMut = useAddAreasToGroup(adminKey)

  const onAdd = () => {
    const areas = parseAreaNames(areaInput)
    if (areas.length === 0) {
      sileo.error({ title: "Add at least one area name" })
      return
    }
    addMut.mutate(
      { groupId: group.id, areaNames: areas },
      {
        onSuccess: () => {
          sileo.success({
            title: `Added ${areas.length} area${areas.length === 1 ? "" : "s"}`,
          })
          setAreaInput("")
        },
        onError: (err) =>
          sileo.error({
            title: "Couldn't add areas",
            description: messageOf(err),
          }),
      }
    )
  }

  return (
    <li className="rounded-xl border border-border bg-muted/40">
      <Collapsible open={open} onOpenChange={setOpen}>
        <div className="flex items-center justify-between gap-3 p-3">
          <CollapsibleTrigger className="flex min-w-0 flex-1 items-center gap-2 text-left">
            <ChevronDown
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform",
                open ? "rotate-180" : ""
              )}
              aria-hidden
            />
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium">{group.name}</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {group.region} · {group.matched_count}/{group.zone_count} matched
              </span>
            </div>
          </CollapsibleTrigger>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete group ${group.name}`}
            onClick={onRequestDelete}
          >
            <Trash2 className="size-4 text-destructive" aria-hidden />
          </Button>
        </div>

        <CollapsibleContent className="flex flex-col gap-3 px-3 pb-3">
          {group.zones.length > 0 && (
            <ul className="flex flex-col gap-1 rounded-lg bg-background/60 p-2">
              {group.zones.map((zone) => (
                <li
                  key={zone.raw_name}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span
                    className={cn(
                      zone.zone_id ? "text-foreground" : "text-muted-foreground italic"
                    )}
                  >
                    {zone.raw_name}
                  </span>
                  <span className="text-muted-foreground">
                    {zone.zone_id ? `→ ${zone.zone_name}` : "unmatched"}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor={`add-areas-${group.id}`} className="text-xs">
              Add areas (one per line)
            </Label>
            <Textarea
              id={`add-areas-${group.id}`}
              rows={3}
              value={areaInput}
              onChange={(e) => setAreaInput(e.target.value)}
              placeholder={"Kotobabi\nDubois Center"}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onAdd}
              disabled={addMut.isPending}
              className="self-start gap-1.5"
            >
              {addMut.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Plus className="size-4" aria-hidden />
              )}
              Add areas
            </Button>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </li>
  )
}

function CreateGroupForm({ adminKey }: { adminKey: string }) {
  const create = useCreateLoadGroup(adminKey)
  const [name, setName] = useState("")
  const [region, setRegion] = useState("")

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !region.trim()) {
      sileo.error({ title: "Name and region are required" })
      return
    }
    create.mutate(
      { name: name.trim(), region: region.trim() },
      {
        onSuccess: () => {
          sileo.success({ title: "Group created" })
          setName("")
          setRegion("")
        },
        onError: (err) =>
          sileo.error({
            title: "Couldn't create group",
            description: messageOf(err),
          }),
      }
    )
  }

  return (
    <Section
      title="Create load group"
      icon={<FolderPlus className="size-4 text-muted-foreground" aria-hidden />}
    >
      <form onSubmit={submit} className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="grp-name" className="text-xs">
              Group name
            </Label>
            <Input
              id="grp-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Group A"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="grp-region" className="text-xs">
              Region
            </Label>
            <Input
              id="grp-region"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              placeholder="ACCRA B"
            />
          </div>
        </div>
        <Button type="submit" disabled={create.isPending} className="self-start">
          {create.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Creating...
            </>
          ) : (
            "Create group"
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

function parseAreaNames(input: string): string[] {
  return input
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean)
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
