/** A non-OK answer from the Dutch API, by status, for callers that tell them apart. */
export class DutchApiError extends Error {
  status: number
  constructor(status: number, url: string) {
    super(`Dutch API ${status} for ${url}`)
    this.status = status
  }
}
