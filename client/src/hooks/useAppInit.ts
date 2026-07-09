import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { useQuery } from '@tanstack/react-query'
import type { AppDispatch } from '../redux/store'
import { login, logout, setInitialized } from '../redux/slice/authSlice'
import { authQueries } from '../react-query/auth'
import { getCookie, removeCookie } from './useCookie'
import type { MeResponse } from '../types/auth.type'

export function useAppInit() {
  const dispatch = useDispatch<AppDispatch>()
  const token = getCookie('token')

  const meQuery = useQuery(authQueries.me(Boolean(token)))

  useEffect(() => {
    if (!token) {
      dispatch(logout())
      dispatch(setInitialized())
      return
    }

    if (meQuery.isLoading) return

    if (meQuery.data && (meQuery.data as MeResponse).user) {
      dispatch(login({ user: (meQuery.data as MeResponse).user }))
      dispatch(setInitialized())
    } else {
      removeCookie('token')
      dispatch(logout())
      dispatch(setInitialized())
    }
  }, [meQuery.isLoading, meQuery.data, dispatch, token])
}
