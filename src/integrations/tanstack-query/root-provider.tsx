import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

export function getContext() {
  const queryClient = new QueryClient()
  // The AniList client already bounds transient retries within one timeout.
  for (const key of ['anime', 'manga', 'characters', 'search', 'official-platforms']) {
    queryClient.setQueryDefaults([key], { retry: false, networkMode: 'always' })
  }
  return {
    queryClient,
  }
}

export function Provider({
  children,
  queryClient,
}: {
  children: React.ReactNode
  queryClient: QueryClient
}) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}
