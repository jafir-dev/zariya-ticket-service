import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsInt, Min, Max, IsOptional } from 'class-validator';

export class SetExpirationDto {
  @ApiProperty({
    description: 'Number of days until quote expires',
    example: 7,
    minimum: 1,
    maximum: 90,
    default: 7
  })
  @IsNumber()
  @IsInt()
  @Min(1)
  @Max(90)
  @IsOptional()
  daysUntilExpiration?: number = 7;
}