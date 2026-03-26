import type { User } from "./user.type"

export type AuthState = {
    isAuthenticated: boolean
    isInitialized: boolean
    user: User | null
  }

  export type LoginPayload = {
    email: string
    password: string
  }
  
  export type LoginResponse = {
    message: string
    token: string
    user: User
  }
  
  export type MeResponse = {
    message: string
    user: User
  }