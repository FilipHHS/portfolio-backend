using System.ComponentModel.DataAnnotations;

namespace PortfolioBackend.DTOs;

// Invoer voor POST
public class CreateBlogpostDto
{
    [Required, StringLength(100, MinimumLength = 3)]
    public string Titel { get; set; } = string.Empty;
    [Required, StringLength(10000, MinimumLength = 5)]
    public string Inhoud { get; set; } = string.Empty;
    public DateTime Publicatiedatum { get; set; }
}

// Invoer voor PUT
public class UpdateBlogpostDto
{
    [Required, StringLength(100, MinimumLength = 3)]
    public string Titel { get; set; } = string.Empty;
    [Required, StringLength(10000, MinimumLength = 5)]
    public string Inhoud { get; set; } = string.Empty;
    public DateTime Publicatiedatum { get; set; }
}

// Uitvoer voor GET
public class BlogpostResponseDto
{
    public int Id { get; set; }
    public string Titel { get; set; } = string.Empty;
    public string Inhoud { get; set; } = string.Empty;
    public DateTime Publicatiedatum { get; set; }
}