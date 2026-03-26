import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteAvreich } from '../../api/avreichimApi'
import type { ApiError } from '../../api/apiError'

export function useDeleteAvreichMutation() {
  const queryClient = useQueryClient()

  return useMutation<void, ApiError, number>({
    mutationFn: (id) => deleteAvreich(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["avreichim"] });
    },
  });
}
