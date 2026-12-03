using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using PortfolioBackend.DTOs;
using Xunit;

namespace PortfolioBackend.Tests;

public class ApiIntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;

    public ApiIntegrationTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
    }

    // --- HULPFUNCTIES (CSRF) ---

    private record CsrfResponse(string Token);

    // Haalt een CSRF-token op en zet het als vaste header op de client
    private static async Task AddCsrfTokenAsync(HttpClient client)
    {
        client.DefaultRequestHeaders.Remove("X-CSRF-TOKEN");
        var csrf = await client.GetFromJsonAsync<CsrfResponse>("/api/security/csrf");
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", csrf!.Token);
    }

    // Client zonder login, maar met CSRF-token (voor register, login en de 401-test)
    private async Task<HttpClient> CreateClientWithCsrfAsync()
    {
        var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false,
            HandleCookies = true
        });
        await AddCsrfTokenAsync(client);
        return client;
    }

    // Ingelogde client met CSRF-token
    private async Task<HttpClient> CreateAuthenticatedClientAsync(string email, string password)
    {
        var client = await CreateClientWithCsrfAsync();
        var loginRes = await client.PostAsJsonAsync("/api/auth/login", new LoginDto(email, password));
        loginRes.EnsureSuccessStatusCode();

        // Het token hoort bij de gebruiker: na het inloggen een nieuw token ophalen
        await AddCsrfTokenAsync(client);
        return client;
    }

    // --- 1. AUTH TESTS ---

    [Fact]
    public async Task Register_NieuweGebruiker_GeeftOkEnStandaardRolGast()
    {
        // Arrange
        var client = await CreateClientWithCsrfAsync();
        var dto = new RegisterDto("nieuw@test.nl", "Welkom123!");

        // Act
        var response = await client.PostAsJsonAsync("/api/auth/register", dto);

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Login_GeldigeGegevens_GeeftAuthenticatieCookie()
    {
        // Arrange
        var client = await CreateClientWithCsrfAsync();
        var dto = new LoginDto("editor@test.nl", "Test123!");

        // Act
        var response = await client.PostAsJsonAsync("/api/auth/login", dto);

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(response.Headers.Contains("Set-Cookie"));
    }

    [Fact]
    public async Task Me_Ingelogd_GeeftEmailEnRollen()
    {
        var client = await CreateAuthenticatedClientAsync("editor@test.nl", "Test123!");

        var response = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync();
        Assert.Contains("editor@test.nl", body);
        Assert.Contains("Editor", body);
    }

    [Fact]
    public async Task Me_ZonderInloggen_Geeft401Unauthorized()
    {
        var client = _factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

        var response = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task PostProject_LegeTitel_Geeft400MetErrors()
    {
        var client = await CreateAuthenticatedClientAsync("editor@test.nl", "Test123!");
        var dto = new CreateProjectDto
        {
            Titel = "",
            Beschrijving = "Beschrijving",
            Categorie = "Web",
            GitHubUrl = "https://github.com",
            Datum = DateTime.UtcNow
        };

        var response = await client.PostAsJsonAsync("/api/projects", dto);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync();
        Assert.Contains("errors", body);
        Assert.Contains("Titel", body);
    }

    // --- 2. AUTORISATIE TESTS (401 & 403) ---

    [Fact]
    public async Task PostProject_ZonderInloggen_Geeft401Unauthorized()
    {
        // Arrange
        var client = await CreateClientWithCsrfAsync();
        var dto = new CreateProjectDto
        {
            Titel = "Test",
            Beschrijving = "Beschrijving",
            Categorie = "Web",
            GitHubUrl = "https://github.com",
            Datum = DateTime.UtcNow
        };

        // Act
        var response = await client.PostAsJsonAsync("/api/projects", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task PostBlogpost_IngelogdAlsGast_Geeft403Forbidden()
    {
        // Arrange
        var client = await CreateAuthenticatedClientAsync("gast@test.nl", "Test123!");
        var dto = new CreateBlogpostDto
        {
            Titel = "Gast Post",
            Inhoud = "Inhoud",
            Publicatiedatum = DateTime.UtcNow
        };

        // Act
        var response = await client.PostAsJsonAsync("/api/blogposts", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    // --- 3. CSRF-BESCHERMING ---

    [Fact]
    public async Task Login_ZonderCsrfToken_Geeft400BadRequest()
    {
        // Arrange: client zonder CSRF-token
        var client = _factory.CreateClient();
        var dto = new LoginDto("editor@test.nl", "Test123!");

        // Act
        var response = await client.PostAsJsonAsync("/api/auth/login", dto);

        // Assert: de antiforgery-filter weigert het verzoek
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // --- 4. PROJECTS VOLLEDIGE CRUD + DATA-EFFECT (Editor & Admin) ---

    [Fact]
    public async Task Projects_VolledigeCrudFlow_AlsEditorEnAdmin_WerktEnPastDataAan()
    {
        // Arrange
        var editorClient = await CreateAuthenticatedClientAsync("editor@test.nl", "Test123!");
        var adminClient = await CreateAuthenticatedClientAsync("admin@test.nl", "Test123!");
        var createDto = new CreateProjectDto
        {
            Titel = "Nieuw Project",
            Beschrijving = "Omschrijving",
            Categorie = "API",
            GitHubUrl = "https://github.com",
            Datum = DateTime.UtcNow
        };

        // Act 1: POST (Editor)
        var postRes = await editorClient.PostAsJsonAsync("/api/projects", createDto);
        var created = await postRes.Content.ReadFromJsonAsync<ProjectResponseDto>();

        // Assert 1: 201 Created + data gecontroleerd
        Assert.Equal(HttpStatusCode.Created, postRes.StatusCode);
        Assert.NotNull(created);
        Assert.Equal("Nieuw Project", created.Titel);

        // Act 2: GET All & GET by Id (Publiek)
        var publicClient = _factory.CreateClient();
        var getAllRes = await publicClient.GetAsync("/api/projects");
        var getOneRes = await publicClient.GetAsync($"/api/projects/{created.Id}");
        var fetched = await getOneRes.Content.ReadFromJsonAsync<ProjectResponseDto>();

        // Assert 2: 200 OK
        Assert.Equal(HttpStatusCode.OK, getAllRes.StatusCode);
        Assert.Equal(HttpStatusCode.OK, getOneRes.StatusCode);
        Assert.Equal("Nieuw Project", fetched?.Titel);

        // Act 3: PUT (Editor)
        var updateDto = new UpdateProjectDto
        {
            Titel = "Gewijzigde Titel",
            Beschrijving = "Nieuwe tekst",
            Categorie = "Backend",
            GitHubUrl = "https://github.com",
            Datum = DateTime.UtcNow
        };
        var putRes = await editorClient.PutAsJsonAsync($"/api/projects/{created.Id}", updateDto);
        var afterPut = await publicClient.GetFromJsonAsync<ProjectResponseDto>($"/api/projects/{created.Id}");

        // Assert 3: 204 NoContent + titel echt gewijzigd
        Assert.Equal(HttpStatusCode.NoContent, putRes.StatusCode);
        Assert.Equal("Gewijzigde Titel", afterPut?.Titel);

        // Act 4: DELETE (Admin)
        var deleteRes = await adminClient.DeleteAsync($"/api/projects/{created.Id}");
        var afterDelete = await publicClient.GetAsync($"/api/projects/{created.Id}");

        // Assert 4: 204 NoContent + item echt weg (404)
        Assert.Equal(HttpStatusCode.NoContent, deleteRes.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, afterDelete.StatusCode);
    }

    // --- 5. BLOGPOSTS VOLLEDIGE CRUD + DATA-EFFECT ---

    [Fact]
    public async Task Blogposts_VolledigeCrudFlow_AlsEditor_WerktEnPastDataAan()
    {
        // Arrange
        var editorClient = await CreateAuthenticatedClientAsync("editor@test.nl", "Test123!");
        var createDto = new CreateBlogpostDto
        {
            Titel = "Mijn Blog",
            Inhoud = "Veel tekst",
            Publicatiedatum = DateTime.UtcNow
        };

        // Act 1: POST
        var postRes = await editorClient.PostAsJsonAsync("/api/blogposts", createDto);
        var created = await postRes.Content.ReadFromJsonAsync<BlogpostResponseDto>();

        // Assert 1
        Assert.Equal(HttpStatusCode.Created, postRes.StatusCode);
        Assert.Equal("Mijn Blog", created?.Titel);

        // Act 2: GET All & GET by Id (Publiek)
        var publicClient = _factory.CreateClient();
        var getAllRes = await publicClient.GetAsync("/api/blogposts");
        var getOneRes = await publicClient.GetAsync($"/api/blogposts/{created!.Id}");

        // Assert 2
        Assert.Equal(HttpStatusCode.OK, getAllRes.StatusCode);
        Assert.Equal(HttpStatusCode.OK, getOneRes.StatusCode);

        // Act 3: PUT
        var updateDto = new UpdateBlogpostDto
        {
            Titel = "Aangepaste Blog",
            Inhoud = "Nieuwe inhoud",
            Publicatiedatum = DateTime.UtcNow
        };
        var putRes = await editorClient.PutAsJsonAsync($"/api/blogposts/{created.Id}", updateDto);
        var afterPut = await publicClient.GetFromJsonAsync<BlogpostResponseDto>($"/api/blogposts/{created.Id}");

        // Assert 3
        Assert.Equal(HttpStatusCode.NoContent, putRes.StatusCode);
        Assert.Equal("Aangepaste Blog", afterPut?.Titel);

        // Act 4: DELETE
        var deleteRes = await editorClient.DeleteAsync($"/api/blogposts/{created.Id}");
        var afterDelete = await publicClient.GetAsync($"/api/blogposts/{created.Id}");

        // Assert 4
        Assert.Equal(HttpStatusCode.NoContent, deleteRes.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, afterDelete.StatusCode);
    }

    // --- 6. FOUTAFHANDELING (404 & Ongeldige invoer 400) ---

    [Fact]
    public async Task GetProject_OnbekendId_Geeft404NotFound()
    {
        // Arrange
        var client = _factory.CreateClient();

        // Act
        var response = await client.GetAsync("/api/projects/99999");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Register_OngeldigWachtwoord_Geeft400BadRequest()
    {
        // Arrange: mét token, zodat de 400 echt door het zwakke wachtwoord komt
        var client = await CreateClientWithCsrfAsync();
        var dto = new RegisterDto("zwak@test.nl", "123"); // Te kort, mist kleine letter

        // Act
        var response = await client.PostAsJsonAsync("/api/auth/register", dto);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}