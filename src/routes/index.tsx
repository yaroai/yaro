import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return <main className="min-h-[calc(100vh-3.25rem)] bg-white" />
}
