import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Tooltip } from 'radix-ui'
import { Toaster } from 'sonner'
import { App } from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { isConnectionError } from './lib/errors'
import './index.css'

const client = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Only a lost connection is worth retrying; a refusal will not change.
      retry: (count, error) => count < 2 && isConnectionError(error),
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={client}>
        <Tooltip.Provider delayDuration={350}>
          <App />
        </Tooltip.Provider>
        <Toaster
          position="bottom-center"
          toastOptions={{
            unstyled: true,
            classNames: {
              toast: 'flex w-[min(92vw,400px)] items-center gap-3 rounded-xl bg-ink p-3.5 text-table shadow-[0_16px_32px_-8px_var(--lift)]',
              title: 'font-semibold',
              description: 'text-sm opacity-85',
              actionButton: 'ml-auto h-8 shrink-0 rounded-lg bg-[#ffc933] px-3 font-semibold text-[#1c2340]',
              icon: 'hidden',
            },
          }}
        />
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>,
)
