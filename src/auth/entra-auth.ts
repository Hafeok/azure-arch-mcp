/**
 * Microsoft Entra ID Authentication Module
 * Implements OAuth 2.0 Authorization Code with PKCE flow
 */

import { Client } from '@microsoft/microsoft-graph-client';
import { PublicClientApplication, Configuration, AuthenticationResult } from '@azure/msal-node';
import { DefaultAzureCredential, TokenCredential } from '@azure/identity';

export interface EntraIdConfig {
  clientId: string;
  tenantId: string;
  redirectUri?: string;
  scopes: string[];
}

export interface TokenInfo {
  accessToken: string;
  refreshToken?: string;
  expiresOn: Date;
  scopes: string[];
}

export class EntraIdAuthProvider {
  private msalClient: PublicClientApplication;
  private graphClient: Client | null = null;
  private azureCredential: TokenCredential;
  private tokenCache: Map<string, TokenInfo> = new Map();

  constructor(private config: EntraIdConfig) {
    const msalConfig: Configuration = {
      auth: {
        clientId: config.clientId,
        authority: `https://login.microsoftonline.com/${config.tenantId}`,
      },
      cache: {
        cacheLocation: 'memory',
      },
    };

    this.msalClient = new PublicClientApplication(msalConfig);
    this.azureCredential = new DefaultAzureCredential();
  }

  /**
   * Initialize the authentication provider
   */
  public async initialize(): Promise<void> {
    try {
      await this.msalClient.initialize();
      console.log('Entra ID authentication provider initialized');
    } catch (error) {
      console.error('Failed to initialize Entra ID auth provider:', error);
      throw error;
    }
  }

  /**
   * Get access token for Azure management APIs
   */
  public async getAccessToken(scopes: string[] = this.config.scopes): Promise<string> {
    const cacheKey = scopes.join(',');
    const cachedToken = this.tokenCache.get(cacheKey);

    // Check if we have a valid cached token
    if (cachedToken && cachedToken.expiresOn > new Date()) {
      return cachedToken.accessToken;
    }

    try {
      // Try to get token using default Azure credential (for server environments)
      const credential = await this.azureCredential.getToken(scopes);
      
      if (credential) {
        const tokenInfo: TokenInfo = {
          accessToken: credential.token,
          expiresOn: credential.expiresOnTimestamp ? new Date(credential.expiresOnTimestamp) : new Date(Date.now() + 3600000), // 1 hour default
          scopes: scopes,
        };
        
        this.tokenCache.set(cacheKey, tokenInfo);
        return credential.token;
      }
    } catch (error) {
      console.warn('Default Azure credential failed, falling back to interactive auth:', error);
    }

    // Fallback to interactive authentication
    return await this.getTokenInteractive(scopes);
  }

  /**
   * Get token through interactive authentication
   */
  private async getTokenInteractive(scopes: string[]): Promise<string> {
    try {
      const authRequest = {
        scopes: scopes,
        redirectUri: this.config.redirectUri || 'http://localhost:3000/auth/callback',
      };

      const response: AuthenticationResult = await this.msalClient.acquireTokenSilent({
        ...authRequest,
        account: (await this.msalClient.getAllAccounts())[0],
      });

      if (response) {
        const tokenInfo: TokenInfo = {
          accessToken: response.accessToken,
          refreshToken: response.refreshToken || undefined,
          expiresOn: response.expiresOn || new Date(Date.now() + 3600000),
          scopes: scopes,
        };

        this.tokenCache.set(scopes.join(','), tokenInfo);
        return response.accessToken;
      }

      throw new Error('Failed to acquire token');
    } catch (error) {
      console.error('Interactive authentication failed:', error);
      throw new Error('Authentication required - please run authentication flow');
    }
  }

  /**
   * Get Microsoft Graph client
   */
  public async getGraphClient(): Promise<Client> {
    if (!this.graphClient) {
      const token = await this.getAccessToken(['https://graph.microsoft.com/.default']);
      
      this.graphClient = Client.init({
        authProvider: {
          getAccessToken: async () => {
            return await this.getAccessToken(['https://graph.microsoft.com/.default']);
          },
        },
      });
    }

    return this.graphClient;
  }

  /**
   * Check if user is authenticated
   */
  public async isAuthenticated(): Promise<boolean> {
    try {
      const token = await this.getAccessToken();
      return !!token;
    } catch {
      return false;
    }
  }

  /**
   * Clear authentication cache
   */
  public clearCache(): void {
    this.tokenCache.clear();
    this.graphClient = null;
  }

  /**
   * Get authentication status and token info
   */
  public getAuthStatus() {
    return {
      isInitialized: true,
      cacheSize: this.tokenCache.size,
      hasGraphClient: !!this.graphClient,
    };
  }
}