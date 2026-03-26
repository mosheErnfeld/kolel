export class ApiError extends Error {
  status: number
  code: string
  fields?: Record<string, string>
  details?: unknown

  constructor(
    status: number,
    payload: {
      code: string
      message: string
      fields?: Record<string, string>
      details?: unknown
    },
  ) {
    super(payload.message)
    this.name = 'ApiError'
    this.status = status
    this.code = payload.code
    this.fields = payload.fields
    this.details = payload.details
  }
}
