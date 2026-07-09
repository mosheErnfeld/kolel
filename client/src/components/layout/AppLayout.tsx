import { Outlet, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch } from '../../redux/store'
import { logout, selectUser } from '../../redux/slice/authSlice'
import { removeCookie } from '../../hooks/useCookie'
import { Sidebar } from './Sidebar'

export function AppLayout() {
  const dispatch = useDispatch<AppDispatch>()
  const navigate = useNavigate()
  const user = useSelector(selectUser)

  const handleLogout = () => {
    removeCookie('token')
    dispatch(logout())
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden md:flex-row">
      <Sidebar user={user} onLogout={handleLogout} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col p-6 md:p-8">
        <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
          <div className="mx-auto flex w-full min-h-0 flex-1 flex-col">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
