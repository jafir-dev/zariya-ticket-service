import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEnum, IsNumber, IsOptional } from 'class-validator';
import { Ticket } from './ticket.entity';

export enum MediaCategory {
  ISSUE_PHOTO = 'ISSUE_PHOTO',
  ISSUE_VIDEO = 'ISSUE_VIDEO',
  BEFORE_PHOTO = 'BEFORE_PHOTO',
  AFTER_PHOTO = 'AFTER_PHOTO',
  BEFORE_VIDEO = 'BEFORE_VIDEO',
  AFTER_VIDEO = 'AFTER_VIDEO',
  DOCUMENT = 'DOCUMENT',
}

@Entity('media_files')
export class MediaFile {
  @ApiProperty({ description: 'Media file unique identifier' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'Original filename' })
  @Column({ name: 'original_filename', type: 'varchar', length: 255 })
  @IsString()
  originalFilename: string;

  @ApiProperty({ description: 'Server storage path' })
  @Column({ name: 'storage_path', type: 'varchar', length: 500 })
  @IsString()
  storagePath: string;

  @ApiProperty({ description: 'MIME type' })
  @Column({ name: 'mime_type', type: 'varchar', length: 100 })
  @IsString()
  mimeType: string;

  @ApiProperty({ description: 'File size in bytes' })
  @Column({ name: 'file_size', type: 'bigint' })
  @IsNumber()
  fileSize: number;

  @ApiProperty({ enum: MediaCategory, description: 'Media file category' })
  @Column({
    type: 'enum',
    enum: MediaCategory,
  })
  @IsEnum(MediaCategory)
  category: MediaCategory;

  @ApiProperty({ description: 'ID of user who uploaded the file' })
  @Column({ name: 'uploaded_by', type: 'varchar', length: 36 })
  @IsString()
  uploadedBy: string;

  @ApiProperty({ description: 'Associated ticket ID', required: false })
  @Column({ name: 'ticket_id', type: 'varchar', length: 36, nullable: true })
  @IsString()
  @IsOptional()
  ticketId?: string;

  @ApiProperty({ description: 'File metadata (dimensions, duration, etc.)', required: false })
  @Column({ type: 'json', nullable: true })
  @IsOptional()
  metadata?: {
    width?: number;
    height?: number;
    duration?: number;
    thumbnail?: string;
  };

  @ManyToOne(() => Ticket, (ticket) => ticket.mediaFiles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ticket_id' })
  ticket: Ticket;

  @ApiProperty({ description: 'Upload timestamp' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}