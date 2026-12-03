import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getProject } from '../api/projects.js'

export default function ProjectPage() {
  const { id } = useParams()
  const [project, setProject] = useState(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    const controller = new AbortController()
    setStatus('loading')

    getProject(id, controller.signal)
      .then((data) => {
        setProject(data)
        setStatus('success')
      })
      .catch((error) => {
        if (error.name === 'AbortError') return
        setStatus(error.status === 404 ? 'notfound' : 'error')
      })

    // Breekt het oude verzoek af als je snel naar een ander id wisselt
    return () => controller.abort()
  }, [id])

  const terug = <Link to="/projecten">← Terug naar projecten</Link>

  if (status === 'loading') return <p role="status">Project laden...</p>
  if (status === 'notfound') return <><p>Project niet gevonden.</p>{terug}</>
  if (status === 'error') return <><p role="alert">Project kon niet geladen worden.</p>{terug}</>

  return (
    <article>
      <h2>{project.titel}</h2>
      <p>Categorie: {project.categorie}</p>
      <p>Datum: {new Date(project.datum).toLocaleDateString('nl-NL')}</p>
      <p>{project.beschrijving}</p>
      <p>
        <a href={project.gitHubUrl} target="_blank" rel="noreferrer">Bekijk op GitHub</a>
      </p>
      {terug}
    </article>
  )
}
