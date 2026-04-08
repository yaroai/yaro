---
name: data-fetching
description: >
  Design and implement data fetching in frontend code, especially React. Use
  this skill whenever the user asks about API calls, loading and error states,
  removing `useEffect`-based fetching, choosing between render-time derivation,
  event handlers, custom hooks, framework loaders, or subscriptions to external
  stores. If the solution should use `@tanstack/react-query`, query keys,
  caching, retries, invalidation, pagination, optimistic updates, or background
  refetching, also consult the `tanstack-query` skill because it is the more
  specific specialization.
---

# Data Fetching

Treat "data fetching" as a classification problem before writing code. A lot of
bad fetch code starts by reaching for `useEffect` before deciding whether the
problem is actually derived state, an event-driven action, an external
subscription, or server-state synchronization.

## Start Here

Pick the first matching case:

| Situation | Preferred approach |
| --- | --- |
| A value can be calculated from props or state | Compute it during render. Use `useMemo` only for expensive pure work. |
| A network write happens because the user clicked or submitted | Run it in the event handler or mutation function. |
| The component subscribes to browser or third-party mutable state | Use `useSyncExternalStore` or the library's adapter. |
| Route or page data can be loaded by the framework | Prefer loaders, server functions, or server-rendered fetches. |
| Client-side server state needs caching, retries, invalidation, pagination, or optimistic updates | Read `/Users/josiah/Dev/yaro/.agents/skills/tanstack-query/SKILL.md`. |
| No better abstraction exists and the UI must stay synchronized with the network while visible | Use a custom Hook or a raw Effect with cleanup. |

## Rules

1. Derive, do not sync.
   - Avoid `useEffect(() => setX(derive(y)), [y])`.
   - Do not mirror props or state into more state just to transform data for rendering.
2. Events own writes.
   - POST, PUT, PATCH, and DELETE requests triggered by a user action belong in the handler or mutation call.
   - Never build `setFlag(true) -> useEffect(...) -> setFlag(false)` relays.
3. Effects are for synchronization, not bookkeeping.
   - Reads tied to visible params may use an Effect when there is no framework or query abstraction.
   - When you fetch in an Effect, handle stale responses with cleanup or cancellation.
4. Reset with identity, not dependency choreography.
   - If the UI should become a fresh instance when an ID changes, use a `key`.
   - Avoid resetting local state from prop changes inside an Effect unless there is no cleaner model.
5. Keep data flowing down.
   - Prefer parent or route-level fetching when multiple components need the same resource.
   - Do not fetch in a child and push the result to a parent in an Effect.

## Raw Effect Checklist

When an Effect is still the right tool:

- Model `loading`, `error`, and `data` explicitly.
- Use `AbortController` when possible, or ignore stale responses in cleanup.
- Depend only on stable request inputs.
- Reset dependent UI state deliberately when the request key changes.
- Extract repeated fetching logic into a custom Hook.

## TanStack Query Handoff

Escalate to `/Users/josiah/Dev/yaro/.agents/skills/tanstack-query/SKILL.md`
when the request includes any of:

- query caching or request deduplication
- background refetching or staleness policies
- query invalidation after mutations
- pagination or infinite scrolling
- optimistic updates
- `useQuery`, `useSuspenseQuery`, `useMutation`, `queryClient`, or query keys

This repository already has TanStack Query wired in. Reuse the existing setup
before inventing another client:

- `/Users/josiah/Dev/yaro/src/main.tsx`
- `/Users/josiah/Dev/yaro/src/router.tsx`
- `/Users/josiah/Dev/yaro/src/routes/__root.tsx`

## Reference

For React-specific guidance on removing unnecessary Effects and structuring
fetches, read:

- `references/react-data-fetching.md`
