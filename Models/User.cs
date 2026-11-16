using Microsoft.AspNetCore.Identity;

namespace PortfolioBackend.Models;

public class User : IdentityUser
{
    // IdentityUser bevat standaard al Id, UserName, Email, PasswordHash, etc.
    // Je kunt hier eventueel later extra velden aan toevoegen, zoals VolledigeNaam.
}