/**
 * Markdown Library Manager
 * Handles Azure architecture documentation and templates
 */

import * as fs from 'fs-extra';
import * as path from 'path';
import * as yaml from 'yaml';
import matter from 'gray-matter';
import MarkdownIt from 'markdown-it';
import { ArchitectureMetadata } from '../types/azure-tools.js';

export interface MDDocument {
  path: string;
  metadata: ArchitectureMetadata;
  content: string;
  rawContent: string;
  category: string;
  subcategory?: string;
}

export interface SearchResult {
  document: MDDocument;
  score: number;
  matches: string[];
}

export class MDLibraryManager {
  private readonly libraryRoot: string;
  private readonly categories: string[];
  private documentIndex: Map<string, MDDocument> = new Map();
  private metadataIndex: Map<string, ArchitectureMetadata> = new Map();
  private markdownProcessor: MarkdownIt;

  constructor(projectRoot: string) {
    this.libraryRoot = path.join(projectRoot, 'azure-architectures');
    this.categories = [
      'compute',
      'storage', 
      'networking',
      'security',
      'monitoring',
      'integration',
      'data',
      'ai-ml'
    ];
    this.markdownProcessor = new MarkdownIt({
      html: true,
      linkify: true,
      typographer: true,
    });
  }

  /**
   * Initialize the library and build indexes
   */
  public async initialize(): Promise<void> {
    await this.ensureDirectoryStructure();
    await this.buildIndexes();
    console.log('MD Library initialized with', this.documentIndex.size, 'documents');
  }

  /**
   * Ensure all required directories exist
   */
  private async ensureDirectoryStructure(): Promise<void> {
    const directories = [
      this.libraryRoot,
      ...this.categories.map(cat => path.join(this.libraryRoot, cat)),
      path.join(this.libraryRoot, 'templates'),
      path.join(this.libraryRoot, 'examples'),
      path.join(this.libraryRoot, 'patterns'),
    ];

    for (const dir of directories) {
      await fs.ensureDir(dir);
    }
  }

  /**
   * Build document and metadata indexes
   */
  private async buildIndexes(): Promise<void> {
    this.documentIndex.clear();
    this.metadataIndex.clear();

    const mdFiles = await this.findMarkdownFiles(this.libraryRoot);
    
    for (const filePath of mdFiles) {
      try {
        const document = await this.loadDocument(filePath);
        if (document) {
          this.documentIndex.set(document.path, document);
          this.metadataIndex.set(document.path, document.metadata);
        }
      } catch (error) {
        console.warn(`Failed to load document ${filePath}:`, error);
      }
    }
  }

  /**
   * Find all markdown files in the library
   */
  private async findMarkdownFiles(directory: string): Promise<string[]> {
    const files: string[] = [];
    
    const entries = await fs.readdir(directory, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);
      
      if (entry.isDirectory()) {
        const subFiles = await this.findMarkdownFiles(fullPath);
        files.push(...subFiles);
      } else if (entry.isFile() && entry.name.endsWith('.md')) {
        files.push(fullPath);
      }
    }
    
    return files;
  }

  /**
   * Load and parse a markdown document
   */
  private async loadDocument(filePath: string): Promise<MDDocument | null> {
    try {
      const rawContent = await fs.readFile(filePath, 'utf-8');
      const parsed = matter(rawContent);
      
      // Validate required metadata fields
      const requiredFields = ['title', 'category', 'complexity', 'estimated_cost', 'last_updated', 'azure_services'];
      const missingFields = requiredFields.filter(field => !parsed.data[field]);
      
      if (missingFields.length > 0) {
        console.warn(`Document ${filePath} missing required metadata fields: ${missingFields.join(', ')}`);
        return null;
      }

      const relativePath = path.relative(this.libraryRoot, filePath);
      const category = this.extractCategory(relativePath);
      const subcategory = this.extractSubcategory(relativePath);

      const document: MDDocument = {
        path: relativePath,
        metadata: parsed.data as ArchitectureMetadata,
        content: this.markdownProcessor.render(parsed.content),
        rawContent: parsed.content,
        category: category,
        subcategory: subcategory,
      };

      return document;
    } catch (error) {
      console.error(`Error loading document ${filePath}:`, error);
      return null;
    }
  }

  /**
   * Extract category from file path
   */
  private extractCategory(relativePath: string): string {
    const pathParts = relativePath.split(path.sep);
    return pathParts[0] || 'uncategorized';
  }

  /**
   * Extract subcategory from file path
   */
  private extractSubcategory(relativePath: string): string | undefined {
    const pathParts = relativePath.split(path.sep);
    return pathParts.length > 2 ? pathParts[1] : undefined;
  }

  /**
   * Search documents by text content
   */
  public searchDocuments(query: string, category?: string): SearchResult[] {
    const results: SearchResult[] = [];
    const searchTerms = query.toLowerCase().split(/\s+/);

    for (const [path, document] of this.documentIndex) {
      if (category && document.category !== category) {
        continue;
      }

      const searchableText = `${document.metadata.title} ${document.rawContent} ${document.metadata.azure_services.join(' ')}`.toLowerCase();
      
      const matches: string[] = [];
      let score = 0;

      for (const term of searchTerms) {
        if (searchableText.includes(term)) {
          matches.push(term);
          score += 1;
          
          // Boost score for title matches
          if (document.metadata.title.toLowerCase().includes(term)) {
            score += 2;
          }
        }
      }

      if (matches.length > 0) {
        results.push({
          document,
          score: score / searchTerms.length,
          matches,
        });
      }
    }

    return results.sort((a, b) => b.score - a.score);
  }

  /**
   * Get document by path
   */
  public getDocument(relativePath: string): MDDocument | undefined {
    return this.documentIndex.get(relativePath);
  }

  /**
   * Get all documents in a category
   */
  public getDocumentsByCategory(category: string): MDDocument[] {
    return Array.from(this.documentIndex.values())
      .filter(doc => doc.category === category);
  }

  /**
   * Create a new document from template
   */
  public async createDocument(
    category: string,
    subcategory: string,
    name: string,
    metadata: ArchitectureMetadata,
    content: string
  ): Promise<string> {
    const fileName = `${category}-${subcategory}-${name}.md`;
    const filePath = path.join(this.libraryRoot, category, fileName);
    
    const frontmatter = yaml.stringify(metadata);
    const fullContent = `---\n${frontmatter}---\n\n${content}`;
    
    await fs.writeFile(filePath, fullContent, 'utf-8');
    
    // Update index
    const document = await this.loadDocument(filePath);
    if (document) {
      this.documentIndex.set(document.path, document);
      this.metadataIndex.set(document.path, document.metadata);
    }
    
    return path.relative(this.libraryRoot, filePath);
  }

  /**
   * Get library statistics
   */
  public getStats() {
    const stats = {
      totalDocuments: this.documentIndex.size,
      categories: {} as Record<string, number>,
      complexityLevels: {} as Record<string, number>,
    };

    for (const document of this.documentIndex.values()) {
      stats.categories[document.category] = (stats.categories[document.category] || 0) + 1;
      stats.complexityLevels[document.metadata.complexity] = (stats.complexityLevels[document.metadata.complexity] || 0) + 1;
    }

    return stats;
  }

  /**
   * Validate document metadata
   */
  public validateDocument(filePath: string): string[] {
    const document = this.documentIndex.get(filePath);
    if (!document) {
      return ['Document not found in index'];
    }

    const errors: string[] = [];
    const metadata = document.metadata;

    // Check required fields
    if (!metadata.title) errors.push('Missing title');
    if (!metadata.category) errors.push('Missing category');
    if (!metadata.complexity) errors.push('Missing complexity');
    if (!metadata.estimated_cost) errors.push('Missing estimated_cost');
    if (!metadata.last_updated) errors.push('Missing last_updated');
    if (!metadata.azure_services || metadata.azure_services.length === 0) {
      errors.push('Missing azure_services');
    }

    // Validate category
    if (metadata.category && !this.categories.includes(metadata.category)) {
      errors.push(`Invalid category: ${metadata.category}`);
    }

    // Validate complexity
    const validComplexities = ['basic', 'intermediate', 'advanced'];
    if (metadata.complexity && !validComplexities.includes(metadata.complexity)) {
      errors.push(`Invalid complexity: ${metadata.complexity}`);
    }

    return errors;
  }
}