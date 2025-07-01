using System.ComponentModel;
using Microsoft.Extensions.AI;
using Xunit;

namespace MCP_Server.Tests;

public class ArchitectureTests
{
    [Fact]
    public void CreatePR_ReturnsValidChatMessage()
    {
        // Arrange
        var testPromptPath = "./TestData/Prompts/Create-Pullrequest.md";
        Directory.CreateDirectory(Path.GetDirectoryName(testPromptPath)!);
        File.WriteAllText(testPromptPath, "Test PR content");

        // Act
        var result = Architecture.CreatePR();

        // Assert
        Assert.NotNull(result);
        Assert.Equal(ChatRole.User, result.Role);
        Assert.Contains("Test PR content", result.Text);
    }

    [Fact]
    public void CreatePR_ThrowsException_WhenPromptFileNotFound()
    {
        // Arrange
        var originalDirectory = Directory.GetCurrentDirectory();
        var tempDirectory = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString());
        Directory.CreateDirectory(tempDirectory);

        try
        {
            Directory.SetCurrentDirectory(tempDirectory);

            // Act & Assert
            Assert.Throws<FileNotFoundException>(() => Architecture.CreatePR());
        }
        finally
        {
            Directory.SetCurrentDirectory(originalDirectory);
            Directory.Delete(tempDirectory, true);
        }
    }

    [Fact]
    public void Architecture_HasCorrectMcpServerResourceTypeAttribute()
    {
        // Arrange
        var type = typeof(Architecture);

        // Act
        var attribute = type.GetCustomAttributes(typeof(McpServerResourceTypeAttribute), false).FirstOrDefault();

        // Assert
        Assert.NotNull(attribute);
        Assert.IsType<McpServerResourceTypeAttribute>(attribute);
    }

    [Fact]
    public void CreatePR_Method_HasCorrectAttributes()
    {
        // Arrange
        var method = typeof(Architecture).GetMethod(nameof(Architecture.CreatePR));

        // Act
        var promptAttribute = method?.GetCustomAttributes(typeof(McpServerPromptAttribute), false).FirstOrDefault();
        var descriptionAttribute = method?.GetCustomAttributes(typeof(DescriptionAttribute), false).FirstOrDefault();

        // Assert
        Assert.NotNull(method);
        Assert.NotNull(promptAttribute);
        Assert.NotNull(descriptionAttribute);
        Assert.IsType<McpServerPromptAttribute>(promptAttribute);
        Assert.IsType<DescriptionAttribute>(descriptionAttribute);
        Assert.Equal("Create a Azure DevOps PR", ((DescriptionAttribute)descriptionAttribute).Description);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("Simple PR content")]
    [InlineData("Multi-line\nPR content\nwith details")]
    public void CreatePR_HandlesVariousPromptContent(string content)
    {
        // Arrange
        var testPromptPath = "./TestData/Prompts/Create-Pullrequest.md";
        Directory.CreateDirectory(Path.GetDirectoryName(testPromptPath)!);
        File.WriteAllText(testPromptPath, content);

        // Act
        var result = Architecture.CreatePR();

        // Assert
        Assert.NotNull(result);
        Assert.Equal(ChatRole.User, result.Role);
        Assert.Equal(content, result.Text);
    }
}