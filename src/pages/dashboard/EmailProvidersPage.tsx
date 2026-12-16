import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { emailProviderService } from "@/services/email-provider.service"
import { QUERY_KEYS } from "@/config/constants"
import { getErrorMessage } from "@/lib/api-client"
import { useToast } from "@/components/shared/ToastProvider"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { QueryErrorBanner } from "@/components/shared/QueryErrorBanner"
import { CreateEmailProviderModal } from "@/components/email-providers/CreateEmailProviderModal"
import { Button } from "@/components/ui/button"
import {
  Mail,
  Plus,
  Star,
  Trash2,
  Loader2,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react"
import type { EmailProvider } from "@/types/email-provider.types"

export function EmailProvidersPage() {
  const queryClient = useQueryClient()
  const toast = useToast()

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [providerToDelete, setProviderToDelete] =
    useState<EmailProvider | null>(null)

  const {
    data: providers = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEYS.EMAIL_PROVIDERS,
    queryFn: emailProviderService.listProviders,
  })

  const setDefaultMutation = useMutation({
    mutationFn: emailProviderService.setDefaultProvider,
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMAIL_PROVIDERS })
      toast.success(
        "Default provider updated",
        `${updated.name} is now active for outbound emails.`
      )
    },
    onError: (err: unknown) => {
      toast.error(
        "Failed to set default provider",
        getErrorMessage(err, "Could not update default provider.")
      )
    },
  })

  const deleteMutation = useMutation({
    mutationFn: emailProviderService.deleteProvider,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMAIL_PROVIDERS })
      toast.success("Email provider removed")
      setProviderToDelete(null)
    },
    onError: (err: unknown) => {
      toast.error(
        "Failed to delete provider",
        getErrorMessage(err, "Could not delete email provider.")
      )
    },
  })

  const hasDefaultProvider = providers.some((p) => p.is_default)

  return (
    <div className="space-y-6 font-mono">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Email Providers</h1>
          <p className="text-xs text-muted-foreground">
            Manage Bring-Your-Own-Provider (BYOP) credentials for email
            notification jobs
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => setIsCreateOpen(true)}
          className="cursor-pointer gap-2 text-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Email Provider
        </Button>
      </div>

      {!isLoading && !isError && !hasDefaultProvider && (
        <div className="flex items-start gap-3 rounded-md border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div className="space-y-1">
            <p className="font-semibold text-amber-200">
              No active default email provider configured
            </p>
            <p className="text-amber-300/90">
              Email jobs dispatched to{" "}
              <code className="rounded bg-black/30 px-1 py-0.5">
                POST /api/v1/notification-jobs/notify
              </code>{" "}
              will be rejected until at least one default provider is active.
            </p>
          </div>
        </div>
      )}

      {isError && (
        <QueryErrorBanner
          error={error}
          fallbackMessage="Failed to load email providers."
          onRetry={() => refetch()}
        />
      )}

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-xs text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading email providers...
          </div>
        ) : providers.length === 0 ? (
          <div className="flex flex-col items-center justify-center space-y-3 px-6 py-16 text-center">
            <div className="rounded-full bg-muted p-3 text-muted-foreground">
              <Mail className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold">No email providers yet</p>
              <p className="max-w-md text-xs text-muted-foreground">
                Connect your Resend API key and verified sender address to start
                delivering transactional emails through the queue engine.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              className="mt-2 cursor-pointer gap-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Connect First Provider
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-[11px] text-muted-foreground uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Provider</th>
                  <th className="px-4 py-3 font-semibold">Default From</th>
                  <th className="px-4 py-3 font-semibold">Key Preview</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {providers.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-muted/20"
                  >
                    <td className="px-4 py-3 font-semibold text-foreground">
                      {item.name}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded border border-border bg-muted/40 px-2 py-0.5 text-[11px] uppercase">
                        <ShieldCheck className="h-3 w-3 text-primary" />
                        {item.provider}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {item.default_from_email}
                    </td>
                    <td className="px-4 py-3">
                      <code className="rounded bg-muted px-1.5 py-0.5 text-[11px]">
                        {item.key_preview}
                      </code>
                    </td>
                    <td className="px-4 py-3">
                      {item.is_default ? (
                        <span className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
                          <Star className="h-3 w-3 fill-current" />
                          DEFAULT
                        </span>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">
                          Standby
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {item.created_at
                        ? format(new Date(item.created_at), "MMM d, yyyy")
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {!item.is_default && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={setDefaultMutation.isPending}
                            onClick={() => setDefaultMutation.mutate(item.id)}
                            className="h-7 cursor-pointer gap-1 text-[11px]"
                          >
                            <Star className="h-3 w-3" />
                            Set Default
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={deleteMutation.isPending}
                          onClick={() => setProviderToDelete(item)}
                          className="h-7 cursor-pointer px-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          aria-label={`Delete ${item.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CreateEmailProviderModal
        open={isCreateOpen}
        hasExistingProviders={providers.length > 0}
        onClose={() => setIsCreateOpen(false)}
      />

      <ConfirmDialog
        open={!!providerToDelete}
        title="Delete Email Provider"
        description={
          providerToDelete?.is_default
            ? `"${providerToDelete.name}" is currently your default email provider. Deleting it will prevent outbound email jobs from being dispatched until another default is set.`
            : `Are you sure you want to delete "${providerToDelete?.name}"? Encrypted credentials will be permanently removed.`
        }
        confirmLabel="Delete Provider"
        isLoading={deleteMutation.isPending}
        onConfirm={() => {
          if (providerToDelete) {
            deleteMutation.mutate(providerToDelete.id)
          }
        }}
        onCancel={() => setProviderToDelete(null)}
      />
    </div>
  )
}
