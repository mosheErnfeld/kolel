export const avreichimKeys = {
  all: ['avreichim'] as const,
  list: (includeInactive?: boolean) =>
    [...avreichimKeys.all, 'list', { includeInactive: includeInactive ?? false }] as const,
  detail: (id: string) => [...avreichimKeys.all, 'detail', id] as const,
}
