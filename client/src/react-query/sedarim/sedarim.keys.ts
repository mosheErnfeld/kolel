export const sedarimKeys = {
  all: ['sedarim'] as const,
  list: () => [...sedarimKeys.all, 'list'] as const,
  detail: (id: number) => [...sedarimKeys.all, 'detail', id] as const,
  avreichimBase: (sederId: number) =>
    [...sedarimKeys.all, 'detail', sederId, 'avreichim'] as const,
  avreichim: (sederId: number, includeHistory = false) =>
    [...sedarimKeys.avreichimBase(sederId), { includeHistory }] as const,
}
