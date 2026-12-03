# Schema: van React-component naar database

Hieronder volgen twee verzoeken door alle lagen van de applicatie: een **GET** (projecten ophalen, publiek) en een **schrijfactie** (project aanmaken, alleen Editor of Admin).

## 1. GET: projectenlijst ophalen

```mermaid
sequenceDiagram
    autonumber
    participant C as ProjectsPage.jsx
    participant A as api/projects.js
    participant CL as api/client.js
    participant V as Vite-proxy<br/>(localhost:5173)
    participant I as ASP.NET Core pipeline<br/>(Identity + autorisatie)
    participant CT as ProjectsController
    participant S as ProjectService
    participant DB as AppDbContext
    participant SQL as SQL Server

    C->>A: useEffect → getProjects(signal)
    A->>CL: apiRequest("/projects", { signal })
    CL->>V: fetch GET /api/projects<br/>(credentials: "include")
    V->>I: doorsturen naar localhost:5188/api/projects
    Note over I: UseAuthentication: Identity leest de cookie<br/>(geen cookie = anonieme gebruiker)<br/>UseAuthorization: GetAll heeft geen [Authorize],<br/>dus iedereen mag verder
    I->>CT: GetAll()
    CT->>S: GetAllAsync()
    S->>DB: _context.Projects (query → ResponseDto's)
    DB->>SQL: SELECT ... FROM Projects
    SQL-->>DB: rijen
    DB-->>S: Project-entiteiten
    S-->>CT: lijst van ProjectResponseDto
    CT-->>V: 200 OK + JSON
    V-->>CL: 200 OK + JSON
    CL-->>A: response.json()
    A-->>C: data
    Note over C: setItems(data)<br/>status = "success" of "empty"
```

## 2. Schrijfactie: nieuw project aanmaken (POST)

```mermaid
sequenceDiagram
    autonumber
    participant C as ProjectsPage.jsx<br/>+ ProjectForm.jsx
    participant A as api/projects.js
    participant CL as api/client.js
    participant V as Vite-proxy<br/>(localhost:5173)
    participant I as ASP.NET Core pipeline<br/>(Identity + autorisatie)
    participant CT as ProjectsController
    participant S as ProjectService
    participant DB as AppDbContext
    participant SQL as SQL Server

    Note over C: ProjectForm controleert de invoer<br/>(titel ≥ 3 tekens, velden ingevuld)
    C->>A: saveProject(data) → createProject(data)
    A->>CL: apiRequest("/projects", { method: "POST", body: data })
    CL->>V: fetch POST /api/projects<br/>JSON-body + login-cookie (credentials: "include")
    V->>I: doorsturen naar localhost:5188/api/projects
    Note over I: ① UseAuthentication: Identity herkent de cookie<br/>en vult HttpContext.User met e-mail en rollen
    Note over I: ② UseAuthorization: [Authorize(Policy = "CanManagePortfolio")]<br/>controleert RequireRole("Editor", "Admin")
    alt geen geldige cookie
        I-->>CL: 401 Unauthorized
    else ingelogd, maar rol Gast
        I-->>CL: 403 Forbidden
    else rol Editor of Admin
        Note over I: ③ [ApiController] valideert CreateProjectDto<br/>([Required], [StringLength], [Url]) → bij fout 400
        I->>CT: Create(dto)
        CT->>S: CreateAsync(dto)
        S->>DB: _context.Projects.Add(project)<br/>SaveChangesAsync()
        DB->>SQL: INSERT INTO Projects ...
        SQL-->>DB: nieuw Id
        DB-->>S: project met Id
        S-->>CT: ProjectResponseDto
        CT-->>CL: 201 Created + JSON
    end
    Note over CL: !response.ok → Error met nette tekst<br/>(401 / 403 / 400-validatiefouten) en error.status
    CL-->>C: resultaat of Error
    Note over C: succes: loadProjects() + "Project opgeslagen." (role="status")<br/>fout: setError(err.message) (role="alert")
```

## Waar gebeurt wat?

| Stap | Waar | Wat |
| --- | --- | --- |
| Cookie meesturen | `api/client.js` | `credentials: "include"`; door de Vite-proxy is het dezelfde origin, dus de browser stuurt de cookie mee. |
| **Cookie herkennen** | `app.UseAuthentication()` in `Program.cs` (Identity) | De cookie wordt gelezen en ontsleuteld, en `HttpContext.User` krijgt de claims (e-mail, rollen). |
| **Rol controleren** | `app.UseAuthorization()` + `[Authorize(Policy = "CanManagePortfolio")]` op `Create`, `Update` en `Delete` | De policy uit `Program.cs` eist de rol Editor of Admin. Niet ingelogd geeft 401, een verkeerde rol 403 (via `ConfigureApplicationCookie`). |
| Invoer valideren | `[ApiController]` + attributen in `DTOs/` | Ongeldige invoer geeft 400 met een `errors`-object, nog voordat de controller-actie draait. |
| Opslaan | `ProjectService` → `AppDbContext` | EF Core zet `Add` en `SaveChangesAsync` om in een `INSERT` op SQL Server. |
