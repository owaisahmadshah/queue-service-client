export interface ApiResponse<T = unknown> {
  statusCode: number
  data: T
  message: string
}

export interface FieldError {
  path: string
  message: string
}

export interface ApiErrorResponse {
  statusCode: number
  message: string
  success: boolean
  errors?: FieldError[]
  stack?: string
}

export interface CursorPaginatedResponse<T, U = string> {
  data: T[]
  next_cursor: U | null
  has_more: boolean
}
