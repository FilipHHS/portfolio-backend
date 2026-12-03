using System.ComponentModel.DataAnnotations;

namespace PortfolioBackend.DTOs;

// Invoer voor POST en PUT (zonder Id, want de database bepaalt het Id)
public class CreateProjectDto
{
    [Required, StringLength(100, MinimumLength = 3)]
    public string Titel { get; set; } = string.Empty;
    [Required, StringLength(2000, MinimumLength = 10)]
    public string Beschrijving { get; set; } = string.Empty;
    [Required, StringLength(50, MinimumLength = 2)]
    public string Categorie { get; set; } = string.Empty;
    [Required, Url, StringLength(200)]
    public string GitHubUrl { get; set; } = string.Empty;
    public DateTime Datum { get; set; }
}

public class UpdateProjectDto
{
    [Required, StringLength(100, MinimumLength = 3)]
    public string Titel { get; set; } = string.Empty;
    [Required, StringLength(2000, MinimumLength = 10)]
    public string Beschrijving { get; set; } = string.Empty;
    [Required, StringLength(50, MinimumLength = 2)]
    public string Categorie { get; set; } = string.Empty;
    [Required, Url, StringLength(200)]
    public string GitHubUrl { get; set; } = string.Empty;
    public DateTime Datum { get; set; }
}

// Uitvoer voor GET (wel met Id)
public class ProjectResponseDto
{
    public int Id { get; set; }
    public string Titel { get; set; } = string.Empty;
    public string Beschrijving { get; set; } = string.Empty;
    public string Categorie { get; set; } = string.Empty;
    public string GitHubUrl { get; set; } = string.Empty;
    public DateTime Datum { get; set; }
}