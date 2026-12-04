import { Link, Route, Routes } from 'react-router'
import ProjectsPage from './pages/ProjectsPage.jsx'
import ProjectPage from './pages/ProjectPage.jsx'
import BlogpostsPage from './pages/BlogpostsPage.jsx'
import BlogpostPage from './pages/BlogpostPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import { useAuth } from './auth/AuthContext.jsx'

export default function App() {
  const { user, logout } = useAuth()

  return (
    <>
      <header>
        <h1>Portfolio</h1>
        <nav>
          <Link to="/projecten">Projecten</Link>
          <Link to="/blog">Blog</Link>
          {user ? (
            <>
              <span>{user.email} ({user.roles.join(', ')})</span>
              <button type="button" onClick={logout}>Uitloggen</button>
            </>
          ) : (
            <Link to="/login">Inloggen</Link>
          )}
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<ProjectsPage />} />
          <Route path="/projecten" element={<ProjectsPage />} />
          <Route path="/projecten/:id" element={<ProjectPage />} />
          <Route path="/blog" element={<BlogpostsPage />} />
          <Route path="/blog/:id" element={<BlogpostPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<p>Pagina niet gevonden.</p>} />
        </Routes>
      </main>

      <footer>
        <p>© {new Date().getFullYear()} Portfolio · Filip Wisniowski · versie 2</p>
      </footer>
    </>
  )
}
