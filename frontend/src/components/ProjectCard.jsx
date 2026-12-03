import { Link } from 'react-router'

// onEdit/onDelete geeft de pagina alleen mee als de gebruiker mag beheren
export default function ProjectCard({ project, onEdit, onDelete, busy }) {
  return (
    <article>
      <h2>{project.titel}</h2>
      <p>{project.categorie}</p>
      <p>{project.beschrijving}</p>
      <Link to={`/projecten/${project.id}`}>Bekijk project</Link>
      {onEdit && (
        <p>
          <button type="button" onClick={onEdit} disabled={busy}>Wijzigen</button>{' '}
          <button type="button" onClick={onDelete} disabled={busy}>Verwijderen</button>
        </p>
      )}
    </article>
  )
}
