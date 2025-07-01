/**
 * Azure Architecture MCP Server
 * TypeScript MCP server implementation with Azure tools
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { EntraIdAuthProvider, EntraIdConfig } from './auth/entra-auth.js';
import { MDLibraryManager } from './utils/md-library.js';
import { AzureArchitectureGenerator } from './tools/azure-architecture-generator.js';
import { AzureResourceAnalyzer } from './tools/azure-resource-analyzer.js';
import { AzureCostOptimizer } from './tools/azure-cost-optimizer.js';
import { AzureSecurityScanner } from './tools/azure-security-scanner.js';
import { AzureDocumentationBuilder } from './tools/azure-documentation-builder.js';
import {
  AzureArchitectureGeneratorParams,
  AzureResourceAnalyzerParams,
  AzureCostOptimizerParams,
  AzureSecurityScannerParams,
  AzureDocumentationBuilderParams,
} from './types/azure-tools.js';

export class AzureArchitectureMCPServer {
  private server: Server;
  private authProvider: EntraIdAuthProvider;
  private mdLibrary: MDLibraryManager;
  private architectureGenerator: AzureArchitectureGenerator;
  private resourceAnalyzer: AzureResourceAnalyzer;
  private costOptimizer: AzureCostOptimizer;
  private securityScanner: AzureSecurityScanner;
  private documentationBuilder: AzureDocumentationBuilder;

  constructor() {
    this.server = new Server(
      {
        name: 'azure-architecture-mcp',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
          resources: {},
        },
      }
    );

    // Initialize components
    const authConfig: EntraIdConfig = {
      clientId: process.env.AZURE_CLIENT_ID || '',
      tenantId: process.env.AZURE_TENANT_ID || 'common',
      scopes: [
        'https://management.azure.com/.default',
        'https://graph.microsoft.com/.default'
      ],
    };

    this.authProvider = new EntraIdAuthProvider(authConfig);
    this.mdLibrary = new MDLibraryManager(process.cwd());
    this.architectureGenerator = new AzureArchitectureGenerator(this.authProvider, this.mdLibrary);
    this.resourceAnalyzer = new AzureResourceAnalyzer(this.authProvider);
    this.costOptimizer = new AzureCostOptimizer(this.authProvider);
    this.securityScanner = new AzureSecurityScanner(this.authProvider);
    this.documentationBuilder = new AzureDocumentationBuilder(this.authProvider, this.mdLibrary);

    this.setupHandlers();
  }

  /**
   * Set up MCP handlers
   */
  private setupHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'azure_architecture_generator',
          description: 'Generate Azure architecture diagrams and documentation',
          inputSchema: {
            type: 'object',
            properties: {
              architecture_type: {
                type: 'string',
                enum: ['webapp', 'microservices', 'data_platform', 'iot', 'ml_ops'],
                description: 'Type of architecture to generate',
              },
              requirements: {
                type: 'object',
                description: 'Architecture requirements and specifications',
              },
              constraints: {
                type: 'object',
                description: 'Constraints and limitations',
              },
            },
            required: ['architecture_type', 'requirements'],
          },
        },
        {
          name: 'azure_resource_analyzer',
          description: 'Analyze Azure resources and provide recommendations',
          inputSchema: {
            type: 'object',
            properties: {
              subscription_id: {
                type: 'string',
                description: 'Azure subscription ID',
              },
              resource_group: {
                type: 'string',
                description: 'Resource group name (optional)',
              },
              analysis_type: {
                type: 'string',
                enum: ['cost', 'security', 'performance', 'compliance'],
                description: 'Type of analysis to perform',
              },
            },
            required: ['subscription_id', 'analysis_type'],
          },
        },
        {
          name: 'azure_cost_optimizer',
          description: 'Analyze and optimize Azure costs',
          inputSchema: {
            type: 'object',
            properties: {
              timeframe: {
                type: 'string',
                description: 'Analysis timeframe (e.g., "30d", "90d")',
              },
              resource_filters: {
                type: 'object',
                description: 'Filters for resource analysis',
              },
            },
            required: ['timeframe'],
          },
        },
        {
          name: 'azure_security_scanner',
          description: 'Scan Azure resources for security vulnerabilities',
          inputSchema: {
            type: 'object',
            properties: {
              scope: {
                type: 'string',
                description: 'Scan scope (subscription, resource group, or resource)',
              },
              scan_type: {
                type: 'string',
                description: 'Type of security scan to perform',
              },
            },
            required: ['scope', 'scan_type'],
          },
        },
        {
          name: 'azure_documentation_builder',
          description: 'Build comprehensive Azure architecture documentation',
          inputSchema: {
            type: 'object',
            properties: {
              template_type: {
                type: 'string',
                description: 'Documentation template type',
              },
              include_diagrams: {
                type: 'boolean',
                description: 'Whether to include architecture diagrams',
              },
            },
            required: ['template_type'],
          },
        },
        {
          name: 'search_architecture_library',
          description: 'Search the Azure architecture documentation library',
          inputSchema: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'Search query',
              },
              category: {
                type: 'string',
                enum: ['compute', 'storage', 'networking', 'security', 'monitoring', 'integration', 'data', 'ai-ml'],
                description: 'Category to search within (optional)',
              },
            },
            required: ['query'],
          },
        },
      ],
    }));

    // List available resources
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => ({
      resources: [
        {
          uri: 'azure://architectures',
          name: 'Azure Architecture Library',
          description: 'Collection of Azure architecture patterns and templates',
          mimeType: 'application/json',
        },
        {
          uri: 'azure://auth/status',
          name: 'Authentication Status',
          description: 'Current Azure authentication status',
          mimeType: 'application/json',
        },
      ],
    }));

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      try {
        switch (request.params.name) {
          case 'azure_architecture_generator':
            return await this.handleArchitectureGenerator(request.params.arguments as AzureArchitectureGeneratorParams);
          
          case 'azure_resource_analyzer':
            return await this.handleResourceAnalyzer(request.params.arguments as AzureResourceAnalyzerParams);
          
          case 'azure_cost_optimizer':
            return await this.handleCostOptimizer(request.params.arguments as AzureCostOptimizerParams);
          
          case 'azure_security_scanner':
            return await this.handleSecurityScanner(request.params.arguments as AzureSecurityScannerParams);
          
          case 'azure_documentation_builder':
            return await this.handleDocumentationBuilder(request.params.arguments as AzureDocumentationBuilderParams);
          
          case 'search_architecture_library':
            return await this.handleLibrarySearch(request.params.arguments as { query: string; category?: string });
          
          default:
            throw new Error(`Unknown tool: ${request.params.name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error instanceof Error ? error.message : 'Unknown error occurred'}`,
            },
          ],
        };
      }
    });

    // Handle resource reads
    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      const uri = request.params.uri;
      
      if (uri === 'azure://architectures') {
        const stats = this.mdLibrary.getStats();
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(stats, null, 2),
            },
          ],
        };
      }
      
      if (uri === 'azure://auth/status') {
        const authStatus = this.authProvider.getAuthStatus();
        const isAuthenticated = await this.authProvider.isAuthenticated();
        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify({ ...authStatus, isAuthenticated }, null, 2),
            },
          ],
        };
      }
      
      throw new Error(`Resource not found: ${uri}`);
    });
  }

  private async handleArchitectureGenerator(params: AzureArchitectureGeneratorParams) {
    const result = await this.architectureGenerator.generateArchitecture(params);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  }

  private async handleResourceAnalyzer(params: AzureResourceAnalyzerParams) {
    const result = await this.resourceAnalyzer.analyzeResources(params);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  }

  private async handleCostOptimizer(params: AzureCostOptimizerParams) {
    const result = await this.costOptimizer.optimizeCosts(params);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  }

  private async handleSecurityScanner(params: AzureSecurityScannerParams) {
    const result = await this.securityScanner.scanSecurity(params);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  }

  private async handleDocumentationBuilder(params: AzureDocumentationBuilderParams) {
    const result = await this.documentationBuilder.buildDocumentation(params);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  }

  private async handleLibrarySearch(params: { query: string; category?: string }) {
    const results = this.mdLibrary.searchDocuments(params.query, params.category);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            query: params.query,
            category: params.category,
            results: results.slice(0, 10), // Limit to top 10 results
          }, null, 2),
        },
      ],
    };
  }

  /**
   * Initialize and start the server
   */
  public async start(): Promise<void> {
    try {
      // Initialize components
      await this.authProvider.initialize();
      await this.mdLibrary.initialize();

      console.log('Azure Architecture MCP Server initialized');

      // Start the server
      const transport = new StdioServerTransport();
      await this.server.connect(transport);
      
      console.log('Azure Architecture MCP Server started successfully');
    } catch (error) {
      console.error('Failed to start Azure Architecture MCP Server:', error);
      throw error;
    }
  }
}

/**
 * Main entry point
 */
async function main(): Promise<void> {
  const server = new AzureArchitectureMCPServer();
  
  try {
    await server.start();
  } catch (error) {
    console.error('Server startup failed:', error);
    process.exit(1);
  }
}

// Run main function if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error('Unhandled error in main:', error);
    process.exit(1);
  });
}

export { main, AzureArchitectureMCPServer };