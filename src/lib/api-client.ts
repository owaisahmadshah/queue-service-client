import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios"
import { ENV } from "@/config/env.config"
import type { ApiErrorResponse, FieldError } from "@/types/api.types"

export class ApiClientError extends Error {
  readonly statusCode: number
  readonly errors: FieldError[]
  readonly fieldErrors: Record<string, string>

  constructor(statusCode: number, message: string, errors: FieldError[] = []) {
    super(message)
    this.name = "ApiClientError"
    this.statusCode = statusCode
    this.errors = errors
    this.fieldErrors = errors.reduce<Record<string, string>>((acc, err) => {
      if (err.path && !acc[err.path]) {
        acc[err.path] = err.message
      }
      return acc
    }, {})
  }
}

export function getErrorMessage(
  err: unknown,
  fallback = "An unexpected error occurred"
): string {
  if (err instanceof ApiClientError) return err.message
  if (err && typeof err === "object" && "message" in err) {
    const msg = (err as { message?: unknown }).message
    if (typeof msg === "string" && msg.trim().length > 0) return msg
  }
  return fallback
}

type UnauthorizedHandler = () => void
let onUnauthorized: UnauthorizedHandler | null = null

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler
}

export const apiClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
})

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => config,
  (error) => Promise.reject(error)
)

const AUTH_PUBLIC_PATHS = [
  "/user/sign-in",
  "/user/sign-up",
  "/user/verify-otp",
  "/user/resend-verification-otp",
  "/user/forgot-password",
  "/user/reset-password",
]

apiClient.interceptors.response.use(
  (response) => {
    return response.data?.data !== undefined
      ? response.data.data
      : response.data
  },
  (error: AxiosError<ApiErrorResponse>) => {
    const statusCode = error.response?.status || 500
    const errorData = error.response?.data
    const requestUrl = error.config?.url || ""

    const isPublicAuthRequest = AUTH_PUBLIC_PATHS.some((path) =>
      requestUrl.includes(path)
    )
    const isInitialSessionProbe =
      requestUrl.endsWith("/user") &&
      error.config?.method?.toLowerCase() === "get"

    if (
      statusCode === 401 &&
      !isPublicAuthRequest &&
      !isInitialSessionProbe &&
      onUnauthorized
    ) {
      onUnauthorized()
    }

    let message =
      errorData?.message || error.message || "An unexpected error occurred"

    if (statusCode === 429 && !errorData?.message) {
      message = "Too many requests. Please slow down and try again shortly."
    }

    const formattedError = new ApiClientError(
      statusCode,
      message,
      errorData?.errors || []
    )

    return Promise.reject(formattedError)
  }
)
