import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getBlogpost } from '../api/blogposts.js'

export default function BlogpostPage() {
  const { id } = useParams()
  const [blogpost, setBlogpost] = useState(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    const controller = new AbortController()
    setStatus('loading')

    getBlogpost(id, controller.signal)
      .then((data) => {
        setBlogpost(data)
        setStatus('success')
      })
      .catch((error) => {
        if (error.name === 'AbortError') return
        setStatus(error.status === 404 ? 'notfound' : 'error')
      })

    // Breekt het oude verzoek af als je snel naar een ander id wisselt
    return () => controller.abort()
  }, [id])

  const terug = <Link to="/blog">← Terug naar blog</Link>

  if (status === 'loading') return <p role="status">Blogpost laden...</p>
  if (status === 'notfound') return <><p>Blogpost niet gevonden.</p>{terug}</>
  if (status === 'error') return <><p role="alert">Blogpost kon niet geladen worden.</p>{terug}</>

  return (
    <article>
      <h2>{blogpost.titel}</h2>
      <p>{new Date(blogpost.publicatiedatum).toLocaleDateString('nl-NL')}</p>
      <p>{blogpost.inhoud}</p>
      {terug}
    </article>
  )
}
