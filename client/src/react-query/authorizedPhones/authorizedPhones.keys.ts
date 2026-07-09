export const authorizedPhonesKeys = {
  all: ['authorized-phones'] as const,
  list: () => [...authorizedPhonesKeys.all, 'list'] as const,
  grants: (phoneId: number) => [...authorizedPhonesKeys.all, 'grants', phoneId] as const,
  usage: (phoneId: number) => [...authorizedPhonesKeys.all, 'usage', phoneId] as const,
}
