import { SederimCards } from '../components/sederim/SederimCards'
import { useSedarimQuery } from '../react-query/sedarim/useSedarimQuery'

export function SederimPage() {
  const { data, isLoading, isError, error } = useSedarimQuery()

  return (
    <section className="rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
      <SederimCards data={data} isLoading={isLoading} isError={isError} error={error} />
    </section>
  )
}
