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

Bij het opstarten past de API zelf de openstaande migraties toe (`MigrateAsync` in `Program.cs`) en draait daarna `DbSeeder`. `dotnet ef database update` is dus optioneel.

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
| `GET /api/security/csrf` | Iedereen | 200 (`{ token }`, zet ook de antiforgery-cookie) |

Een schrijfverzoek zonder geldige aanmelding geeft **401**. Een aangemelde gebruiker zonder Editor- of Admin-rol geeft **403**.

De DTO's voor aanmaken en wijzigen hebben validatie-attributen (`[Required]`, `[StringLength]`, `[Url]`, `[EmailAddress]`). Bij ongeldige invoer geeft `[ApiController]` automatisch een **400** met een `errors`-object. De frontend toont die fouten in het formulier.

---

## 8. Cookies en CSRF

| Instelling | Hoe het nu is ingesteld |
| --- | --- |
| **Secure** | In `ConfigureApplicationCookie`: `CookieSecurePolicy.Always` buiten Development, `SameAsRequest` in Development. Op Azure gaat de cookie dus alleen over HTTPS. |
| **SameSite** | `Lax`. Frontend en API draaien op dezelfde origin (Vite-proxy lokaal, Nginx in Docker en Azure), dus `Lax` is genoeg en er is geen CORS nodig. |
| **HttpOnly** | Aan: JavaScript kan de cookie niet lezen of stelen via XSS. |
| **Antiforgery-token** | `AddAntiforgery` met header `X-CSRF-TOKEN`, en `AutoValidateAntiforgeryTokenAttribute` als globaal filter op alle POST-, PUT- en DELETE-routes. `client.js` haalt vóór elke schrijfactie een token op via `GET /api/security/csrf` en stuurt het mee als header. Zonder geldig token geeft de API **400**. Een integratietest controleert dit. |
| **Forwarded headers** | `UseForwardedHeaders` neemt `X-Forwarded-Proto` en `X-Forwarded-For` van de proxy over, zodat de API achter Nginx en Azure weet dat het oorspronkelijke verzoek via HTTPS kwam. |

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

---

## 10. Opdracht 6: Docker en deployment naar Azure

De applicatie draait live op **https://web.thankfulsand-572a9579.belgiumcentral.azurecontainerapps.io**.

### Stap 1: beveiliging voor productie

- CSRF-bescherming met een antiforgery-token, veilige cookie-instellingen en forwarded headers (zie sectie 8).
- Een extra integratietest bewijst dat een schrijfverzoek zonder CSRF-token wordt geweigerd.

### Stap 2: Docker lokaal met Docker Compose

De hele applicatie draait met één commando in drie containers:

| Service | Bestand | Taak |
| --- | --- | --- |
| `web` | `frontend/Dockerfile`, `frontend/nginx.conf` | Bouwt de React-app met Node en serveert `dist/` met Nginx op poort 80 (lokaal `8080`). Stuurt `/api/` door naar de API, met `X-Forwarded-For`, `X-Forwarded-Proto` en cookies. SPA-routing via `try_files $uri $uri/ /index.html`. |
| `api` | `Dockerfile` | Multi-stage build: publiceert met de .NET 10 SDK-image en draait op de kleinere ASP.NET-runtime-image op poort 8080. |
| `db` | `compose.yaml` | SQL Server 2022 met een healthcheck en een named volume `sqldata`, zodat data blijft bestaan. `api` start pas als `db` gezond is. |

Wachtwoorden staan in `.env`, dat in `.gitignore` staat. `.env.example` laat zien welke variabelen nodig zijn.

```bash
cp .env.example .env                    # en vul echte wachtwoorden in
docker compose up --build -d            # alles bouwen en starten
open http://localhost:8080
docker compose up -d --force-recreate   # containers opnieuw aanmaken: de data blijft staan
docker compose down                     # stoppen (met -v wis je ook de database)
```

De API past bij het opstarten zelf de migraties toe. Een lege database krijgt zo automatisch alle tabellen.

Het adres van de API in Nginx komt uit de omgevingsvariabele `API_URL`: `http://api:8080` in Docker Compose en `http://api` in Azure Container Apps. De Nginx-image vult die waarde in bij het opstarten.

### Stap 3: Azure inrichten

Alle onderdelen staan in de resource group `rg-portfolio`:

| Onderdeel | Naam | Toelichting |
| --- | --- | --- |
| Azure Container Registry | `portfolioacrfilip` | Bewaart de images van `api` en `web`. |
| Azure SQL Database | `sql-portfolio-filip` / `PortfolioDb` | Basic-tier. De firewall laat Azure-diensten en het IP-adres van de ontwikkelaar toe. |
| Container Apps-omgeving | `cae-portfolio` | Gedeeld netwerk voor de twee apps. |
| Container App `api` | `api` | Alleen intern bereikbaar. De connection string en seed-wachtwoorden zijn ingesteld als **secrets**. Schaalt naar 0 als hij niet gebruikt wordt. |
| Container App `web` | `web` | Publiek bereikbaar via HTTPS. Nginx stuurt `/api/` door naar `http://api`. |
| Managed identity | `id-github-portfolio` | Federated credential voor GitHub Actions (OIDC). Rollen: Contributor op `rg-portfolio` en AcrPush op de registry. |

Gemaakte keuzes:

- **Regio `belgiumcentral`:** het Azure for Students-abonnement staat `westeurope` niet toe. `belgiumcentral` is de dichtstbijzijnde toegestane regio.
- **SQL Basic in plaats van de gratis tier:** de gratis serverless database was in geen enkele toegestane regio beschikbaar. Basic kost ongeveer €4,50 per maand. Alles samen kost ongeveer €10 per maand.
- **Managed identity in plaats van een app-registratie:** een schoolaccount mag meestal geen app-registraties aanmaken in Entra ID. Een user-assigned managed identity met een federated credential werkt voor GitHub Actions op dezelfde manier.

### Stap 4: CI/CD met GitHub Actions

`.github/workflows/deploy.yml` draait bij elke push naar `main` (en met de hand via **Run workflow**):

1. **test:** `dotnet test PortfolioSolution.slnx`. Faalt een test, dan wordt er niet gedeployd.
2. **deploy:**
   - logt in bij Azure via **OIDC**, dus zonder opgeslagen wachtwoorden;
   - bouwt de images van `api` en `web` en pusht ze naar de registry, met de commit-hash als tag;
   - werkt beide Container Apps bij met `az containerapp update`.

De GitHub-repository heeft drie secrets: `AZURE_CLIENT_ID`, `AZURE_TENANT_ID` en `AZURE_SUBSCRIPTION_ID`. Dat zijn alleen ID's, geen wachtwoorden.

GitHub zet tegenwoordig in het OIDC-token een *subject* met ID's: `repo:FilipHHS@243090347/portfolio-backend@1405650761:ref:refs/heads/main`. De federated credential in Azure gebruikt precies dit subject. Alleen de branch `main` van deze repository mag dus deployen.

### Getest

| Test | Lokaal (Compose) | Azure |
| --- | --- | --- |
| Frontend en SPA-routes | 200 | 200 |
| `GET /api/projects` | 200 | 200 |
| Inloggen als admin | 200, cookie `HttpOnly`, `SameSite=Lax`, `Secure` | 200, idem |
| Project aanmaken met CSRF-token | 201 | 201 |
| Project aanmaken zonder CSRF-token | 400 | 400 |
| Data na `--force-recreate` | blijft bewaard | n.v.t. |
| GitHub Actions-run | n.v.t. | test en deploy geslaagd. Azure draait het image met de commit-hash van de laatste push |
