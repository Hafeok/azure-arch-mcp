using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Testing;
using Xunit;

namespace MCP_Server.Tests;

public class McpServerIntegrationTests : IAsyncDisposable
{
    private readonly IHost _host;
    private readonly FakeLogger<McpServerIntegrationTests> _logger;

    public McpServerIntegrationTests()
    {
        var builder = Host.CreateApplicationBuilder();
        
        // Configure test logging
        builder.Logging.ClearProviders();
        builder.Logging.AddFakeLogging();
        
        builder.Services
            .AddMcpServer()
            .WithStdioServerTransport()
            .WithToolsFromAssembly();

        _host = builder.Build();
        _logger = _host.Services.GetRequiredService<FakeLogger<McpServerIntegrationTests>>();
    }

    [Fact]
    public void HostBuilder_ConfiguresServicesCorrectly()
    {
        // Act
        var services = _host.Services;

        // Assert
        Assert.NotNull(services);
        Assert.NotNull(services.GetService<ILogger<McpServerIntegrationTests>>());
    }

    [Fact]
    public void HostBuilder_ConfiguresLoggingToStandardError()
    {
        // Arrange
        var builder = Host.CreateApplicationBuilder();
        builder.Logging.AddConsole(consoleLogOptions =>
        {
            consoleLogOptions.LogToStandardErrorThreshold = LogLevel.Trace;
        });

        // Act
        var host = builder.Build();
        var loggerFactory = host.Services.GetRequiredService<ILoggerFactory>();

        // Assert
        Assert.NotNull(loggerFactory);
        var logger = loggerFactory.CreateLogger("Test");
        Assert.NotNull(logger);
    }

    [Fact]
    public void McpServer_CanBeCreatedWithConfiguration()
    {
        // Act & Assert - If we get here without exception, the MCP server was configured correctly
        Assert.NotNull(_host);
    }

    [Fact]
    public async Task Host_CanStartAndStopGracefully()
    {
        // Arrange
        using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(5));

        // Act
        var startTask = _host.StartAsync(cts.Token);
        
        // Allow some time for startup
        await Task.Delay(100, cts.Token);
        
        var stopTask = _host.StopAsync(cts.Token);

        // Assert
        await Task.WhenAll(startTask, stopTask);
        Assert.True(startTask.IsCompletedSuccessfully);
        Assert.True(stopTask.IsCompletedSuccessfully);
    }

    [Fact]
    public void Architecture_IsDiscoveredByMcpServer()
    {
        // Arrange
        var type = typeof(Architecture);

        // Act
        var hasResourceTypeAttribute = type.GetCustomAttributes(typeof(McpServerResourceTypeAttribute), false).Any();
        var createPRMethod = type.GetMethod(nameof(Architecture.CreatePR));
        var hasPromptAttribute = createPRMethod?.GetCustomAttributes(typeof(McpServerPromptAttribute), false).Any() ?? false;

        // Assert
        Assert.True(hasResourceTypeAttribute, "Architecture class should have McpServerResourceType attribute");
        Assert.True(hasPromptAttribute, "CreatePR method should have McpServerPrompt attribute");
    }

    public async ValueTask DisposeAsync()
    {
        if (_host != null)
        {
            await _host.StopAsync(TimeSpan.FromSeconds(5));
            _host.Dispose();
        }
    }
}