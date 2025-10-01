import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsEnum,
  IsNotEmpty,
  MaxLength,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { TicketPriority } from '../entities/ticket.entity';
import { TicketLocationDto } from './ticket-location.dto';

export class CreateTicketDto {
  @ApiProperty({ description: 'Ticket title', example: 'Leaking kitchen faucet' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiProperty({
    description: 'Detailed description of the issue',
    example: 'The kitchen faucet has been leaking for the past 2 days. Water is dripping constantly and causing water wastage.',
  })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({
    enum: TicketPriority,
    description: 'Ticket priority level',
    default: TicketPriority.MEDIUM,
  })
  @IsEnum(TicketPriority)
  @IsOptional()
  priority?: TicketPriority = TicketPriority.MEDIUM;

  @ApiProperty({
    description: 'Ticket category',
    example: 'Plumbing',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  category?: string;

  @ApiProperty({
    description: 'Ticket location information',
    type: TicketLocationDto,
  })
  @IsNotEmpty()
  @ValidateNested()
  @Type(() => TicketLocationDto)
  location: TicketLocationDto;

  @ApiProperty({
    description: 'Associated media file IDs (including videos)',
    example: ['file-id-1', 'file-id-2'],
    required: false,
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  @MaxLength(5, { message: 'Maximum 5 media files allowed per ticket' })
  mediaFileIds?: string[];
}