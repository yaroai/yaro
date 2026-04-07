import { Link } from '@tanstack/react-router'
import BetterAuthHeader from '../integrations/better-auth/header-user.tsx'

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-neutral-200 bg-white px-4 py-3">
      <div className="mx-auto flex max-w-6xl items-center justify-between">
        <Link
          to="/"
          className="text-base font-semibold tracking-tight text-neutral-900 no-underline"
        >
          Yaro
        </Link>
        <BetterAuthHeader />
      </div>
    </header>
  )
}
