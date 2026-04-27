import { isRouteErrorResponse, useNavigate, useRouteError } from "react-router-dom"
import { AlertTriangle, Compass, RotateCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export function RouteError() {
  const error = useRouteError()
  const navigate = useNavigate()
  const isDev = import.meta.env.DEV

  const { title, description, isNotFound } = describe(error)

  return (
    <div className="min-h-svh bg-background">
      <div className="mx-auto flex w-full max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),3rem)]">
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              {isNotFound ? <Compass /> : <AlertTriangle />}
            </EmptyMedia>
            <EmptyTitle>{title}</EmptyTitle>
            <EmptyDescription>{description}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
              {!isNotFound && (
                <Button onClick={() => navigate(0)} className="gap-1.5">
                  <RotateCw className="size-4" aria-hidden />
                  Try again
                </Button>
              )}
              <Button
                variant={isNotFound ? "default" : "outline"}
                onClick={() => navigate("/")}
              >
                Back to feed
              </Button>
            </div>
            {isDev && error instanceof Error && (
              <pre className="mt-4 max-h-48 w-full overflow-auto rounded-md border bg-muted p-3 text-left text-xs whitespace-pre-wrap text-muted-foreground">
                {error.message}
                {error.stack ? `\n\n${error.stack}` : ""}
              </pre>
            )}
          </EmptyContent>
        </Empty>
      </div>
    </div>
  )
}

function describe(error: unknown) {
  if (isRouteErrorResponse(error)) {
    if (error.status === 404) {
      return {
        title: "Page not found",
        description: "We couldn't find that page. It may have moved or never existed.",
        isNotFound: true,
      }
    }
    return {
      title: "Oh, be like dumsor touch we",
      description:
        error.statusText ||
        "Something on our end went dark. Give it a sec and try again.",
      isNotFound: false,
    }
  }

  return {
    title: "Oh, be like dumsor touch we",
    description: "Something on our end went dark. Give it a sec and try again.",
    isNotFound: false,
  }
}

export default RouteError
