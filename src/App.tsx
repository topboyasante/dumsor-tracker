import { Suspense } from "react"
import { Outlet } from "react-router-dom"

import { Spinner } from "@/components/ui/spinner"

export function App() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-svh items-center justify-center">
          <Spinner className="size-6 text-muted-foreground" />
        </div>
      }
    >
      <Outlet />
    </Suspense>
  )
}

export default App
