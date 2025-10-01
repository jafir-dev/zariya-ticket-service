import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsDateString } from 'class-validator';
import { UserRole } from '../entities/user.entity';

export class PortfolioMetrics {
  @ApiProperty({ description: 'Total number of properties' })
  totalProperties: number;

  @ApiProperty({ description: 'Total number of tickets across all properties' })
  totalTickets: number;

  @ApiProperty({ description: 'Number of currently open tickets' })
  openTickets: number;

  @ApiProperty({ description: 'Number of completed tickets' })
  completedTickets: number;

  @ApiProperty({ description: 'Average satisfaction score (1-5)' })
  avgSatisfactionScore: number;
}

export class PropertyMetrics {
  @ApiProperty({ description: 'Property unique identifier' })
  id: string;

  @ApiProperty({ description: 'Property name' })
  name: string;

  @ApiProperty({ description: 'Total number of tickets for this property' })
  ticketCount: number;

  @ApiProperty({ description: 'Number of open tickets for this property' })
  openTickets: number;

  @ApiProperty({ description: 'Satisfaction score for this property (1-5)' })
  satisfactionScore: number;
}

export class RecentActivity {
  @ApiProperty({ description: 'Ticket unique identifier' })
  id: string;

  @ApiProperty({ description: 'Ticket title' })
  title: string;

  @ApiProperty({ description: 'Ticket status' })
  status: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;
}

export class PropertyInfo {
  @ApiProperty({ description: 'Property unique identifier' })
  id: string;

  @ApiProperty({ description: 'Property name' })
  name: string;

  @ApiProperty({ description: 'Property address', required: false })
  address?: string;
}

export class PropertyOverview {
  @ApiProperty({ description: 'Total number of tickets for this property' })
  totalTickets: number;

  @ApiProperty({ description: 'Number of open tickets for this property' })
  openTickets: number;

  @ApiProperty({ description: 'Number of completed tickets for this property' })
  completedTickets: number;

  @ApiProperty({ description: 'Average satisfaction score (1-5)' })
  avgSatisfactionScore: number;
}

export class FMCDashboardResponse {
  @ApiProperty({ description: 'Portfolio-level metrics' })
  portfolio: PortfolioMetrics;

  @ApiProperty({ description: 'Array of property-specific metrics' })
  properties: PropertyMetrics[];
}

export class PropertyDashboardResponse {
  @ApiProperty({ description: 'Property information' })
  property: PropertyInfo;

  @ApiProperty({ description: 'Property overview metrics' })
  overview: PropertyOverview;

  @ApiProperty({ description: 'Recent ticket activity' })
  recentActivity: RecentActivity[];
}

export class DashboardQueryDto {
  @ApiProperty({ description: 'Start date for filtering (YYYY-MM-DD)', required: false })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiProperty({ description: 'End date for filtering (YYYY-MM-DD)', required: false })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}

export class FMCQueryDto extends DashboardQueryDto {
  @ApiProperty({ description: 'FMC ID', required: false })
  @IsOptional()
  @IsString()
  fmcId?: string;
}

export class RefreshResponse {
  @ApiProperty({ description: 'Success message' })
  message: string;

  @ApiProperty({ description: 'FMC or Property ID that was refreshed' })
  id: string;
}