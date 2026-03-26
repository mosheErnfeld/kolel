type LoadingPageProps = {
  message?: string
}

export function LoadingPage({ message = 'טוען נתוני משתמש...' }: LoadingPageProps) {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center p-6 md:p-8">
      <div className="w-full max-w-md rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-6 shadow-sm">
        <p className="text-sm text-(--color-text-muted) ">{message}</p>
      </div>
    </div>
  )
}
