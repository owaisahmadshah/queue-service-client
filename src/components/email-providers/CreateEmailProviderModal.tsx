import { useState, type FormEvent } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { emailProviderService } from "@/services/email-provider.service"
import { ApiClientError, getErrorMessage } from "@/lib/api-client"
import { QUERY_KEYS } from "@/config/constants"
import { useToast } from "@/components/shared/ToastProvider"
import { Button } from "@/components/ui/button"
import { AlertCircle, Loader2, Mail, X } from "lucide-react"
import type { EmailProviderType } from "@/types/email-provider.types"

interface CreateEmailProviderModalProps {
  open: boolean
  hasExistingProviders: boolean
  onClose: () => void
}

export function CreateEmailProviderModal({
  open,
  hasExistingProviders,
  onClose,
}: CreateEmailProviderModalProps) {
  const queryClient = useQueryClient()
  const toast = useToast()

  const [name, setName] = useState("")
  const [provider, setProvider] = useState<EmailProviderType>("resend")
  const [defaultFromEmail, setDefaultFromEmail] = useState("")
  const [apiKey, setApiKey] = useState("")
  const [isDefault, setIsDefault] = useState(!hasExistingProviders)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const resetForm = () => {
    setName("")
    setProvider("resend")
    setDefaultFromEmail("")
    setApiKey("")
    setIsDefault(false)
    setError(null)
    setFieldErrors({})
  }

  const createMutation = useMutation({
    mutationFn: emailProviderService.createProvider,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMAIL_PROVIDERS })
      toast.success(
        "Email provider configured",
        `${created.name} is ready for outbound email notifications.`
      )
      resetForm()
      onClose()
    },
    onError: (err: unknown) => {
      if (err instanceof ApiClientError) {
        setFieldErrors(err.fieldErrors)
      }
      setError(getErrorMessage(err, "Failed to save email provider."))
    },
  })

  if (!open) return null

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setFieldErrors({})

    createMutation.mutate({
      name: name.trim(),
      provider,
      default_from_email: defaultFromEmail.trim(),
      api_key: apiKey.trim(),
      is_default: hasExistingProviders ? isDefault : true,
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!createMutation.isPending) onClose()
      }}
    >
      <div
        className="w-full max-w-lg space-y-5 rounded-lg border border-border bg-card p-6 font-mono shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded bg-primary/15 p-2 text-primary">
              <Mail className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold">Connect Email Provider</h2>
              <p className="text-xs text-muted-foreground">
                Bring your own provider credentials (encrypted at rest)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={createMutation.isPending}
            className="cursor-pointer rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase">
                Configuration Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Production Resend"
                className="h-9 w-full rounded border border-input bg-background px-3 text-xs focus:ring-1 focus:ring-primary focus:outline-none"
              />
              {fieldErrors.name && (
                <p className="text-[11px] text-destructive">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase">
                Provider
              </label>
              <select
                value={provider}
                onChange={(e) =>
                  setProvider(e.target.value as EmailProviderType)
                }
                className="h-9 w-full rounded border border-input bg-background px-3 text-xs focus:ring-1 focus:ring-primary focus:outline-none"
              >
                <option value="resend">Resend (API)</option>
              </select>
              {fieldErrors.provider && (
                <p className="text-[11px] text-destructive">
                  {fieldErrors.provider}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground uppercase">
              Default From Email
            </label>
            <input
              type="email"
              required
              value={defaultFromEmail}
              onChange={(e) => setDefaultFromEmail(e.target.value)}
              placeholder="notifications@yourdomain.com"
              className="h-9 w-full rounded border border-input bg-background px-3 text-xs focus:ring-1 focus:ring-primary focus:outline-none"
            />
            <p className="text-[11px] text-muted-foreground">
              Must match a verified sender domain in your Resend account.
            </p>
            {fieldErrors.default_from_email && (
              <p className="text-[11px] text-destructive">
                {fieldErrors.default_from_email}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground uppercase">
              Provider API Key
            </label>
            <input
              type="password"
              required
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="re_xxxxxxxxxxxxxxxxxxxxxxxxx"
              className="h-9 w-full rounded border border-input bg-background px-3 text-xs focus:ring-1 focus:ring-primary focus:outline-none"
            />
            {fieldErrors.api_key && (
              <p className="text-[11px] text-destructive">
                {fieldErrors.api_key}
              </p>
            )}
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded border border-border bg-muted/20 px-3 py-2.5 text-xs">
            <input
              type="checkbox"
              checked={hasExistingProviders ? isDefault : true}
              disabled={!hasExistingProviders}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-3.5 w-3.5 accent-primary"
            />
            <div>
              <span className="font-medium">Set as default email provider</span>
              {!hasExistingProviders && (
                <span className="ml-2 text-[11px] text-muted-foreground">
                  (Required for first provider)
                </span>
              )}
            </div>
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={createMutation.isPending}
              onClick={onClose}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={createMutation.isPending}
              className="cursor-pointer gap-1.5"
            >
              {createMutation.isPending && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              Save Provider
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
