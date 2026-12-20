import { RouterProvider } from '@heroui/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { BrowserRouter, useHref, useNavigate, type NavigateOptions } from 'react-router-dom'
import { App } from './App'
import { AuthProvider } from './auth/AuthProvider'

declare module 'react-aria-components' {
  interface RouterConfig {
    routerOptions: NavigateOptions
  }
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

/** Lets HeroUI <Link href> and <Button href> navigate client-side with React Router. */
function HeroUIRouter({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  return (
    <RouterProvider navigate={navigate} useHref={useHref}>
      {children}
    </RouterProvider>
  )
}

/** The full app. Only loaded once main.tsx has confirmed the backend settings are valid. */
export function Root() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <HeroUIRouter>
            <App />
          </HeroUIRouter>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}
