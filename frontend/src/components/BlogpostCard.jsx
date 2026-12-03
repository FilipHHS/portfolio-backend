import { Link } from 'react-router'

// onEdit/onDelete geeft de pagina alleen mee als de gebruiker mag beheren
export default function BlogpostCard({ blogpost, onEdit, onDelete, busy }) {
  return (
    <article>
      <h2>{blogpost.titel}</h2>
      <p>{new Date(blogpost.publicatiedatum).toLocaleDateString('nl-NL')}</p>
      <Link to={`/blog/${blogpost.id}`}>Lees blogpost</Link>
      {onEdit && (
        <p>
          <button type="button" onClick={onEdit} disabled={busy}>Wijzigen</button>{' '}
          <button type="button" onClick={onDelete} disabled={busy}>Verwijderen</button>
        </p>
      )}
    </article>
  )
}
