import { useState } from 'react'

const vandaag = () => new Date().toISOString().slice(0, 10)

export default function BlogpostForm({ blogpost, busy, onSave, onCancel }) {
  const [titel, setTitel] = useState(blogpost?.titel ?? '')
  const [inhoud, setInhoud] = useState(blogpost?.inhoud ?? '')
  // type="date" wil yyyy-mm-dd, de API geeft een volledige datum-tijd
  const [publicatiedatum, setPublicatiedatum] = useState(blogpost?.publicatiedatum?.slice(0, 10) ?? vandaag())
  const [fout, setFout] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (titel.trim().length < 3) return setFout('De titel moet minimaal 3 tekens lang zijn.')
    if (!inhoud.trim() || !publicatiedatum) return setFout('Vul alle velden in.')
    setFout('')
    onSave({ titel, inhoud, publicatiedatum })
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>{blogpost ? 'Blogpost wijzigen' : 'Nieuwe blogpost'}</h3>
      <p>
        <label htmlFor="titel">Titel</label><br />
        <input id="titel" value={titel} onChange={(e) => setTitel(e.target.value)} />
      </p>
      <p>
        <label htmlFor="inhoud">Inhoud</label><br />
        <textarea id="inhoud" rows="8" value={inhoud} onChange={(e) => setInhoud(e.target.value)} />
      </p>
      <p>
        <label htmlFor="publicatiedatum">Publicatiedatum</label><br />
        <input id="publicatiedatum" type="date" value={publicatiedatum} onChange={(e) => setPublicatiedatum(e.target.value)} />
      </p>
      {fout && <p role="alert">{fout}</p>}
      <button type="submit" disabled={busy}>Opslaan</button>{' '}
      <button type="button" onClick={onCancel}>Annuleren</button>
    </form>
  )
}
