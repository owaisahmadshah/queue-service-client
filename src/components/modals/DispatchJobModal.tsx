import { useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { jobService } from "@/services/job.service"
import { emailProviderService } from "@/services/email-provider.service"
import { ApiClientError, getErrorMessage } from "@/lib/api-client"
import { QUERY_KEYS } from "@/config/constants"
import { Button } from "@/components/ui/button"
import {
  X,
  Send,
  Loader2,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react"
import type { NotificationJobChannel } from "@/types/job.types"

interface DispatchJobModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

const DEFAULT_EMAIL_PAYLOAD = JSON.stringify(
  {
    to: "developer@example.com",
    subject: "Test Job Execution",
    html: "<h1>Queue Service Notification</h1><p>Manual dispatch test payload.</p>",
  },
  null,
  2
)

const DEFAULT_WEBHOOK_PAYLOAD = JSON.stringify(
  {
    url: "https://webhook.site/your-endpoint",
    method: "POST",
    headers: {
      "X-Custom-Source": "queue-service",
    },
    timeout_ms: 5000,
    data: {
      event: "notification.test",
      job_id: "manual-dispatch",
      timestamp: new Date().toISOString(),
      body: {
        message: "Manual webhook dispatch test payload.",
      },
    },
  },
  null,
  2
)

export function DispatchJobModal({
  isOpen,
  onClose,
  onSuccess,
}: DispatchJobModalProps) {
  const queryClient = useQueryClient()

  const [apiKey, setApiKey] = useState("")
  const [channel, setChannel] = useState<NotificationJobChannel>("email")
  const [idempotencyKey, setIdempotencyKey] = useState(
    () => `manual-test-${Date.now()}`
  )
  const [priority, setPriority] = useState(1)
  const [maxAttempts, setMaxAttempts] = useState(3)
  const [scheduledAt, setScheduledAt] = useState("")
  const [payloadJson, setPayloadJson] = useState(DEFAULT_EMAIL_PAYLOAD)

  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    data: emailProviders = [],
    isLoading: isLoadingProviders,
    isError: isProvidersError,
  } = useQuery({
    queryKey: QUERY_KEYS.EMAIL_PROVIDERS,
    queryFn: emailProviderService.listProviders,
    enabled: isOpen && channel === "email",
  })

  if (!isOpen) return null

  const hasDefaultEmailProvider = emailProviders.some((p) => p.is_default)
  const showMissingProviderWarning =
    channel === "email" &&
    !isLoadingProviders &&
    !isProvidersError &&
    !hasDefaultEmailProvider

  const handleChannelChange = (nextChannel: NotificationJobChannel) => {
    setChannel(nextChannel)
    setError(null)
    setFieldErrors({})

    const trimmed = payloadJson.trim()
    if (nextChannel === "webhook" && trimmed === DEFAULT_EMAIL_PAYLOAD.trim()) {
      setPayloadJson(DEFAULT_WEBHOOK_PAYLOAD)
    } else if (
      nextChannel === "email" &&
      trimmed === DEFAULT_WEBHOOK_PAYLOAD.trim()
    ) {
      setPayloadJson(DEFAULT_EMAIL_PAYLOAD)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    setSuccessMsg(null)

    const trimmedKey = apiKey.trim()
    if (!trimmedKey) {
      setError(
        "An active API key (ntfy_...) is required to dispatch notification jobs."
      )
      return
    }

    let parsedPayload: Record<string, unknown>
    try {
      parsedPayload = JSON.parse(payloadJson)
    } catch {
      setError("Invalid JSON format in payload field.")
      return
    }

    let isoScheduledAt: string | undefined
    if (scheduledAt) {
      const parsedDate = new Date(scheduledAt)
      if (Number.isNaN(parsedDate.getTime())) {
        setError("Invalid scheduled date/time.")
        return
      }
      isoScheduledAt = parsedDate.toISOString()
    }

    setIsSubmitting(true)
    try {
      await jobService.dispatchJob(
        {
          channel,
          idempotency_key: idempotencyKey.trim(),
          priority: Number(priority),
          max_attempts: Number(maxAttempts),
          ...(isoScheduledAt ? { scheduled_at: isoScheduledAt } : {}),
          payload: parsedPayload,
        },
        trimmedKey
      )

      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.JOB_STATS })
      setSuccessMsg("Job enqueued successfully!")
      setTimeout(() => {
        setIdempotencyKey(`manual-test-${Date.now()}`)
        setSuccessMsg(null)
        onSuccess()
        onClose()
      }, 900)
    } catch (err: unknown) {
      if (err instanceof ApiClientError) {
        setFieldErrors(err.fieldErrors)
      }
      setError(getErrorMessage(err, "Failed to dispatch notification job."))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 font-mono backdrop-blur-xs"
      onClick={() => {
        if (!isSubmitting) onClose()
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg space-y-5 overflow-y-auto rounded-lg border border-border bg-card p-6 text-card-foreground shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Send className="h-4 w-4 text-primary" />
            <span>DISPATCH NOTIFICATION JOB</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="cursor-pointer text-muted-foreground hover:text-foreground"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {showMissingProviderWarning && (
          <div className="flex items-start gap-2.5 rounded border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div className="space-y-1">
              <p className="font-semibold text-amber-200">
                No default email provider configured
              </p>
              <p className="text-amber-300/90">
                Email jobs require an active default provider.{" "}
                <Link
                  to="/dashboard/email-providers"
                  onClick={onClose}
                  className="font-semibold text-amber-200 underline hover:text-white"
                >
                  Configure an email provider
                </Link>{" "}
                first, or switch the channel to{" "}
                <code className="rounded bg-black/30 px-1">webhook</code>.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-2 rounded border border-emerald-500/50 bg-emerald-500/10 p-3 text-xs text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="space-y-1">
            <label className="font-semibold text-muted-foreground uppercase">
              API Key (x-api-key)
            </label>
            <input
              type="password"
              required
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="ntfy_your_api_key_here"
              className="h-9 w-full rounded border border-input bg-background px-3 font-mono focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-muted-foreground uppercase">
                Channel
              </label>
              <select
                value={channel}
                onChange={(e) =>
                  handleChannelChange(e.target.value as NotificationJobChannel)
                }
                className="h-9 w-full rounded border border-input bg-background px-3 font-mono focus:ring-1 focus:ring-primary focus:outline-none"
              >
                <option value="email">email</option>
                <option value="webhook">webhook</option>
              </select>
              {fieldErrors.channel && (
                <p className="text-[11px] text-destructive">
                  {fieldErrors.channel}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-muted-foreground uppercase">
                Priority
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
                className="h-9 w-full rounded border border-input bg-background px-3 font-mono focus:ring-1 focus:ring-primary focus:outline-none"
              />
              {fieldErrors.priority && (
                <p className="text-[11px] text-destructive">
                  {fieldErrors.priority}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-muted-foreground uppercase">
                Idempotency Key
              </label>
              <input
                type="text"
                required
                value={idempotencyKey}
                onChange={(e) => setIdempotencyKey(e.target.value)}
                className="h-9 w-full rounded border border-input bg-background px-3 font-mono focus:ring-1 focus:ring-primary focus:outline-none"
              />
              {fieldErrors.idempotency_key && (
                <p className="text-[11px] text-destructive">
                  {fieldErrors.idempotency_key}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-muted-foreground uppercase">
                Max Retries
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={maxAttempts}
                onChange={(e) => setMaxAttempts(Number(e.target.value))}
                className="h-9 w-full rounded border border-input bg-background px-3 font-mono focus:ring-1 focus:ring-primary focus:outline-none"
              />
              {fieldErrors.max_attempts && (
                <p className="text-[11px] text-destructive">
                  {fieldErrors.max_attempts}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-muted-foreground uppercase">
              Schedule At (Optional)
            </label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="h-9 w-full rounded border border-input bg-background px-3 font-mono focus:ring-1 focus:ring-primary focus:outline-none"
            />
            {fieldErrors.scheduled_at && (
              <p className="text-[11px] text-destructive">
                {fieldErrors.scheduled_at}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-muted-foreground uppercase">
                Payload (JSON)
              </label>
              <button
                type="button"
                onClick={() =>
                  setPayloadJson(
                    channel === "email"
                      ? DEFAULT_EMAIL_PAYLOAD
                      : DEFAULT_WEBHOOK_PAYLOAD
                  )
                }
                className="cursor-pointer text-[11px] text-primary hover:underline"
              >
                Reset template
              </button>
            </div>
            <textarea
              rows={6}
              value={payloadJson}
              onChange={(e) => setPayloadJson(e.target.value)}
              className="w-full rounded border border-input bg-black/80 p-3 font-mono text-[11px] text-emerald-400 focus:ring-1 focus:ring-primary focus:outline-none"
            />
            {fieldErrors.payload && (
              <p className="text-[11px] text-destructive">
                {fieldErrors.payload}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={onClose}
              className="h-8 cursor-pointer text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || showMissingProviderWarning}
              className="h-8 cursor-pointer gap-2 text-xs"
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                "Enqueue Job"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
