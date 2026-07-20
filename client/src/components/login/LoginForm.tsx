import { useForm } from 'react-hook-form'
import { FormField } from '../ui/FormField'
import type { LoginPayload } from '../../types/auth.type'
import { DEV_LOGIN_EMAIL, DEV_LOGIN_PASSWORD } from '../../config/devCredentials'


type LoginFormProps = {
  onSubmit: (values: LoginPayload) => void | Promise<void>
  error?: string | null
  isSubmitting?: boolean
}

export function LoginForm({ onSubmit, error, isSubmitting }: LoginFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginPayload>({
    defaultValues: { email: DEV_LOGIN_EMAIL, password: DEV_LOGIN_PASSWORD },
  })

  return (
    <form className="mt-3 flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
      <FormField label="אימייל" error={errors.email} required>
        <input
          id="email"
          type="email"
          className="rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2.5 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft)"
          placeholder="example@gmail.com"
          {...register('email', { required: 'נא למלא אימייל' })}
        />
      </FormField>

      <FormField label="סיסמה" error={errors.password} required>
        <input
          id="password"
          type="password"
          className="rounded-lg border border-(--color-border) bg-(--color-bg-surface) px-3 py-2.5 text-sm text-(--color-text-primary) outline-none transition focus:border-(--color-primary) focus:ring-2 focus:ring-(--color-primary-soft)"
          placeholder="••••••••"
          {...register('password', { required: 'נא למלא סיסמה' })}
        />
      </FormField>

      {error && (
        <div className="rounded-md bg-(--color-danger-bg) px-2.5 py-2 text-sm text-(--color-danger-text)">
          {error}
        </div>
      )}

      <button
        type="submit"
        className="inline-flex items-center justify-center rounded-full bg-(--color-primary) px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-(--color-primary-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-primary) disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isSubmitting}
      >
        {isSubmitting ? 'מתחבר...' : 'התחברות'}
      </button>
    </form>
  )
}
