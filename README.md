# Portfolio Backend API

REST API voor mijn portfolio website, gebouwd met **.NET 10**, **Entity Framework Core**, **ASP.NET Core Identity** en **SQL Server**.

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

---

## 2. Vereisten en database starten

**Vereisten:** [.NET 10 SDK](https://dotnet.microsoft.com/download), [Docker Desktop](https://www.docker.com/products/docker-desktop/) en de EF Core CLI-tool:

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

De seed-wachtwoorden moeten voldoen aan de Identity-wachtwoordeisen (standaard: minimaal 6 tekens, met hoofdletter, kleine letter, cijfer en speciaal teken, tenzij dit in het project is aangepast).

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

## 5. Gebruikers en rollen

Er zijn drie rollen: **Gast**, **Editor** en **Admin**.

- **Gewone gebruiker (Gast):** registreer via `POST /api/auth/register` met `{"email": "...", "password": "..."}`. Publieke registratie geeft altijd uitsluitend de rol **Gast**.
- **Editor en Admin:** bij het opstarten maakt `DbSeeder` de rollen `Gast`, `Editor` en `Admin` aan, plus de lokale testaccounts `editor@portfolio.nl` en `admin@portfolio.nl`. De wachtwoorden komen uit de user secrets.
- **Inloggen:** `POST /api/auth/login` geeft een authenticatiecookie terug (`Set-Cookie`). Na een rolwijziging moet de gebruiker opnieuw inloggen.

---

## 6. Endpoints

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

Een schrijfverzoek zonder geldige aanmelding geeft **401**. Een aangemelde gebruiker zonder Editor- of Admin-rol geeft **403**.

---

## 7. Tests uitvoeren

Vanuit de root van de solution:

```bash
dotnet test PortfolioSolution.slnx
```

De integratietests in `PortfolioBackend.Tests` gebruiken `CustomWebApplicationFactory` met een geïsoleerde **EF Core InMemory-database**. Docker hoeft niet te draaien en de echte SQL Server-database blijft onaangetast.