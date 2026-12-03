import { useEffect, useState } from 'react'
import { createProject, deleteProject, getProjects, updateProject } from '../api/projects.js'
import { useAuth } from '../auth/AuthContext.jsx'
import ProjectCard from '../components/ProjectCard.jsx'
import ProjectForm from '../components/ProjectForm.jsx'

export default function ProjectsPage() {
  const { canEdit } = useAuth()
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('loading')
  // undefined = formulier dicht, null = nieuw project, object = dat project wijzigen
  const [editing, setEditing] = useState(undefined)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function loadProjects(signal) {
    try {
      const data = await getProjects(signal)
      setItems(data)
      setStatus(data.length > 0 ? 'success' : 'empty')
    } catch (err) {
      if (err.name !== 'AbortError') setStatus('error')
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    loadProjects(controller.signal)
    return () => controller.abort()
  }, [])

  async function saveProject(data) {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (editing) await updateProject(editing.id, data)
      else await createProject(data)
      setEditing(undefined)
      await loadProjects()
      setMessage('Project opgeslagen.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function removeProject(project) {
    if (!window.confirm(`Project '${project.titel}' verwijderen?`)) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await deleteProject(project.id)
      await loadProjects()
      setMessage('Project verwijderd.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (status === 'loading') return <p role="status">Projecten laden...</p>
  if (status === 'error') return <p role="alert">Projecten konden niet geladen worden.</p>

  return (
    <section>
      <h2>Projecten</h2>

      {canEdit && (
        <button type="button" onClick={() => setEditing(null)} disabled={busy}>Nieuw project</button>
      )}
      <p role="status">{message}</p>
      <p role="alert">{error}</p>

      {canEdit && editing !== undefined && (
        <ProjectForm
          key={editing?.id ?? 'nieuw'}
          project={editing}
          busy={busy}
          onSave={saveProject}
          onCancel={() => setEditing(undefined)}
        />
      )}

      {status === 'empty' && <p>Er zijn nog geen projecten.</p>}
      {items.map((project) => (
        <ProjectCard
          key={project.id}
          project={project}
          busy={busy}
          onEdit={canEdit ? () => setEditing(project) : undefined}
          onDelete={canEdit ? () => removeProject(project) : undefined}
        />
      ))}
    </section>
  )
}
