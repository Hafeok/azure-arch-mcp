/**
 * Type definitions for Azure Architecture MCP Tools
 * Based on the architect's design specifications
 */

export interface AzureArchitectureGeneratorParams {
  architecture_type: 'webapp' | 'microservices' | 'data_platform' | 'iot' | 'ml_ops';
  requirements: Record<string, unknown>;
  constraints: Record<string, unknown>;
}

export interface AzureArchitectureGeneratorResult {
  diagram_url: string;
  documentation_md: string;
  resource_list: AzureResource[];
}

export interface AzureResourceAnalyzerParams {
  subscription_id: string;
  resource_group?: string;
  analysis_type: 'cost' | 'security' | 'performance' | 'compliance';
}

export interface AzureResourceAnalyzerResult {
  analysis_report: Record<string, unknown>;
  recommendations: Recommendation[];
  action_items: ActionItem[];
}

export interface AzureResourceAnalysisResult {
  subscription_id: string;
  analysis_type: 'cost' | 'security' | 'performance' | 'compliance';
  resource_group?: string;
  timestamp: string;
  recommendations: Array<{
    type: string;
    resource_type: string;
    severity: 'low' | 'medium' | 'high';
    description: string;
    potential_savings?: string;
    potential_impact?: string;
    action: string;
  }>;
  issues_found: string[];
  compliance_score: number;
  total_resources: number;
}

export interface AzureCostOptimizationResult {
  timeframe: string;
  total_cost: number;
  potential_savings: number;
  cost_breakdown: Array<{
    service: string;
    cost: number;
    percentage: number;
    trend: 'increasing' | 'decreasing' | 'stable';
  }>;
  recommendations: Array<{
    type: string;
    service: string;
    description: string;
    potential_savings: number;
    effort: 'low' | 'medium' | 'high';
    impact: 'low' | 'medium' | 'high';
    implementation: string;
  }>;
  optimization_score: number;
  timestamp: string;
}

export interface AzureSecurityScanResult {
  scope: string;
  scan_type: string;
  timestamp: string;
  security_score: number;
  vulnerabilities: Array<{
    id: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    title: string;
    description: string;
    resource_type: string;
    resource_name: string;
    remediation: string;
    cve_references: string[];
    risk_score: number;
  }>;
  compliance_status: Record<string, any>;
  recommendations: Array<{
    category: string;
    priority: 'low' | 'medium' | 'high';
    title: string;
    description: string;
    implementation_effort: 'low' | 'medium' | 'high';
    estimated_time: string;
  }>;
  resources_scanned: number;
}

export interface AzureDocumentationResult {
  template_type: string;
  documentation_md: string;
  diagrams: Array<{
    name: string;
    url: string;
  }>;
  assets: string[];
  word_count: number;
  sections: string[];
  timestamp: string;
}

export interface AzureCostOptimizerParams {
  timeframe: string;
  resource_filters: Record<string, unknown>;
}

export interface AzureSecurityScannerParams {
  scope: string;
  scan_type: string;
}

export interface AzureDocumentationBuilderParams {
  template_type: string;
  include_diagrams: boolean;
}

export interface AzureResource {
  id: string;
  name: string;
  type: string;
  location: string;
  properties: Record<string, unknown>;
}

export interface Recommendation {
  id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: string;
  estimated_savings?: number;
}

export interface ActionItem {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  due_date?: string;
  assigned_to?: string;
}

export interface ArchitectureMetadata {
  title: string;
  category: string;
  complexity: 'basic' | 'intermediate' | 'advanced';
  estimated_cost: string;
  last_updated: string;
  azure_services: string[];
}