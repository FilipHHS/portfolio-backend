using System.ComponentModel.DataAnnotations;

namespace PortfolioBackend.DTOs;

// Wachtwoordlengte/complexiteit controleert Identity zelf (zie Program.cs)
public record RegisterDto(
    [Required, EmailAddress] string Email,
    [Required] string Password);

public record LoginDto(
    [Required, EmailAddress] string Email,
    [Required] string Password);
