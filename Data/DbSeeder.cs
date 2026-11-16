using Microsoft.AspNetCore.Identity;
using PortfolioBackend.Models;

namespace PortfolioBackend.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services, IConfiguration config)
    {
        using var scope = services.CreateScope();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();

        // 1. Maak de drie verplichte rollen aan als ze nog niet bestaan
        string[] roles = ["Gast", "Editor", "Admin"];
        foreach (var role in roles)
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                await roleManager.CreateAsync(new IdentityRole(role));
            }
        }

        // 2. Haal wachtwoorden veilig op uit configuratie/User Secrets (nooit hardcoded in GitHub!)
        var adminPassword = config["SeedUsers:AdminPassword"];
        var editorPassword = config["SeedUsers:EditorPassword"];

        if (!string.IsNullOrWhiteSpace(adminPassword))
        {
            await EnsureUserWithRole(userManager, "admin@portfolio.nl", adminPassword, "Admin");
        }

        if (!string.IsNullOrWhiteSpace(editorPassword))
        {
            await EnsureUserWithRole(userManager, "editor@portfolio.nl", editorPassword, "Editor");
        }
    }

    private static async Task EnsureUserWithRole(
        UserManager<User> userManager, string email, string password, string role)
    {
        var user = await userManager.FindByEmailAsync(email);
        if (user is null)
        {
            user = new User
            {
                UserName = email,
                Email = email,
                EmailConfirmed = true
            };
            var result = await userManager.CreateAsync(user, password);
            if (!result.Succeeded) return;
        }

        if (!await userManager.IsInRoleAsync(user, role))
        {
            await userManager.AddToRoleAsync(user, role);
        }
    }
}