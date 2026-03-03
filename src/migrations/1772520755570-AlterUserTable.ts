import { MigrationInterface, QueryRunner } from "typeorm";

export class New1772520755570 implements MigrationInterface {
    name = 'New1772520755570'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TYPE "public"."user_roles_enum"
            RENAME TO "user_roles_enum_old"
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."user_roles_enum" AS ENUM('co-author', 'commander', 'operator', 'viewer')
        `);
        await queryRunner.query(`
            UPDATE "user" SET "roles" = array_replace("roles"::text[], 'author', 'co-author')::text[]::"public"."user_roles_enum_old" []
        `);                                     // FIX: Update old enum values before casting
        await queryRunner.query(`
            ALTER TABLE "user"
            ALTER COLUMN "roles" DROP DEFAULT
        `);
        await queryRunner.query(`
            ALTER TABLE "user"
            ALTER COLUMN "roles" TYPE "public"."user_roles_enum" [] USING "roles"::"text"::"public"."user_roles_enum" []
        `);
        await queryRunner.query(`
            ALTER TABLE "user"
            ALTER COLUMN "roles"
            SET DEFAULT '{viewer}'
        `);
        await queryRunner.query(`
            DROP TYPE "public"."user_roles_enum_old"
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."user_roles_enum_old" AS ENUM(
                'author',
                'co-author',
                'commander',
                'operator',
                'viewer',
                'template author'
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "user"
            ALTER COLUMN "roles" DROP DEFAULT
        `);
        await queryRunner.query(`
            ALTER TABLE "user"
            ALTER COLUMN "roles" TYPE "public"."user_roles_enum_old" [] USING "roles"::"text"::"public"."user_roles_enum_old" []
        `);
        await queryRunner.query(`
            ALTER TABLE "user"
            ALTER COLUMN "roles"
            SET DEFAULT '{viewer}'
        `);
        await queryRunner.query(`
            DROP TYPE "public"."user_roles_enum"
        `);
        await queryRunner.query(`
            ALTER TYPE "public"."user_roles_enum_old"
            RENAME TO "user_roles_enum"
        `);
    }

}
