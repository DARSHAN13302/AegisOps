export function parsePagination(request: Request) {
  const params = new URL(request.url).searchParams
  const rawLimit = Number(params.get('limit') ?? 25)
  const rawOffset = Number(params.get('offset') ?? 0)

  if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 100) {
    return { error: 'limit must be an integer between 1 and 100.' } as const
  }

  if (!Number.isInteger(rawOffset) || rawOffset < 0 || rawOffset > 10_000) {
    return { error: 'offset must be an integer between 0 and 10000.' } as const
  }

  return { limit: rawLimit, offset: rawOffset } as const
}
