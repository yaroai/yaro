import { authClient } from '#/lib/auth-client'
import { Link } from '@tanstack/react-router'

export default function BetterAuthHeader() {
  const { data: session, isPending } = authClient.useSession()

  if (isPending) {
    return <div className="h-9 w-16 animate-pulse rounded bg-neutral-100" />
  }

  if (session?.user) {
    return (
      <button
        type="button"
        onClick={() => {
          void authClient.signOut()
        }}
        className="h-9 rounded-md border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
      >
        Sign out
      </button>
    )
  }

  return (
    <Link
      to="/sign-in"
      className="inline-flex h-9 items-center rounded-md border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-900 no-underline hover:bg-neutral-50"
    >
      Sign in
    </Link>
  )
}
