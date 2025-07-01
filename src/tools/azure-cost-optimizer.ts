/**
 * Azure Cost Optimizer Tool
 * Analyzes and optimizes Azure costs
 */

import { CostManagementClient } from '@azure/arm-costmanagement';
import { EntraIdAuthProvider } from '../auth/entra-auth.js';
import { AzureCostOptimizerParams, AzureCostOptimizationResult } from '../types/azure-tools.js';

export class AzureCostOptimizer {
  private authProvider: EntraIdAuthProvider;

  constructor(authProvider: EntraIdAuthProvider) {
    this.authProvider = authProvider;
  }

  /**
   * Analyze and optimize Azure costs
   */
  public async optimizeCosts(params: AzureCostOptimizerParams): Promise<AzureCostOptimizationResult> {
    try {
      const analysis = await this.analyzeCosts(params);
      const recommendations = await this.generateRecommendations(analysis, params);
      
      return {
        timeframe: params.timeframe,
        total_cost: analysis.totalCost,
        potential_savings: analysis.potentialSavings,
        cost_breakdown: analysis.costBreakdown,
        recommendations: recommendations,
        optimization_score: this.calculateOptimizationScore(analysis),
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Cost optimization failed:', error);
      throw new Error(`Failed to optimize costs: ${error}`);
    }
  }

  /**
   * Analyze current costs
   */
  private async analyzeCosts(params: AzureCostOptimizerParams) {
    // Simulate cost analysis based on timeframe
    const timeframeDays = this.parseTimeframe(params.timeframe);
    const dailyCost = 150; // Base daily cost
    
    const analysis = {
      totalCost: dailyCost * timeframeDays,
      potentialSavings: dailyCost * timeframeDays * 0.25, // 25% potential savings
      costBreakdown: this.generateCostBreakdown(dailyCost * timeframeDays),
    };

    return analysis;
  }

  /**
   * Parse timeframe string to days
   */
  private parseTimeframe(timeframe: string): number {
    const match = timeframe.match(/(\d+)([dDwWmMyY])/);
    if (!match) return 30; // Default to 30 days

    const value = parseInt(match[1]);
    const unit = match[2].toLowerCase();

    switch (unit) {
      case 'd': return value;
      case 'w': return value * 7;
      case 'm': return value * 30;
      case 'y': return value * 365;
      default: return 30;
    }
  }

  /**
   * Generate cost breakdown by service
   */
  private generateCostBreakdown(totalCost: number) {
    return [
      {
        service: 'Virtual Machines',
        cost: totalCost * 0.35,
        percentage: 35,
        trend: 'increasing'
      },
      {
        service: 'Storage',
        cost: totalCost * 0.20,
        percentage: 20,
        trend: 'stable'
      },
      {
        service: 'Networking',
        cost: totalCost * 0.15,
        percentage: 15,
        trend: 'stable'
      },
      {
        service: 'Databases',
        cost: totalCost * 0.15,
        percentage: 15,
        trend: 'increasing'
      },
      {
        service: 'App Services',
        cost: totalCost * 0.10,
        percentage: 10,
        trend: 'decreasing'
      },
      {
        service: 'Other Services',
        cost: totalCost * 0.05,
        percentage: 5,
        trend: 'stable'
      }
    ];
  }

  /**
   * Generate cost optimization recommendations
   */
  private async generateRecommendations(analysis: any, params: AzureCostOptimizerParams) {
    return [
      {
        type: 'rightsizing',
        service: 'Virtual Machines',
        description: 'Resize underutilized VMs to appropriate sizes',
        potential_savings: analysis.totalCost * 0.15,
        effort: 'medium',
        impact: 'high',
        implementation: 'Review VM metrics and downsize based on actual usage patterns'
      },
      {
        type: 'reserved_instances',
        service: 'Virtual Machines',
        description: 'Purchase reserved instances for predictable workloads',
        potential_savings: analysis.totalCost * 0.08,
        effort: 'low',
        impact: 'high',
        implementation: 'Analyze VM usage patterns and purchase 1-3 year reservations'
      },
      {
        type: 'storage_optimization',
        service: 'Storage',
        description: 'Implement storage lifecycle policies',
        potential_savings: analysis.totalCost * 0.05,
        effort: 'low',
        impact: 'medium',
        implementation: 'Configure automatic tiering to move old data to cheaper storage'
      },
      {
        type: 'unused_resources',
        service: 'All Services',
        description: 'Remove unused and orphaned resources',
        potential_savings: analysis.totalCost * 0.03,
        effort: 'low',
        impact: 'medium',
        implementation: 'Audit and cleanup unused disks, NICs, and other orphaned resources'
      },
      {
        type: 'auto_scaling',
        service: 'App Services',
        description: 'Implement auto-scaling for variable workloads',
        potential_savings: analysis.totalCost * 0.04,
        effort: 'medium',
        impact: 'medium',
        implementation: 'Configure auto-scaling rules based on CPU and memory metrics'
      }
    ];
  }

  /**
   * Calculate optimization score (0-100)
   */
  private calculateOptimizationScore(analysis: any): number {
    const potentialSavingsPercentage = (analysis.potentialSavings / analysis.totalCost) * 100;
    
    // Score based on potential savings
    if (potentialSavingsPercentage > 30) return 40; // Poor optimization
    if (potentialSavingsPercentage > 20) return 60; // Fair optimization
    if (potentialSavingsPercentage > 10) return 75; // Good optimization
    if (potentialSavingsPercentage > 5) return 85;  // Very good optimization
    return 95; // Excellent optimization
  }

  /**
   * Generate cost forecast
   */
  public async generateCostForecast(params: AzureCostOptimizerParams, months: number = 6) {
    const currentAnalysis = await this.analyzeCosts(params);
    const monthlyGrowthRate = 0.03; // 3% monthly growth
    
    const forecast = [];
    for (let i = 1; i <= months; i++) {
      const projectedCost = currentAnalysis.totalCost * Math.pow(1 + monthlyGrowthRate, i);
      forecast.push({
        month: i,
        projected_cost: projectedCost,
        with_optimization: projectedCost * 0.75, // 25% savings
      });
    }
    
    return forecast;
  }
}