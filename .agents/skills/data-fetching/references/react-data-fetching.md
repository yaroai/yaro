# React Data Fetching

Use this reference when the user is working in React and the request smells like
"fetch data," "fix `useEffect`," or "keep the UI in sync with remote state."

## Core Model

Classify the code before changing it:

1. Derived render data
   - If a value comes from existing props or state, calculate it during render.
   - Do not store filtered lists, totals, labels, or derived objects in state just to keep them synchronized.
2. Event-driven work
   - If the request should happen because the user clicked, submitted, liked, bought, or retried, do it in the handler.
   - Do not flip a state flag and wait for an Effect to perform the real action.
3. External subscriptions
   - If React needs to subscribe to browser or library state that changes outside React, use `useSyncExternalStore` or the library's subscription API.
4. Synchronized remote reads
   - Fetch in an Effect only when the component should stay synchronized with remote data for the current visible inputs and no better abstraction is available.

Most unnecessary Effects are compensating for logic React already models better
with rendering, keys, and event handlers.

## Common Rewrites

### 1. Derive during render instead of syncing with state

Bad:

```tsx
const [visibleTodos, setVisibleTodos] = useState<Todo[]>([])

useEffect(() => {
  setVisibleTodos(getVisibleTodos(todos, filter))
}, [todos, filter])
```

Better:

```tsx
const visibleTodos = getVisibleTodos(todos, filter)
```

If `getVisibleTodos` is expensive and the component re-renders for unrelated
reasons, cache it with `useMemo`.

### 2. Keep writes in event handlers

Bad:

```tsx
const [jsonToSubmit, setJsonToSubmit] = useState<FormData | null>(null)

useEffect(() => {
  if (jsonToSubmit) {
    post("/api/register", jsonToSubmit)
  }
}, [jsonToSubmit])
```

Better:

```tsx
function handleSubmit(e: FormEvent) {
  e.preventDefault()
  post("/api/register", { firstName, lastName })
}
```

### 3. Reset with `key` when identity changes

If the UI should behave like a fresh instance for each entity, use React's
remount semantics instead of resetting local state in an Effect.

Bad:

```tsx
useEffect(() => {
  setComment("")
}, [userId])
```

Better:

```tsx
return <ProfileForm key={userId} userId={userId} />
```

### 4. Lift shared data up

Bad:

```tsx
function Child({ onFetched }) {
  const data = useSomeAPI()

  useEffect(() => {
    if (data) onFetched(data)
  }, [data, onFetched])
}
```

Better:

```tsx
function Parent() {
  const data = useSomeAPI()
  return <Child data={data} />
}
```

### 5. Use `useSyncExternalStore` for subscriptions

Bad:

```tsx
function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(true)

  useEffect(() => {
    const update = () => setIsOnline(navigator.onLine)
    window.addEventListener("online", update)
    window.addEventListener("offline", update)
    return () => {
      window.removeEventListener("online", update)
      window.removeEventListener("offline", update)
    }
  }, [])

  return isOnline
}
```

Better:

```tsx
function subscribe(callback: () => void) {
  window.addEventListener("online", callback)
  window.addEventListener("offline", callback)
  return () => {
    window.removeEventListener("online", callback)
    window.removeEventListener("offline", callback)
  }
}

function useOnlineStatus() {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  )
}
```

## When an Effect Fetch Is Correct

A read belongs in an Effect when the UI should stay synchronized with the remote
resource for the current query, page, filters, route params, or other visible
inputs, regardless of whether those inputs changed because of typing, browser
navigation, or restored state.

That means:

- GET-like reads may live in an Effect.
- User-triggered writes still belong in handlers or mutation APIs.
- A single component visibility change can justify the Effect.

## Safe Raw Fetch Pattern

If there is no framework loader or query library in play, use a fetch pattern
that prevents stale responses from winning:

```tsx
function useData(url: string) {
  const [data, setData] = useState<unknown>(null)
  const [error, setError] = useState<Error | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    let ignore = false

    setIsLoading(true)
    setError(null)

    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`)
        }
        return response.json()
      })
      .then((json) => {
        if (!ignore) {
          setData(json)
        }
      })
      .catch((err) => {
        if (!ignore && err.name !== "AbortError") {
          setError(err)
        }
      })
      .finally(() => {
        if (!ignore) {
          setIsLoading(false)
        }
      })

    return () => {
      ignore = true
      controller.abort()
    }
  }, [url])

  return { data, error, isLoading }
}
```

Key points:

- The cleanup prevents older requests from overwriting newer results.
- `AbortController` cancels work eagerly when supported.
- The hook exposes explicit loading and error state.
- Repeated patterns should live in custom hooks, not inline Effects everywhere.

## When to Use TanStack Query Instead

Move to the `tanstack-query` skill when the request needs more than a one-off
Effect:

- shared cached data across screens or components
- deduplication of concurrent requests
- invalidation after writes
- stale-time and refetch policies
- pagination, infinite scroll, or prefetching
- optimistic updates
- `useQuery`, `useSuspenseQuery`, `useMutation`, or `queryClient`

Read:

- `/Users/josiah/Dev/yaro/.agents/skills/tanstack-query/SKILL.md`

For this repo specifically, the TanStack Query provider and router context
already exist here:

- `/Users/josiah/Dev/yaro/src/main.tsx`
- `/Users/josiah/Dev/yaro/src/router.tsx`

## "No Direct useEffect" Environments

Some teams ban direct `useEffect` usage and allow only a narrowly named mount
wrapper such as `useMountEffect` for one-time external synchronization. Treat
that as a forcing function for better component boundaries, not as permission to
hide ordinary fetch logic behind another wrapper.

Use that pattern only when the requirement is genuinely:

- setup on mount
- cleanup on unmount
- synchronization with an external system

Do not use it for:

- derived state
- resetting local state from props
- event-driven writes
- general query caching
