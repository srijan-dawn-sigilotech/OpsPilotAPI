import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { Notifications } from './entities/notifications.entity';
import { NotificationRecipients } from './entities/notification-recipients.entity';
import { Task } from '@/task/entities/task.entity';
import { Gate } from '@/gate/entities/gate.entity';
import { User } from '@/users/entities/user.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';



@Injectable()
export class NotificationsService {
  constructor(
    private readonly dataSource: DataSource,

    @InjectRepository(NotificationRecipients)
    private readonly recipientsRepo: Repository<NotificationRecipients>,
  ) {}



  async createNotification(dto: CreateNotificationDto) {
    let recipientIds: number[];

    if (dto.taskId || dto.gateId) {
      const table = dto.taskId ? Task : Gate;
      const alias = dto.taskId ? 'task' : 'gate';
      const idColumn = dto.taskId ? 'taskId' : 'gateId';
      const id = dto.taskId ?? dto.gateId;

      const row = await this.dataSource
        .createQueryBuilder(table, alias)
        .select(`${alias}.assignedToId`, 'userId')
        .where(`${alias}.${idColumn} = :id`, { id })
        .getRawOne();

      recipientIds = row?.userId ? [Number(row.userId)] : [];
    } else {
      const rows = await this.dataSource.query(`
        SELECT "createdBy" AS "userId"
        FROM runbooks
        WHERE "runbookId" = $1

        UNION

        SELECT "assignedToId"
        FROM tasks
        WHERE "runbookId" = $1
          AND "assignedToId" IS NOT NULL

        UNION

        SELECT "assignedToId"
        FROM gates
        WHERE "runbookId" = $1
          AND "assignedToId" IS NOT NULL
      `, [dto.runbookId],
      );

      recipientIds = rows.map(({ userId }) => Number(userId));
    }
    if (!recipientIds.length) return null;

    return this.dataSource.transaction(async manager => {
      const {
        identifiers: [{ notificationId }]
      } = await manager
        .createQueryBuilder()
        .insert()
        .into(Notifications)
        .values({
          category: dto.category,
          runbookId: dto.runbookId,
          taskId: dto.taskId,
          gateId: dto.gateId,
          title: dto.title,
          message: dto.message,
        })
        .returning('notificationId')
        .execute();

      await Promise.all([manager
        .createQueryBuilder()
        .insert()
        .into(NotificationRecipients)
        .values(
          recipientIds.map(userId => ({
            notificationId, userId,
        })))
        .orIgnore()
        .execute(),

        manager.increment(User,
          { userId: In(recipientIds) },
          'unreadNotificationCount', 1,
      )]);
      return { notificationId };
    });
  }



  async getUserNotifications(userId: number, isRead: boolean, cursor?: number) {
    const query = this.recipientsRepo
      .createQueryBuilder('nr')
      .innerJoin('nr.notification', 'n')
      .select([
        'nr.nr_id AS "nr_id"',
        'nr.isRead AS "isRead"',
        'nr.readAt AS "readAt"',
        'n.notificationId AS "notificationId"',
        'n.category AS "category"',
        'n.runbookId AS "runbookId"',
        'n.taskId AS "taskId"',
        'n.gateId AS "gateId"',
        'n.title AS "title"',
        'n.message AS "message"',
        'n.notifiedAt AS "notifiedAt"',
      ])
      .where('nr.userId = :userId', { userId })
      .andWhere('nr.isDeleted = false')
      .andWhere('nr.isRead = :isRead', { isRead });

    if (cursor) query.andWhere('nr.notificationId < :cursor', { cursor });
    const [items, { unread, read }] = await Promise.all([
      query.orderBy('nr.notificationId', 'DESC').limit(20).getRawMany(),
      this.recipientsRepo.createQueryBuilder('nr').select([
          `COUNT(*) FILTER (WHERE NOT nr."isRead") AS unread`,
          `COUNT(*) FILTER (WHERE nr."isRead") AS read`])
        .where('nr.userId = :userId', { userId })
        .andWhere('nr.isDeleted = false')
        .getRawOne(),
    ]);

    return { items,
      nextCursor: items.at(-1)?.notificationId ?? null,
      counts: { unread: +unread, read: +read },
    };
  }



  async markAsRead(nr_id: number, userId: number) {
    await this.dataSource.query(`
      WITH updated AS (
        UPDATE notification_recipients
        SET "isRead" = true, "readAt" = NOW()
        WHERE "nr_id" = $1 AND "userId" = $2 AND NOT "isRead"
        RETURNING 1 )
      UPDATE users
      SET "unreadNotificationCount" = GREATEST("unreadNotificationCount" - 1, 0)
      WHERE "userId" = $2 AND EXISTS (SELECT 1 FROM updated);
      `, [nr_id, userId],
    );
    return { success: true };
  }



  async markAllAsRead(userId: number) {
    await this.dataSource.query(`
      UPDATE notification_recipients
      SET "isRead" = true, "readAt" = NOW()
      WHERE "userId" = $1 AND NOT "isRead" AND NOT "isDeleted";
      UPDATE users
      SET "unreadNotificationCount" = 0
      WHERE "userId" = $1;
      `, [userId],
    );
    return { success: true };
  }



  async deleteNotification(nr_id: number, userId: number) {
    await this.recipientsRepo
      .createQueryBuilder()
      .update(NotificationRecipients)
      .set({ isDeleted: true, deletedAt: () => 'NOW()' })
      .where('nr_id = :nr_id', { nr_id })
      .andWhere('userId = :userId', { userId })
      .andWhere('isDeleted = false')
      .execute();
    return { success: true };
  }



  async deleteAllReadNotifications(userId: number) {
    await this.recipientsRepo
      .createQueryBuilder()
      .update(NotificationRecipients)
      .set({ isDeleted: true, deletedAt: () => 'NOW()' })
      .where('userId = :userId', { userId })
      .andWhere('isRead = true')
      .andWhere('isDeleted = false')
      .execute();
    return { success: true };
  }



  async syncNotifications(userId: number) {
    const [{ unreadCount = 0 }, popups] = await Promise.all([
      this.dataSource.createQueryBuilder(User, 'user')
        .select('user.unreadNotificationCount', 'unreadCount')
        .where('user.userId = :userId', { userId })
        .getRawOne(),

      this.recipientsRepo.createQueryBuilder('nr')
        .innerJoin('nr.notification', 'n')
        .select([
          'nr.nr_id AS "nr_id"',
          'nr.isRead AS "isRead"',
          'nr.readAt AS "readAt"',
          'n.notificationId AS "notificationId"',
          'n.category AS "category"',
          'n.runbookId AS "runbookId"',
          'n.taskId AS "taskId"',
          'n.gateId AS "gateId"',
          'n.title AS "title"',
          'n.message AS "message"',
          'n.notifiedAt AS "notifiedAt"',
        ])
        .where('nr.userId = :userId', { userId })
        .andWhere('nr.isDeleted = false')
        .andWhere('nr.isPopped = false')
        .orderBy( 'nr.notificationId', 'DESC')
        .limit(10)
        .getRawMany(),
    ]);

    if (popups.length) {
      await this.recipientsRepo
        .createQueryBuilder()
        .update(NotificationRecipients)
        .set({ isPopped: true })
        .where('userId = :userId', { userId })
        .andWhere('notificationId IN (:...ids)', {
          ids: popups.map(({ notificationId }) => notificationId)
        }).execute();
    }
    return { unreadCount: +unreadCount, popups };
  }
}
