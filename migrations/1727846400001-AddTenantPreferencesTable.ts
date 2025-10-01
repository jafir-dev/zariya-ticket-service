import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTenantPreferencesTable1727846400001 implements MigrationInterface {
  name = 'AddTenantPreferencesTable1727846400001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`tenant_preferences\` (
        \`id\` varchar(36) NOT NULL,
        \`tenant_id\` varchar(36) NOT NULL,
        \`notification_category\` enum('invoice_generated', 'invoice_overdue', 'payment_received', 'ticket_updated', 'maintenance_scheduled') NOT NULL,
        \`enabled_channels\` text NOT NULL,
        \`is_enabled\` tinyint NOT NULL DEFAULT 1,
        \`email_frequency\` varchar(20) NOT NULL DEFAULT 'immediate',
        \`language_preference\` varchar(10) NOT NULL DEFAULT 'en',
        \`timezone\` varchar(50) NOT NULL DEFAULT 'UTC',
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        \`updated_by\` varchar(255) NOT NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`IDX_tenant_category\` (\`tenant_id\`, \`notification_category\`)
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE INDEX \`IDX_tenant_preferences_tenant_id\` ON \`tenant_preferences\` (\`tenant_id\`)
    `);

    await queryRunner.query(`
      CREATE INDEX \`IDX_tenant_preferences_category\` ON \`tenant_preferences\` (\`notification_category\`)
    `);

    await queryRunner.query(`
      CREATE INDEX \`IDX_tenant_preferences_enabled\` ON \`tenant_preferences\` (\`is_enabled\`)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX \`IDX_tenant_preferences_enabled\` ON \`tenant_preferences\``);
    await queryRunner.query(`DROP INDEX \`IDX_tenant_preferences_category\` ON \`tenant_preferences\``);
    await queryRunner.query(`DROP INDEX \`IDX_tenant_preferences_tenant_id\` ON \`tenant_preferences\``);
    await queryRunner.query(`DROP TABLE \`tenant_preferences\``);
  }
}