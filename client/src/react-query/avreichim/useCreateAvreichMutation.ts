import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createAvreich } from '../../api/avreichimApi'
import type { CreateAvreichPayload } from '../../types/avreich.type'
import type { ApiError } from '../../api/apiError'

export function useCreateAvreichMutation() {
  const queryClient = useQueryClient()

  return useMutation<unknown, ApiError, CreateAvreichPayload>({
    mutationFn: (payload) => createAvreich(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['avreichim'] })
    },
  })
}
