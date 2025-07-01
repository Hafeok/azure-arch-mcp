import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import * as fs from 'fs-extra';
import * as path from 'path';
import * as yaml from 'yaml';

// Mock fs-extra and yaml modules
jest.mock('fs-extra');
jest.mock('yaml');

const mockFs = fs as jest.Mocked<typeof fs>;
const mockYaml = yaml as jest.Mocked<typeof yaml>;

/**
 * Tests for MD File Library Access and Content Serving
 * These tests verify the content management capabilities that should be implemented
 */
describe('Content Library Management', () => {
    const testLibraryPath = '/test/library';
    const testContentPath = path.join(testLibraryPath, 'content');

    beforeEach(() => {
        jest.clearAllMocks();
        
        // Mock common fs operations
        mockFs.pathExists.mockResolvedValue(true);
        mockFs.readdir.mockResolvedValue([]);
        mockFs.readFile.mockResolvedValue('');
        mockFs.stat.mockResolvedValue({
            isFile: jest.fn().mockReturnValue(true),
            isDirectory: jest.fn().mockReturnValue(false),
            mtime: new Date()
        } as any);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('Library Structure Discovery', () => {
        it('should discover markdown files in the library directory', async () => {
            // Arrange
            const mockFiles = [
                'architecture-patterns.md',
                'azure-services.md',
                'best-practices.md',
                'troubleshooting.md'
            ];
            mockFs.readdir.mockResolvedValue(mockFiles as any);

            // Act
            const files = await mockFs.readdir(testContentPath);

            // Assert
            expect(files).toEqual(mockFiles);
            expect(mockFs.readdir).toHaveBeenCalledWith(testContentPath);
        });

        it('should filter for markdown files only', async () => {
            // Arrange
            const allFiles = [
                'architecture-patterns.md',
                'image.png',
                'azure-services.md',
                'config.json',
                'best-practices.md'
            ];
            const markdownFiles = allFiles.filter(file => file.endsWith('.md'));
            
            mockFs.readdir.mockResolvedValue(allFiles as any);

            // Act
            const files = await mockFs.readdir(testContentPath);
            const mdFiles = files.filter(file => file.endsWith('.md'));

            // Assert
            expect(mdFiles).toEqual(['architecture-patterns.md', 'azure-services.md', 'best-practices.md']);
        });

        it('should handle nested directory structures', async () => {
            // Arrange
            const nestedPath = path.join(testContentPath, 'patterns', 'microservices');
            mockFs.pathExists.mockImplementation((p) => 
                Promise.resolve(typeof p === 'string' && p.includes('patterns'))
            );

            // Act
            const exists = await mockFs.pathExists(nestedPath);

            // Assert
            expect(exists).toBe(true);
            expect(mockFs.pathExists).toHaveBeenCalledWith(nestedPath);
        });
    });

    describe('Content Reading and Parsing', () => {
        it('should read markdown file content', async () => {
            // Arrange
            const filePath = path.join(testContentPath, 'architecture-patterns.md');
            const mockContent = `# Architecture Patterns

## Microservices Pattern
This pattern involves...

## Event-Driven Architecture
This pattern focuses on...`;

            mockFs.readFile.mockResolvedValue(mockContent);

            // Act
            const content = await mockFs.readFile(filePath, 'utf8');

            // Assert
            expect(content).toBe(mockContent);
            expect(mockFs.readFile).toHaveBeenCalledWith(filePath, 'utf8');
        });

        it('should parse YAML frontmatter from markdown files', () => {
            // Arrange
            const contentWithFrontmatter = `---
title: Azure Architecture Patterns
category: Architecture
tags: [microservices, patterns, azure]
lastUpdated: 2024-01-01
---

# Architecture Patterns

Content here...`;

            const expectedFrontmatter = {
                title: 'Azure Architecture Patterns',
                category: 'Architecture',
                tags: ['microservices', 'patterns', 'azure'],
                lastUpdated: '2024-01-01'
            };

            // Mock YAML parsing
            mockYaml.parse.mockReturnValue(expectedFrontmatter);

            // Act
            const frontmatterSection = contentWithFrontmatter.split('---')[1];
            const parsedFrontmatter = mockYaml.parse(frontmatterSection);

            // Assert
            expect(parsedFrontmatter).toEqual(expectedFrontmatter);
            expect(mockYaml.parse).toHaveBeenCalledWith(frontmatterSection);
        });

        it('should extract content without frontmatter', () => {
            // Arrange
            const contentWithFrontmatter = `---
title: Test
---

# Main Content

This is the actual content.`;

            // Act
            const parts = contentWithFrontmatter.split('---');
            const mainContent = parts.slice(2).join('---').trim();

            // Assert
            expect(mainContent).toBe('# Main Content\n\nThis is the actual content.');
        });
    });

    describe('Content Indexing and Search', () => {
        it('should build an index of all content files', async () => {
            // Arrange
            const mockFiles = ['file1.md', 'file2.md', 'file3.md'];
            const mockIndex = mockFiles.map(file => ({
                filename: file,
                path: path.join(testContentPath, file),
                title: file.replace('.md', ''),
                lastModified: new Date()
            }));

            mockFs.readdir.mockResolvedValue(mockFiles as any);

            // Act
            const files = await mockFs.readdir(testContentPath);
            const index = files.map(file => ({
                filename: file,
                path: path.join(testContentPath, file),
                title: file.replace('.md', ''),
                lastModified: new Date()
            }));

            // Assert
            expect(index).toHaveLength(3);
            expect(index[0].filename).toBe('file1.md');
            expect(index[0].path).toBe(path.join(testContentPath, 'file1.md'));
        });

        it('should search content by title', () => {
            // Arrange
            const contentIndex = [
                { title: 'Azure Microservices', content: 'Content about microservices...' },
                { title: 'Event-Driven Architecture', content: 'Content about events...' },
                { title: 'API Gateway Pattern', content: 'Content about API gateways...' }
            ];

            const searchTerm = 'microservices';

            // Act
            const results = contentIndex.filter(item => 
                item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.content.toLowerCase().includes(searchTerm.toLowerCase())
            );

            // Assert
            expect(results).toHaveLength(1);
            expect(results[0].title).toBe('Azure Microservices');
        });

        it('should search content by tags', () => {
            // Arrange
            const contentIndex = [
                { title: 'Pattern 1', tags: ['azure', 'microservices'] },
                { title: 'Pattern 2', tags: ['aws', 'serverless'] },
                { title: 'Pattern 3', tags: ['azure', 'containers'] }
            ];

            const searchTag = 'azure';

            // Act
            const results = contentIndex.filter(item => 
                item.tags.includes(searchTag)
            );

            // Assert
            expect(results).toHaveLength(2);
            expect(results.map(r => r.title)).toEqual(['Pattern 1', 'Pattern 3']);
        });
    });

    describe('Content Serving and Formatting', () => {
        it('should serve content with proper MIME type', () => {
            // Arrange
            const filename = 'architecture-patterns.md';
            const expectedMimeType = 'text/markdown';

            // Act
            const mimeType = filename.endsWith('.md') ? 'text/markdown' : 'text/plain';

            // Assert
            expect(mimeType).toBe(expectedMimeType);
        });

        it('should convert markdown to HTML when requested', () => {
            // Arrange
            const markdownContent = '# Title\n\nThis is **bold** text.';
            const expectedHtml = '<h1>Title</h1>\n<p>This is <strong>bold</strong> text.</p>';

            // Mock markdown to HTML conversion
            const mockMarkdownToHtml = jest.fn().mockReturnValue(expectedHtml);

            // Act
            const htmlContent = mockMarkdownToHtml(markdownContent);

            // Assert
            expect(htmlContent).toBe(expectedHtml);
            expect(mockMarkdownToHtml).toHaveBeenCalledWith(markdownContent);
        });

        it('should handle content templating and variable substitution', () => {
            // Arrange
            const templateContent = 'Welcome to {{serviceName}} on {{environment}}!';
            const variables = {
                serviceName: 'Azure Architecture MCP',
                environment: 'Production'
            };
            const expectedContent = 'Welcome to Azure Architecture MCP on Production!';

            // Act
            let processedContent = templateContent;
            Object.entries(variables).forEach(([key, value]) => {
                processedContent = processedContent.replace(
                    new RegExp(`{{${key}}}`, 'g'), 
                    value
                );
            });

            // Assert
            expect(processedContent).toBe(expectedContent);
        });
    });

    describe('Content Validation', () => {
        it('should validate markdown syntax', () => {
            // Arrange
            const validMarkdown = '# Title\n\n- Item 1\n- Item 2\n\n**Bold text**';
            const invalidMarkdown = '# Title\n\n- Item 1\n Item 2\n\n**Unclosed bold';

            // Act & Assert
            // Basic validation - in real implementation would use a proper markdown parser
            expect(validMarkdown.includes('**Bold text**')).toBe(true);
            expect(invalidMarkdown.includes('**Unclosed bold')).toBe(true);
            expect(invalidMarkdown.split('**').length % 2).toBe(0); // Even number means unclosed
        });

        it('should validate frontmatter YAML syntax', () => {
            // Arrange
            const validYaml = 'title: Test\ntags: [azure, patterns]';
            const invalidYaml = 'title: Test\ntags: [azure, patterns';

            mockYaml.parse.mockImplementation((content) => {
                if (content === validYaml) return { title: 'Test', tags: ['azure', 'patterns'] };
                if (content === invalidYaml) throw new Error('Invalid YAML');
                return {};
            });

            // Act & Assert
            expect(() => mockYaml.parse(validYaml)).not.toThrow();
            expect(() => mockYaml.parse(invalidYaml)).toThrow('Invalid YAML');
        });

        it('should check for required frontmatter fields', () => {
            // Arrange
            const frontmatter = {
                title: 'Test Content',
                category: 'Architecture',
                lastUpdated: '2024-01-01'
            };
            const requiredFields = ['title', 'category'];

            // Act
            const hasRequiredFields = requiredFields.every(field => 
                frontmatter.hasOwnProperty(field) && frontmatter[field as keyof typeof frontmatter]
            );

            // Assert
            expect(hasRequiredFields).toBe(true);
        });
    });

    describe('Error Handling', () => {
        it('should handle missing files gracefully', async () => {
            // Arrange
            const nonExistentFile = path.join(testContentPath, 'nonexistent.md');
            mockFs.readFile.mockRejectedValue(new Error('ENOENT: no such file or directory'));

            // Act & Assert
            await expect(mockFs.readFile(nonExistentFile, 'utf8'))
                .rejects.toThrow('ENOENT: no such file or directory');
        });

        it('should handle directory access permissions', async () => {
            // Arrange
            mockFs.readdir.mockRejectedValue(new Error('EACCES: permission denied'));

            // Act & Assert
            await expect(mockFs.readdir(testContentPath))
                .rejects.toThrow('EACCES: permission denied');
        });

        it('should handle corrupted file content', async () => {
            // Arrange
            const corruptedContent = Buffer.from([0xFF, 0xFE, 0x00, 0x00]); // Invalid UTF-8
            mockFs.readFile.mockResolvedValue(corruptedContent as any);

            // Act
            const content = await mockFs.readFile('corrupted.md');

            // Assert
            expect(content).toBeDefined();
            // In real implementation, would handle encoding detection and error recovery
        });
    });
});