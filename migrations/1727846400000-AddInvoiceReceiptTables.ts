import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddInvoiceReceiptTables1727846400000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create invoices table
    await queryRunner.query(`
      CREATE TABLE invoices (
        id VARCHAR(36) PRIMARY KEY,
        invoice_number VARCHAR(50) UNIQUE NOT NULL,
        ticket_id VARCHAR(36) NOT NULL,
        quote_id VARCHAR(36) NOT NULL,
        tenant_id VARCHAR(36) NOT NULL,
        supervisor_id VARCHAR(36) NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        status ENUM('GENERATED', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED') DEFAULT 'GENERATED',
        pdf_url VARCHAR(500) NULL,
        generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        sent_at TIMESTAMP NULL,
        paid_at TIMESTAMP NULL,
        due_date DATE NULL,
        notes TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
        FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE,
        FOREIGN KEY (tenant_id) REFERENCES users(id),
        FOREIGN KEY (supervisor_id) REFERENCES users(id),
        INDEX idx_invoice_number (invoice_number),
        INDEX idx_ticket (ticket_id),
        INDEX idx_status (status),
        INDEX idx_tenant (tenant_id),
        INDEX idx_generated_at (generated_at)
      )
    `);

    // Create receipts table
    await queryRunner.query(`
      CREATE TABLE receipts (
        id VARCHAR(36) PRIMARY KEY,
        receipt_number VARCHAR(50) UNIQUE NOT NULL,
        invoice_id VARCHAR(36) NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        payment_method VARCHAR(50) NULL,
        transaction_id VARCHAR(100) NULL,
        notes TEXT NULL,
        pdf_url VARCHAR(500) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
        INDEX idx_receipt_number (receipt_number),
        INDEX idx_invoice (invoice_id),
        INDEX idx_created_at (created_at)
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS receipts`);
    await queryRunner.query(`DROP TABLE IF EXISTS invoices`);
  }
}