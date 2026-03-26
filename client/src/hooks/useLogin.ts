import { useDispatch } from 'react-redux'
import type { AppDispatch } from '../redux/store'
import { login } from '../redux/slice/authSlice'
import { useLoginMutation } from '../react-query/auth/useLoginMutation'
import { setCookie } from './useCookie'
import type { LoginPayload } from '../types/auth.type'

export function useLogin() {
  const dispatch = useDispatch<AppDispatch>()
  const loginMutation = useLoginMutation()

  const handleLogin = async (payload: LoginPayload) => {
    const result = await loginMutation.mutateAsync(payload)
    console.log(result)
    setCookie('token', result.token, { expires: 7 })
    dispatch(login({ user: result.user }))
  }

  const loginError = loginMutation.error?.message ?? null

  return {
    login: handleLogin,
    loginStatus: loginMutation.status,
    loginError,
  }
}
