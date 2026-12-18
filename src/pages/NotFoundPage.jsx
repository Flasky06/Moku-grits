import { Link } from 'react-router-dom'
import Seo from '@/components/seo/Seo'
import Container from '@/components/ui/Container'

export default function NotFoundPage() {
  return (
    <Container className="py-24 text-center">
      <Seo title="Page not found" noindex />
      <p className="text-sm font-medium text-ink-subtle">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Page not found</h1>
      <Link to="/" className="mt-6 inline-block text-sm font-medium underline underline-offset-4">
        Back to home
      </Link>
    </Container>
  )
}
