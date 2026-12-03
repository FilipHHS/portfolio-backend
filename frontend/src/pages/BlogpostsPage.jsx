import { useEffect, useState } from 'react'
import { createBlogpost, deleteBlogpost, getBlogposts, updateBlogpost } from '../api/blogposts.js'
import { useAuth } from '../auth/AuthContext.jsx'
import BlogpostCard from '../components/BlogpostCard.jsx'
import BlogpostForm from '../components/BlogpostForm.jsx'

export default function BlogpostsPage() {
  const { canEdit } = useAuth()
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('loading')
  // undefined = formulier dicht, null = nieuwe blogpost, object = die blogpost wijzigen
  const [editing, setEditing] = useState(undefined)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function loadBlogposts(signal) {
    try {
      const data = await getBlogposts(signal)
      setItems(data)
      setStatus(data.length > 0 ? 'success' : 'empty')
    } catch (err) {
      if (err.name !== 'AbortError') setStatus('error')
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    loadBlogposts(controller.signal)
    return () => controller.abort()
  }, [])

  async function saveBlogpost(data) {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (editing) await updateBlogpost(editing.id, data)
      else await createBlogpost(data)
      setEditing(undefined)
      await loadBlogposts()
      setMessage('Blogpost opgeslagen.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function removeBlogpost(blogpost) {
    if (!window.confirm(`Blogpost '${blogpost.titel}' verwijderen?`)) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await deleteBlogpost(blogpost.id)
      await loadBlogposts()
      setMessage('Blogpost verwijderd.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (status === 'loading') return <p role="status">Blogposts laden...</p>
  if (status === 'error') return <p role="alert">Blogposts konden niet geladen worden.</p>

  return (
    <section>
      <h2>Blog</h2>

      {canEdit && (
        <button type="button" onClick={() => setEditing(null)} disabled={busy}>Nieuwe blogpost</button>
      )}
      <p role="status">{message}</p>
      <p role="alert">{error}</p>

      {canEdit && editing !== undefined && (
        <BlogpostForm
          key={editing?.id ?? 'nieuw'}
          blogpost={editing}
          busy={busy}
          onSave={saveBlogpost}
          onCancel={() => setEditing(undefined)}
        />
      )}

      {status === 'empty' && <p>Er zijn nog geen blogposts.</p>}
      {items.map((blogpost) => (
        <BlogpostCard
          key={blogpost.id}
          blogpost={blogpost}
          busy={busy}
          onEdit={canEdit ? () => setEditing(blogpost) : undefined}
          onDelete={canEdit ? () => removeBlogpost(blogpost) : undefined}
        />
      ))}
    </section>
  )
}
