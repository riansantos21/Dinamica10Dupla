import { createContext, useContext, useEffect, useState } from 'react'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import { api } from '@/services/api'

type User = {
  id: string
  name: string
  email: string
  phone: string
  role: string
}

type AuthContextData = {
  user: User | null
  loading: boolean
  signIn(email: string, password: string): Promise<void>
  signUp(data: {
    name: string
    email: string
    password: string
    phone: string
    role: string
  }): Promise<void>
  signOut(): Promise<void>
}

const AuthContext = createContext({} as AuthContextData)

async function getToken() {
  if (Platform.OS === 'web') {
    return localStorage.getItem('InformaTech_token')
  }

  return SecureStore.getItemAsync('InformaTech_token')
}

async function saveToken(token: string) {
  if (Platform.OS === 'web') {
    localStorage.setItem('InformaTech_token', token)
    return
  }

  await SecureStore.setItemAsync('InformaTech_token', token)
}

async function removeToken() {
  if (Platform.OS === 'web') {
    localStorage.removeItem('InformaTech_token')
    return
  }

  await SecureStore.deleteItemAsync('InformaTech_token')
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadUser() {
      try {
        const token = await getToken()

        if (token) {
          api.defaults.headers.Authorization = `Bearer ${token}`

          const response = await api.get('/auth/me')
          setUser(response.data)
        }
      } catch (err) {
        console.log(err)
      } finally {
        setLoading(false)
      }
    }

    loadUser()
  }, [])

  async function signIn(email: string, password: string) {
    const response = await api.post('/auth/login', {
      email,
      password,
    })

    await saveToken(response.data.token)

    api.defaults.headers.Authorization = `Bearer ${response.data.token}`

    setUser(response.data.user)
  }

  async function signUp(data: {
    name: string
    email: string
    password: string
    phone: string
    role: string
  }) {
    await api.post('/auth/register', data)
    await signIn(data.email, data.password)
  }

  async function signOut() {
    await removeToken()
    setUser(null)
    delete api.defaults.headers.Authorization
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)