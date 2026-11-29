import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <main className="page">
      <p>Cette page n’existe pas (encore).</p>
      <p>
        <Link to="/">← Vue d’ensemble</Link>
      </p>
    </main>
  )
}
