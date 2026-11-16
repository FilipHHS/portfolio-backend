using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using PortfolioBackend.Data;
using PortfolioBackend.Models;

namespace PortfolioBackend.Tests;

public class CustomWebApplicationFactory : WebApplicationFactory<Program>
{
    private readonly string _dbName = "TestDb_" + Guid.NewGuid();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureServices(services =>
        {
            // Verwijder alle bestaande SQL Server DbContext-configuraties (EF Core 9/10)
            services.RemoveAll(typeof(DbContextOptions<AppDbContext>));
            services.RemoveAll(typeof(IDbContextOptionsConfiguration<AppDbContext>));

            // Registreer een schone, geïsoleerde InMemory database
            services.AddDbContext<AppDbContext>(options =>
                options.UseInMemoryDatabase(_dbName));

            // Zorg dat rollen en testaccounts klaarstaan voor de tests
            var sp = services.BuildServiceProvider();
            using var scope = sp.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
            var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();

            db.Database.EnsureCreated();

            string[] roles = ["Gast", "Editor", "Admin"];
            foreach (var role in roles)
            {
                if (!roleManager.RoleExistsAsync(role).Result)
                    roleManager.CreateAsync(new IdentityRole(role)).Wait();
            }

            CreateTestUser(userManager, "gast@test.nl", "Test123!", "Gast");
            CreateTestUser(userManager, "editor@test.nl", "Test123!", "Editor");
            CreateTestUser(userManager, "admin@test.nl", "Test123!", "Admin");
        });
    }

    private static void CreateTestUser(UserManager<User> userManager, string email, string password, string role)
    {
        if (userManager.FindByEmailAsync(email).Result != null) return;
        var user = new User { UserName = email, Email = email, EmailConfirmed = true };
        userManager.CreateAsync(user, password).Wait();
        userManager.AddToRoleAsync(user, role).Wait();
    }
}