import axios from 'axios'
import { getCookie } from '../hooks/useCookie'
import { ApiError } from './apiError'

const baseURL = '/api'

const axiosClient = axios.create({
  baseURL,
})

axiosClient.interceptors.request.use((config) => {
  const token = getCookie('token')

  if (token) {
    config.headers = config.headers ?? {}
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

axiosClient.interceptors.response.use(
  (res) => res,
  (err) => {
    if (axios.isAxiosError(err) && err.response) {
      const { status, data } = err.response
      const payload = data?.error
      if (payload?.code) {
        throw new ApiError(status, payload)
      }
    }
    throw err
  },
)

export default axiosClient

