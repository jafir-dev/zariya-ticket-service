import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddQuoteSchema1704067200001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create quotes table
    await queryRunner.query(`
      CREATE TABLE quotes (
        id VARCHAR(36) PRIMARY KEY,
        ticket_id VARCHAR(36) NOT NULL,
        labor_cost DECIMAL(10,2) NOT NULL,
        material_cost DECIMAL(10,2) NOT NULL,
        total_cost DECIMAL(10,2) NOT NULL,
        description TEXT NOT NULL,
        status ENUM('PENDING', 'APPROVED', 'DECLINED') DEFAULT 'PENDING',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        approved_at TIMESTAMP NULL,
        approved_by VARCHAR(36),
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
        INDEX idx_quotes_ticket_id (ticket_id),
        INDEX idx_quotes_status (status),
        INDEX idx_quotes_created_at (created_at),
        INDEX idx_quotes_status_created_at (status, created_at),
        INDEX idx_quotes_updated_at (updated_at)
      )
    `);

    // Add check constraints for cost validation
    await queryRunner.query(`
      ALTER TABLE quotes
      ADD CONSTRAINT chk_quotes_labor_cost_positive CHECK (labor_cost >= 0),
      ADD CONSTRAINT chk_quotes_material_cost_positive CHECK (material_cost >= 0),
      ADD CONSTRAINT chk_quotes_total_cost_positive CHECK (total_cost >= 0)
    `);

    // Add check constraint for total cost calculation
    await queryRunner.query(`
      ALTER TABLE quotes
      ADD CONSTRAINT chk_quotes_total_cost_calculation CHECK (total_cost = labor_cost + material_cost)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop quotes table
    await queryRunner.query(`DROP TABLE IF EXISTS quotes`);
  }
}