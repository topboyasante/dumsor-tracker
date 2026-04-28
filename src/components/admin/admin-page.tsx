import { useEffect, useState } from "react"
import { LogOut, ShieldCheck } from "lucide-react"

import { AdminGroupsPanel } from "./admin-groups"
import { AdminOverviewPanel } from "./admin-overview"
import { AdminSchedulesPanel } from "./admin-schedules"
import { AdminZonesPanel } from "./admin-zones"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ApiError, useAdminOverview } from "@/lib/api"
import { useAdminKey } from "@/lib/admin-key"

type Tab = "overview" | "schedules" | "zones" | "groups"

export function AdminPage() {
  const { key, setKey, clearKey } = useAdminKey()

  if (!key) return <KeyGate onSubmit={setKey} />

  return <AuthedConsole adminKey={key} onClearKey={clearKey} />
}

function AuthedConsole({
  adminKey,
  onClearKey,
}: {
  adminKey: string
  onClearKey: () => void
}) {
  const overview = useAdminOverview(adminKey)
  const [tab, setTab] = useState<Tab>("overview")

  useEffect(() => {
    if (overview.isError && overview.error instanceof ApiError) {
      const status = overview.error.status
      if (status === 401 || status === 403) onClearKey()
    }
  }, [overview.isError, overview.error, onClearKey])

  return (
    <div className="relative min-h-svh bg-background pb-[calc(env(safe-area-inset-bottom)+4rem)]">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 pt-[max(env(safe-area-inset-top),2rem)]">
        <Header onClearKey={onClearKey} />

        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as Tab)}
          className="flex flex-col gap-4"
        >
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="schedules">Schedules</TabsTrigger>
            <TabsTrigger value="zones">Zones</TabsTrigger>
            <TabsTrigger value="groups">Groups</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <AdminOverviewPanel adminKey={adminKey} />
          </TabsContent>
          <TabsContent value="schedules">
            <AdminSchedulesPanel adminKey={adminKey} />
          </TabsContent>
          <TabsContent value="zones">
            <AdminZonesPanel adminKey={adminKey} />
          </TabsContent>
          <TabsContent value="groups">
            <AdminGroupsPanel adminKey={adminKey} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

function Header({ onClearKey }: { onClearKey: () => void }) {
  return (
    <header className="flex items-start justify-between gap-3">
      <div className="flex flex-col gap-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-muted-foreground">
          <ShieldCheck className="size-3.5" aria-hidden />
          Boba console
        </span>
        <h1 className="font-serif text-3xl leading-tight tracking-tight text-foreground">
          Admin
        </h1>
      </div>
      <Button variant="ghost" size="sm" onClick={onClearKey} className="gap-1.5">
        <LogOut className="size-4" aria-hidden />
        Sign out
      </Button>
    </header>
  )
}

function KeyGate({ onSubmit }: { onSubmit: (key: string) => void }) {
  const [value, setValue] = useState("")

  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-5">
      <div className="flex w-full max-w-sm flex-col gap-5 rounded-2xl border border-border bg-muted/30 p-6">
        <div className="flex flex-col gap-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-muted-foreground">
            <ShieldCheck className="size-3.5" aria-hidden />
            Boba console
          </span>
          <h1 className="font-serif text-2xl leading-tight tracking-tight">
            Admin sign-in
          </h1>
          <p className="text-sm text-muted-foreground">
            Enter the admin key to manage schedules, zones, and load groups.
          </p>
        </div>

        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            const trimmed = value.trim()
            if (trimmed) onSubmit(trimmed)
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="admin-key">Admin key</Label>
            <Input
              id="admin-key"
              type="password"
              autoComplete="off"
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="x-admin-key"
            />
          </div>
          <Button type="submit" disabled={!value.trim()}>
            Continue
          </Button>
        </form>

        <Alert>
          <AlertTitle>Stored locally</AlertTitle>
          <AlertDescription>
            The key is kept in this browser only and sent on every admin
            request as the <code>x-admin-key</code> header.
          </AlertDescription>
        </Alert>
      </div>
    </div>
  )
}

export default AdminPage
