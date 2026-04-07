import { authClient } from '#/lib/auth-client'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

export const Route = createFileRoute('/sign-in')({
  component: SignInPage,
})

function SignInPage() {
  const navigate = useNavigate()
  const { data: session, isPending: sessionPending } = authClient.useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!sessionPending && session?.user) {
      void navigate({ to: '/' })
    }
  }, [session?.user, sessionPending, navigate])

  if (sessionPending || session?.user) {
    return (
      <main className="flex min-h-[calc(100vh-3.25rem)] items-center justify-center bg-white">
        <p className="text-sm text-neutral-500">Loading…</p>
      </main>
    )
  }

  return (
    <main className="flex min-h-[calc(100vh-3.25rem)] items-center justify-center bg-white px-4">
      <div className="w-full max-w-sm">
        <h1 className="mb-6 text-xl font-semibold text-neutral-900">Sign in</h1>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            setError(null)
            setBusy(true)
            void (async () => {
              try {
                const result = await authClient.signIn.email({
                  email,
                  password,
                })
                if (result.error) {
                  setError(result.error.message ?? 'Sign in failed')
                } else {
                  void navigate({ to: '/' })
                }
              } finally {
                setBusy(false)
              }
            })()
          }}
        >
          <label className="flex flex-col gap-1 text-sm text-neutral-700">
            Email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
              className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-neutral-700">
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
              className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
            />
          </label>
          {error ? (
            <p className="m-0 text-sm text-red-600" role="alert">
              {error}
            </p>
          ) : null}
          <div className="mt-2 flex items-center justify-between gap-3">
            <Link
              to="/"
              className="text-sm font-medium text-neutral-600 no-underline hover:text-neutral-900"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={busy}
              className="h-9 rounded-md border border-neutral-300 bg-neutral-900 px-4 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </div>
        </form>
      </div>
    </main>
  )
}
