export interface ApiKey {
  id: string
  user_id?: string
  name?: string
  key?: string // Present only on initial creation response
  key_preview?: string
  last_used_at?: string | null
  created_at: string
  revoked_at?: string | null
}

export interface CreateApiKeyRequest {
  name?: string
}

export interface RevokeApiKeyRequest {
  key_id: string
}
