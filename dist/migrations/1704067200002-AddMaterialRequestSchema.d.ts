import { MigrationInterface, QueryRunner } from 'typeorm';
export declare class AddMaterialRequestSchema1704067200002 implements MigrationInterface {
    name: string;
    up(queryRunner: QueryRunner): Promise<void>;
    down(queryRunner: QueryRunner): Promise<void>;
}
