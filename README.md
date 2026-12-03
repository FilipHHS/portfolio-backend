# Portfolio API en React-frontend

Portfolio website met een REST API, gebouwd met **.NET 10**, **Entity Framework Core**, **ASP.NET Core Identity** en **SQL Server**, en een frontend in **React** (Vite + React Router) in de map `frontend/`.

De API beheert **Projects** en **Blogposts**. Alle `GET`-routes zijn publiek. Alleen aangemelde gebruikers met de rol **Editor** of **Admin** mogen gegevens aanmaken, wijzigen en verwijderen (`POST`, `PUT`, `DELETE`).

---

## 1. Architectuur

| Laag | Map | Taak |
| --- | --- | --- |
| Controllers | `Controllers/` | Ontvangen HTTP-verzoeken (`ProjectsController`, `BlogpostsController`, `AuthController`), controleren autorisatie en geven statuscodes terug. |
| Services | `Services/` | Bedrijfslogica en mapping tussen DTO's en entiteiten. |
| Data | `Data/` | `AppDbContext` (`IdentityDbContext<User>`) en `DbSeeder` voor rollen en lokale testaccounts. |
| Models & DTO's | `Models/`, `DTOs/` | Entiteiten (`Project`, `Blogpost`, `User`) en invoer-/uitvoerobjecten. |
| Migraties | `Migrations/` | EF Core code-first migraties, inclusief ASP.NET Core Identity. |
| Tests | `PortfolioBackend.Tests/` | Afzonderlijk xUnit-testproject in `PortfolioSolution.slnx`. |
| Frontend | `frontend/` | React-app. Pagina's in `src/pages/`, kaarten en formulieren in `src/components/`, ingelogde gebruiker in `src/auth/AuthContext.jsx`. Alle API-aanroepen staan in `src/api/`, via één functie `apiRequest` in `src/api/client.js`. |

`frontend/` is in `PortfolioBackend.csproj` uitgesloten, zodat `dotnet build` en `dotnet publish` de bestanden uit `node_modules` niet meenemen.

---

## 2. Vereisten en database starten

**Vereisten:** [.NET 10 SDK](https://dotnet.microsoft.com/download), [Node.js](https://nodejs.org/) (voor de frontend), [Docker Desktop](https://www.docker.com/products/docker-desktop/) en de EF Core CLI-tool:

```bash
dotnet tool install --global dotnet-ef
```

**SQL Server container aanmaken (eerste keer):**

```bash
docker run -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD=<WACHTWOORD> -p 1433:1433 --name portfolio-sql -d mcr.microsoft.com/azure-sql-edge
```

**Daarna de bestaande container starten:**

```bash
docker start portfolio-sql
```

---

## 3. User secrets en migraties

Zet geen wachtwoorden of connection strings in de repository. Stel ze lokaal in vanuit de map van het API-project:

```bash
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost,1433;Database=PortfolioDb;User Id=sa;Password=<WACHTWOORD>;TrustServerCertificate=True;"
dotnet user-secrets set "SeedUsers:EditorPassword" "<EDITOR_WACHTWOORD>"
dotnet user-secrets set "SeedUsers:AdminPassword" "<ADMIN_WACHTWOORD>"
```

De seed-wachtwoorden moeten voldoen aan de wachtwoordeisen uit `Program.cs`: minimaal 6 tekens, met minstens één cijfer en één kleine letter. Een hoofdletter of speciaal teken is niet verplicht.

Pas daarna de migraties toe, inclusief de Identity-tabellen:

```bash
dotnet ef database update
```

---

## 4. API starten

```bash
dotnet run --launch-profile http
```

- API: `http://localhost:5188`
- Swagger UI: `http://localhost:5188/swagger`

Bij het opstarten draait `DbSeeder`. Zorg dus dat de migraties al zijn toegepast voordat je de API voor het eerst start.

---

## 5. Frontend starten

Laat de API draaien (sectie 4) en start in een tweede terminal de React-app:

```bash
cd frontend
npm install
npm run dev
```

Open daarna `http://localhost:5173`. Een productiebuild maak je met `npm run build`.

### Koppeling via de Vite-proxy

In `frontend/vite.config.js` staat een proxy: elk verzoek naar `/api` stuurt de Vite-devserver door naar `http://localhost:5188`.

```
Browser → http://localhost:5173/api/projects → Vite-proxy → http://localhost:5188/api/projects
```

Voor de browser lijken frontend en API daardoor op hetzelfde adres (dezelfde origin) te staan. Dat heeft twee gevolgen:

- de login-cookie van Identity wordt automatisch meegestuurd (`apiRequest` gebruikt `credentials: "include"`);
- er is geen CORS-configuratie in de API nodig.

De cookie is `HttpOnly`, dus JavaScript kan hem niet lezen. Daarom vraagt `AuthContext` bij het opstarten via `GET /api/auth/me` wie er ingelogd is en met welke rol. Zo blijft de gebruiker ook na een paginaverversing ingelogd. Wachtwoorden en tokens worden nergens in de frontend of in `localStorage` bewaard.

In [`docs/schema.md`](docs/schema.md) staat een schema dat een GET en een schrijfactie volgt van component tot database, met de plekken waar Identity de cookie herkent en waar `CanManagePortfolio` de rol controleert.

---

## 6. Gebruikers en rollen

Er zijn drie rollen: **Gast**, **Editor** en **Admin**.

- **Gewone gebruiker (Gast):** registreer via `POST /api/auth/register` met `{"email": "...", "password": "..."}`. Publieke registratie geeft altijd uitsluitend de rol **Gast**.
- **Editor en Admin:** bij het opstarten maakt `DbSeeder` de rollen `Gast`, `Editor` en `Admin` aan, plus de lokale testaccounts `editor@portfolio.nl` en `admin@portfolio.nl`. De wachtwoorden komen uit de user secrets.
- **Inloggen:** `POST /api/auth/login` geeft een authenticatiecookie terug (`Set-Cookie`). Na een rolwijziging moet de gebruiker opnieuw inloggen.

---

## 7. Endpoints

| Route | Toegang | Resultaat |
| --- | --- | --- |
| `GET /api/Projects` en `GET /api/Projects/{id}` | Iedereen | 200, 404 |
| `POST /api/Projects` | Editor, Admin | 201, 400, 401, 403 |
| `PUT /api/Projects/{id}` | Editor, Admin | 204, 400, 401, 403, 404 |
| `DELETE /api/Projects/{id}` | Editor, Admin | 204, 401, 403, 404 |
| `GET /api/Blogposts` en `GET /api/Blogposts/{id}` | Iedereen | 200, 404 |
| `POST /api/Blogposts` | Editor, Admin | 201, 400, 401, 403 |
| `PUT /api/Blogposts/{id}` | Editor, Admin | 204, 400, 401, 403, 404 |
| `DELETE /api/Blogposts/{id}` | Editor, Admin | 204, 401, 403, 404 |
| `POST /api/auth/register` | Iedereen | 200 (rol Gast), 400 |
| `POST /api/auth/login` | Iedereen | 200 (Set-Cookie), 401 |
| `POST /api/auth/logout` | Iedereen | 200 |
| `GET /api/auth/me` | Ingelogd | 200 (`{ email, roles }`), 401 |

Een schrijfverzoek zonder geldige aanmelding geeft **401**. Een aangemelde gebruiker zonder Editor- of Admin-rol geeft **403**.

De DTO's voor aanmaken en wijzigen hebben validatie-attributen (`[Required]`, `[StringLength]`, `[Url]`, `[EmailAddress]`). Bij ongeldige invoer geeft `[ApiController]` automatisch een **400** met een `errors`-object. De frontend toont die fouten in het formulier.

---

## 8. Cookies en CSRF bij deployment

Lokaal draait alles via de Vite-proxy over HTTP op één origin. Bij een echte deployment hebben deze instellingen aandacht nodig:

| Instelling | Nu (lokaal) | Bij deployment |
| --- | --- | --- |
| **Secure** | Standaard `SameAsRequest`: over HTTP wordt de cookie zonder `Secure` gezet. | Alleen HTTPS gebruiken en in `ConfigureApplicationCookie` `options.Cookie.SecurePolicy = CookieSecurePolicy.Always` zetten, zodat de cookie nooit over HTTP gaat. |
| **SameSite** | Standaard `Lax`: de browser stuurt de cookie niet mee bij een POST, PUT of DELETE vanaf een andere site. | Draaien frontend en API op dezelfde origin (bijvoorbeeld de React-build in `wwwroot` of achter één reverse proxy), dan blijft `Lax` goed. Staan ze op verschillende domeinen, dan is `SameSite=None` met `Secure` nodig, plus CORS met `AllowCredentials`. Dan beschermt SameSite niet meer tegen CSRF. |
| **HttpOnly** | Aan (standaard bij Identity). | Aan laten: JavaScript kan de cookie dan niet stelen via XSS. |
| **Antiforgery-token** | Niet ingesteld. Lokaal beschermen `SameSite=Lax` en het feit dat de API JSON verwacht (een HTML-formulier van een andere site krijgt een 415) tegen CSRF. | Voeg `AddAntiforgery` toe met de header `X-XSRF-TOKEN`. De API zet het token in een leesbare cookie (`XSRF-TOKEN`), `client.js` stuurt het als header mee bij POST, PUT en DELETE, en de schrijfroutes valideren het token. Dit is zeker nodig als je `SameSite=None` gebruikt. |

---

## 9. Tests en build

Vanuit de root van de solution:

```bash
dotnet test PortfolioSolution.slnx
```

De integratietests in `PortfolioBackend.Tests` gebruiken `CustomWebApplicationFactory` met een geïsoleerde **EF Core InMemory-database**. Docker hoeft niet te draaien en de echte SQL Server-database blijft onaangetast.

De frontend controleer je met een productiebuild:

```bash
cd frontend
npm run build
```