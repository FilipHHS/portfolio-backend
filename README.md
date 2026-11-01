# Portfolio Backend API

Dit is de backend API voor mijn portfolio website, gebouwd met ASP.NET Core (.NET 10) en Entity Framework Core. De API slaat gegevens op in een Microsoft SQL Server database.

---

## 1. Wat doet dit project?
Met deze API kun je twee dingen beheren:
- **Projects**: Portfolio projecten (titel, beschrijving, categorie, GitHub link).
- **Blogposts**: Blogartikelen (titel, inhoud, auteur, publicatiedatum).

Elk onderdeel ondersteunt volledige CRUD-functionaliteit:
- **C**reate: Nieuw item toevoegen via `POST`
- **R**ead: Alles ophalen of per ID via `GET`
- **U**pdate: Gegevens aanpassen via `PUT`
- **D**elete: Verwijderen via `DELETE`

---

## 2. Hoe is de code opgebouwd? (Architectuur)
De applicatie werkt in lagen volgens het 'Separation of Concerns'-principe:

1. **Controllers**: Ontvangen het HTTP-verzoek van de gebruiker of frontend en sturen het juiste antwoord terug (bijv. 200 OK of 201 Created).
2. **Services**: Bevatten de logica en zetten inkomende DTO's om naar database-modellen.
3. **Data (DbContext)**: Verzorgt de communicatie met Microsoft SQL Server via Entity Framework Core.
4. **DTO's**: Zorgen dat de gebruiker geen ID hoeft mee te geven bij het aanmaken van een item.

---

## 3. Handleiding: Hoe start je dit project op?

### Vereisten
- .NET 10 SDK
- Docker Desktop

### Stappenplan


1. **Start de database (Docker):**
   ```bash
   docker run -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD=YourStrongPassw0rd -p 1433:1433 --name portfolio-sql -d 
   [mcr.microsoft.com/azure-sql-edge](https://mcr.microsoft.com/azure-sql-edge)
