import { AlertCircle, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/api-client"

interface QueryErrorBannerProps {
  error: unknown
  fallbackMessage?: string
  onRetry?: () => void
}

export function QueryErrorBanner({
  error,
  fallbackMessage = "Failed to load data.",
  onRetry,
}: QueryErrorBannerProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs text-destructive">
      <div className="flex items-center gap-2">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{getErrorMessage(error, fallbackMessage)}</span>
      </div>
      {onRetry && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="h-7 cursor-pointer gap-1.5 border-destructive/40 bg-background/80 text-xs text-foreground hover:bg-background"
        >
          <RefreshCw className="h-3 w-3" />
          Retry
        </Button>
      )}
    </div>
  )
}
