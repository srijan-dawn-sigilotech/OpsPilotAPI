import { MigrationInterface, QueryRunner } from "typeorm";
import { Role } from "@/roles/entities/role.entity";
import { RoleEnum } from "@/enums/role.enum";

export class New1773209892057 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.manager.save([
            //Roles
            queryRunner.manager.create(Role, {
                roleName: RoleEnum.ADMIN,
            }),
            queryRunner.manager.create(Role, {
                roleName: RoleEnum.COMMANDER,
            }),
            queryRunner.manager.create(Role, {
                roleName: RoleEnum.OPERATOR,
            }),
            queryRunner.manager.create(Role, {
                roleName: RoleEnum.VIEWER,
            }),
        ]);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }

}
