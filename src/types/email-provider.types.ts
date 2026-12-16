export type EmailProviderType = "resend"

export interface EmailProvider {
  id: string
  name: string
  provider: EmailProviderType
  default_from_email: string
  key_preview: string
  is_default: boolean
  created_at: string
  updated_at?: string
}

export interface CreateEmailProviderRequest {
  name: string
  provider: EmailProviderType
  default_from_email: string
  api_key: string
  is_default?: boolean
}
