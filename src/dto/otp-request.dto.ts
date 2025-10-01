import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class OtpRequestDto {
  @ApiProperty({
    description: 'Ticket ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsNotEmpty()
  @IsString()
  @IsUUID()
  ticketId: string;
}

export class OtpVerificationDto {
  @ApiProperty({
    description: 'Ticket ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsNotEmpty()
  @IsString()
  @IsUUID()
  ticketId: string;

  @ApiProperty({
    description: '6-digit OTP code',
    example: '123456',
  })
  @IsNotEmpty()
  @IsString()
  otp: string;
}

export class OtpResponseDto {
  @ApiProperty({
    description: 'Success status',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: 'Response message',
    example: 'OTP sent to tenant email successfully',
  })
  message: string;

  @ApiProperty({
    description: 'OTP expiration time',
    example: '2025-10-01T15:30:00.000Z',
    required: false,
  })
  otpExpiresAt?: Date;
}

export class OtpVerificationResponseDto {
  @ApiProperty({
    description: 'Success status',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: 'Response message',
    example: 'Ticket completed successfully',
  })
  message: string;

  @ApiProperty({
    description: 'Updated ticket information',
    required: false,
  })
  ticket?: any;
}