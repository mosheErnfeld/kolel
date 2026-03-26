import { createSlice, type PayloadAction } from "@reduxjs/toolkit"
import type { RootState } from "../store"
import type { AuthState } from "../../types/auth.type"
import type { User } from "../../types/user.type"

const initialState: AuthState = {
  isAuthenticated: false,
  isInitialized: false,
  user: null,
}

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    login(
      state,
      action: PayloadAction<{
        user: User
      }>,
    ) {
      state.isAuthenticated = true
      state.user = action.payload.user
    },
    logout(state) {
      state.isAuthenticated = false
      state.user = null
    },
    setInitialized(state) {
      state.isInitialized = true
    },
  },
})

export const { login, logout, setInitialized } = authSlice.actions

export const selectIsAuthenticated = (state: RootState) => state.auth.isAuthenticated
export const selectIsInitialized = (state: RootState) => state.auth.isInitialized
export const selectUser = (state: RootState) => state.auth.user
export const selectUserId = (state: RootState) => state.auth.user?.id ?? null

export default authSlice.reducer
