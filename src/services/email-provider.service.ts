import { apiClient } from "@/lib/api-client"
import type {
  CreateEmailProviderRequest,
  EmailProvider,
} from "@/types/email-provider.types"

export const emailProviderService = {
  listProviders: async (): Promise<EmailProvider[]> => {
    const res = await apiClient.get<
      EmailProvider[] | { providers?: EmailProvider[] }
    >("/email-provider")

    if (Array.isArray(res)) return res
    // @ts-ignore
    if (res && typeof res === "object" && Array.isArray(res.providers)) {
      // @ts-ignore
      return res.providers
    }
    return []
  },

  createProvider: async (
    data: CreateEmailProviderRequest
  ): Promise<EmailProvider> => {
    return apiClient.post("/email-provider", data)
  },

  setDefaultProvider: async (id: string): Promise<EmailProvider> => {
    return apiClient.patch(`/email-provider/${id}/default`)
  },

  deleteProvider: async (id: string): Promise<void> => {
    return apiClient.delete(`/email-provider/${id}`)
  },
}
