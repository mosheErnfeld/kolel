import { useNavigate } from 'react-router-dom'
import { useLogin } from '../hooks/useLogin'
import { LoginLayout } from '../components/login/LoginLayout'
import { LoginForm } from '../components/login/LoginForm'
import type { LoginPayload } from '../types/auth.type'

export function LoginPage() {
  const navigate = useNavigate()
  const { login, loginStatus, loginError } = useLogin()

  const handleSubmit = async (values: LoginPayload) => {
    await login(values)
    navigate('/', { replace: true })
  }

  return (
    <LoginLayout
      title="התחברות"
      subtitle="הכנס פרטי משתמש כדי להמשיך" 
    >
      <LoginForm
        onSubmit={handleSubmit}
        isSubmitting={loginStatus === 'pending'}
        error={loginError}
      />
    </LoginLayout>
  )
}

