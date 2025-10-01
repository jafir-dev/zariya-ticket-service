import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialTicketSchema1704067200000 implements MigrationInterface {
  name = 'InitialTicketSchema1704067200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create tickets table
    await queryRunner.query(`
      CREATE TABLE tickets (
        id VARCHAR(36) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        status ENUM('NEW', 'ASSIGNED', 'IN_PROGRESS', 'PENDING_QUOTE_APPROVAL', 'QUOTE_APPROVED', 'QUOTE_DECLINED', 'COMPLETED', 'CANCELLED') DEFAULT 'NEW',
        priority ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') DEFAULT 'MEDIUM',
        category VARCHAR(100) NULL,
        creator_id VARCHAR(36) NOT NULL,
        assignee_id VARCHAR(36) NULL,
        supervisor_id VARCHAR(36) NOT NULL,
        property_id VARCHAR(36) NOT NULL,
        property_name VARCHAR(255) NOT NULL,
        unit_number VARCHAR(50) NULL,
        floor VARCHAR(50) NULL,
        area VARCHAR(100) NULL,
        completion_otp VARCHAR(10) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_status (status),
        INDEX idx_creator (creator_id),
        INDEX idx_assignee (assignee_id),
        INDEX idx_supervisor (supervisor_id),
        INDEX idx_property (property_id),
        INDEX idx_created (created_at)
      )
    `);

    // Create media_files table
    await queryRunner.query(`
      CREATE TABLE media_files (
        id VARCHAR(36) PRIMARY KEY,
        original_filename VARCHAR(255) NOT NULL,
        storage_path VARCHAR(500) NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        file_size BIGINT NOT NULL,
        category ENUM('ISSUE_PHOTO', 'ISSUE_VIDEO', 'BEFORE_PHOTO', 'AFTER_PHOTO', 'BEFORE_VIDEO', 'AFTER_VIDEO', 'DOCUMENT') NOT NULL,
        uploaded_by VARCHAR(36) NOT NULL,
        ticket_id VARCHAR(36) NULL,
        metadata JSON NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_ticket (ticket_id),
        INDEX idx_category (category),
        INDEX idx_uploader (uploaded_by),
        FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS media_files`);
    await queryRunner.query(`DROP TABLE IF EXISTS tickets`);
  }
}