import { createContext, useContext } from "react"

export type Admin = { email: string; is_admin: boolean }
type Session = { admin: Admin; end: (message: string) => void }
export const SessionContext = createContext<Session | null>(null)

export function useAdminSession() {
  return useContext(SessionContext)
}
