import { useState } from 'react'

const vandaag = () => new Date().toISOString().slice(0, 10)

export default function ProjectForm({ project, busy, onSave, onCancel }) {
  const [titel, setTitel] = useState(project?.titel ?? '')
  const [categorie, setCategorie] = useState(project?.categorie ?? '')
  const [gitHubUrl, setGitHubUrl] = useState(project?.gitHubUrl ?? '')
  const [beschrijving, setBeschrijving] = useState(project?.beschrijving ?? '')
  // type="date" wil yyyy-mm-dd, de API geeft een volledige datum-tijd
  const [datum, setDatum] = useState(project?.datum?.slice(0, 10) ?? vandaag())
  const [fout, setFout] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (titel.trim().length < 3) return setFout('De titel moet minimaal 3 tekens lang zijn.')
    if (!categorie.trim() || !gitHubUrl.trim() || !beschrijving.trim() || !datum) {
      return setFout('Vul alle velden in.')
    }
    setFout('')
    onSave({ titel, categorie, gitHubUrl, beschrijving, datum })
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>{project ? 'Project wijzigen' : 'Nieuw project'}</h3>
      <p>
        <label htmlFor="titel">Titel</label><br />
        <input id="titel" value={titel} onChange={(e) => setTitel(e.target.value)} />
      </p>
      <p>
        <label htmlFor="categorie">Categorie</label><br />
        <input id="categorie" value={categorie} onChange={(e) => setCategorie(e.target.value)} />
      </p>
      <p>
        <label htmlFor="gitHubUrl">GitHub-URL</label><br />
        <input id="gitHubUrl" type="url" value={gitHubUrl} onChange={(e) => setGitHubUrl(e.target.value)} />
      </p>
      <p>
        <label htmlFor="beschrijving">Beschrijving</label><br />
        <textarea id="beschrijving" rows="5" value={beschrijving} onChange={(e) => setBeschrijving(e.target.value)} />
      </p>
      <p>
        <label htmlFor="datum">Datum</label><br />
        <input id="datum" type="date" value={datum} onChange={(e) => setDatum(e.target.value)} />
      </p>
      {fout && <p role="alert">{fout}</p>}
      <button type="submit" disabled={busy}>Opslaan</button>{' '}
      <button type="button" onClick={onCancel}>Annuleren</button>
    </form>
  )
}
