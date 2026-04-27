import { Component, type ReactNode } from "react"
import { AlertTriangle, RotateCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

type Props = {
  children: ReactNode
}

type State = {
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("ErrorBoundary caught", error, info.componentStack)
  }

  reset = () => this.setState({ error: null })

  render() {
    if (!this.state.error) return this.props.children

    return (
      <ErrorFallback error={this.state.error} onReset={this.reset} />
    )
  }
}

function ErrorFallback({ error, onReset }: { error: Error; onReset: () => void }) {
  const isDev = import.meta.env.DEV

  return (
    <div className="min-h-svh bg-background">
      <div className="mx-auto flex w-full max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),3rem)]">
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <AlertTriangle />
            </EmptyMedia>
            <EmptyTitle>Oh, be like dumsor touch we</EmptyTitle>
            <EmptyDescription>
              Something on our end went dark. Try again, or head back to the feed.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
              <Button onClick={onReset} className="gap-1.5">
                <RotateCw className="size-4" aria-hidden />
                Try again
              </Button>
              <Button variant="outline" onClick={() => window.location.assign("/")}>
                Back to feed
              </Button>
            </div>
            {isDev && (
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
