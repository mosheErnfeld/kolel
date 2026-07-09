export const bonusTypesKeys = {
  all: ['bonus-types'] as const,
  list: () => [...bonusTypesKeys.all, 'list'] as const,
  detail: (id: number) => [...bonusTypesKeys.all, 'detail', id] as const,
}
