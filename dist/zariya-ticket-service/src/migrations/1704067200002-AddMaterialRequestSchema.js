"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddMaterialRequestSchema1704067200002 = void 0;
class AddMaterialRequestSchema1704067200002 {
    constructor() {
        this.name = 'AddMaterialRequestSchema1704067200002';
    }
    async up(queryRunner) {
        await queryRunner.query(`
      CREATE TABLE material_requests (
        id VARCHAR(36) PRIMARY KEY,
        ticket_id VARCHAR(36) NOT NULL,
        requested_by VARCHAR(36) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        quantity DECIMAL(10,2) NOT NULL DEFAULT 1,
        unit VARCHAR(50) NOT NULL,
        unit_price DECIMAL(10,2) NULL,
        total_cost DECIMAL(10,2) NULL,
        status ENUM('REQUESTED', 'ACKNOWLEDGED', 'ORDERED', 'MATERIALS_READY', 'CANCELLED') NOT NULL DEFAULT 'REQUESTED',
        notes TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_ticket (ticket_id),
        INDEX idx_status (status),
        INDEX idx_requested_by (requested_by),
        INDEX idx_status_created (status, created_at),
        FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
        FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE material_requests`);
    }
}
exports.AddMaterialRequestSchema1704067200002 = AddMaterialRequestSchema1704067200002;
//# sourceMappingURL=1704067200002-AddMaterialRequestSchema.js.map