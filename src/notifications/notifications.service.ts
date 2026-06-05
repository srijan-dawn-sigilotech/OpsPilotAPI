import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { Notifications } from './entities/notifications.entity';
import { NotificationRecipients } from './entities/notification-recipients.entity';
import { Task } from '@/task/entities/task.entity';
import { Gate } from '@/gate/entities/gate.entity';
import { Runbook } from '@/runbook/entities/runbook.entity';
import { User } from '@/users/entities/user.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';



@Injectable()
export class NotificationsService {
  constructor(
    private readonly dataSource: DataSource,

    @InjectRepository(Notifications)
    private readonly notificationsRepo: Repository<Notifications>,

    @InjectRepository(NotificationRecipients)
    private readonly recipientsRepo: Repository<NotificationRecipients>,
  ) {}



  async createNotification(dto: CreateNotificationDto) {
    let recipientIds: number[] = dto.recipientIds ?? [];

    if (dto.taskId) {
      const row = await this.dataSource
        .createQueryBuilder(Task, 'task')
        .select('task.assignedToId', 'userId')
        .where('task.taskId = :taskId', {
          taskId: dto.taskId,
        })
        .getRawOne();

      if (row?.userId) {
        recipientIds = [Number(row.userId)];
      }
    }

    else if (dto.gateId) {
      const row = await this.dataSource
        .createQueryBuilder(Gate, 'gate')
        .select('gate.assignedToId', 'userId')
        .where('gate.gateId = :gateId', {
          gateId: dto.gateId,
        })
        .getRawOne();

      if (row?.userId) {
        recipientIds = [Number(row.userId)];
      }
    }

    else {
      const [creator, tasks, gates] =
        await Promise.all([
          this.dataSource
            .createQueryBuilder(Runbook, 'runbook')
            .select('runbook.createdBy', 'userId')
            .where(
              'runbook.runbookId = :runbookId',
              {
                runbookId: dto.runbookId,
              },
            )
            .getRawMany(),

          this.dataSource
            .createQueryBuilder(Task, 'task')
            .select(
              'DISTINCT task.assignedToId',
              'userId',
            )
            .where(
              'task.runbookId = :runbookId',
              {
                runbookId: dto.runbookId,
              },
            )
            .andWhere(
              'task.assignedToId IS NOT NULL',
            )
            .getRawMany(),

          this.dataSource
            .createQueryBuilder(Gate, 'gate')
            .select(
              'DISTINCT gate.assignedToId',
              'userId',
            )
            .where(
              'gate.runbookId = :runbookId',
              {
                runbookId: dto.runbookId,
              },
            )
            .andWhere(
              'gate.assignedToId IS NOT NULL',
            )
            .getRawMany(),
        ]);

      recipientIds = [
        ...creator,
        ...tasks,
        ...gates,
      ].map((r) => Number(r.userId));
    }

    recipientIds = [
      ...new Set(
        recipientIds.filter(Boolean),
      ),
    ];

    if (!recipientIds.length) {
      return null;
    }

    return this.dataSource.transaction(
      async (manager) => {
        const result = await manager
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
          .returning('"notificationId"')
          .execute();

        const notificationId =
          result.identifiers[0]
            .notificationId;

        await manager
          .createQueryBuilder()
          .insert()
          .into(NotificationRecipients)
          .values(
            recipientIds.map((userId) => ({
              notificationId,
              userId,
            })),
          )
          .orIgnore()
          .execute();

        await manager.increment(
          User,
          {
            userId: In(recipientIds),
          },
          'unreadNotificationCount',
          1,
        );

        return { notificationId };
      },
    );
  }



  async getUserNotifications(
    userId: number,
    isRead: boolean,
    cursor?: number,
  ) {
    const baseQuery =
      this.recipientsRepo
        .createQueryBuilder('nr')

        .innerJoin(
          'nr.notification',
          'notification',
        )

        .select([
          'nr.nr_id AS "nr_id"',
          'nr.isRead AS "isRead"',
          'nr.readAt AS "readAt"',

          'notification.notificationId AS "notificationId"',
          'notification.category AS "category"',
          'notification.runbookId AS "runbookId"',
          'notification.taskId AS "taskId"',
          'notification.gateId AS "gateId"',
          'notification.title AS "title"',
          'notification.message AS "message"',
          'notification.notifiedAt AS "notifiedAt"',
        ])

        .where(
          'nr.userId = :userId',
          { userId },
        )

        .andWhere(
          'nr.isDeleted = false',
        );

    const itemsQuery =
      baseQuery
        .clone()

        .andWhere(
          'nr.isRead = :isRead',
          { isRead },
        );

    if (cursor) {
      itemsQuery.andWhere(
        'nr.notificationId < :cursor',
        { cursor },
      );
    }

    const [items, counts] =
      await Promise.all([
        itemsQuery
          .orderBy(
            'nr.notificationId',
            'DESC',
          )
          .limit(20)
          .getRawMany(),

        this.recipientsRepo
          .createQueryBuilder('nr')

          .select([
            `
            COUNT(*) FILTER (
              WHERE nr."isRead" = false
            ) AS unread
            `,

            `
            COUNT(*) FILTER (
              WHERE nr."isRead" = true
            ) AS read
            `,
          ])

          .where(
            'nr.userId = :userId',
            { userId },
          )

          .andWhere(
            'nr.isDeleted = false',
          )

          .getRawOne(),
      ]);

    return {
      items,

      nextCursor:
        items.at(-1)
          ?.notificationId || null,

      counts: {
        unread: Number(
          counts.unread || 0,
        ),

        read: Number(
          counts.read || 0,
        ),
      },
    };
  }



  async markAsRead(
    nr_id: number,
    userId: number,
  ) {
    const result =
      await this.recipientsRepo.update(
        {
          nr_id,
          userId,
          isRead: false,
        },
        {
          isRead: true,
          readAt: new Date(),
        },
      );

    if (result.affected) {
      await this.dataSource
        .createQueryBuilder()
        .update(User)
        .set({
          unreadNotificationCount: () =>
            'GREATEST(unreadNotificationCount - 1, 0)',
        })
        .where('userId = :userId', {
          userId,
        })
        .execute();
    }

    return { success: true };
  }



  async markAllAsRead(userId: number) {
    await Promise.all([
      this.recipientsRepo
        .createQueryBuilder()
        .update(NotificationRecipients)
        .set({
          isRead: true,
          readAt: new Date(),
        })
        .where('userId = :userId', {
          userId,
        })
        .andWhere('isRead = false')
        .andWhere('isDeleted = false')
        .execute(),

      this.dataSource
        .createQueryBuilder()
        .update(User)
        .set({
          unreadNotificationCount: 0,
        })
        .where('userId = :userId', {
          userId,
        })
        .execute(),
    ]);

    return { success: true };
  }



  async deleteNotification(
    nr_id: number,
    userId: number,
  ) {
    await this.recipientsRepo.update(
      {
        nr_id,
        userId,
        isDeleted: false,
      },
      {
        isDeleted: true,
        deletedAt: new Date(),
      },
    );

    return { success: true };
  }



  async deleteAllReadNotifications(
    userId: number,
  ) {
    await this.recipientsRepo
      .createQueryBuilder()
      .update(NotificationRecipients)
      .set({
        isDeleted: true,
        deletedAt: new Date(),
      })
      .where('userId = :userId', {
        userId,
      })
      .andWhere('isRead = true')
      .andWhere('isDeleted = false')
      .execute();

    return { success: true };
  }



  async syncNotifications(userId: number) {
    const [user, popups] =
      await Promise.all([
        this.dataSource
          .createQueryBuilder(User, 'user')
          .select(
            'user.unreadNotificationCount',
            'count',
          )
          .where('user.userId = :userId', {
            userId,
          })
          .getRawOne(),

        this.recipientsRepo
          .createQueryBuilder('nr')

          .innerJoin(
            'nr.notification',
            'notification',
          )

          .select([
            'nr.nr_id AS "nr_id"',
            'nr.isRead AS "isRead"',
            'nr.readAt AS "readAt"',

            'notification.notificationId AS "notificationId"',
            'notification.category AS "category"',
            'notification.runbookId AS "runbookId"',
            'notification.taskId AS "taskId"',
            'notification.gateId AS "gateId"',
            'notification.title AS "title"',
            'notification.message AS "message"',
            'notification.notifiedAt AS "notifiedAt"',
          ])

          .where('nr.userId = :userId', {
            userId,
          })

          .andWhere('nr.isDeleted = false')

          .andWhere('nr.isPopped = false')

          .orderBy(
            'nr.notificationId',
            'DESC',
          )

          .limit(10)

          .getRawMany(),
      ]);

    if (popups.length) {
      await this.recipientsRepo
        .createQueryBuilder()
        .update(NotificationRecipients)
        .set({
          isPopped: true,
        })
        .where('userId = :userId', {
          userId,
        })
        .andWhere(
          'notificationId IN (:...ids)',
          {
            ids: popups.map(
              (p) => p.notificationId,
            ),
          },
        )
        .execute();
    }

    return {
      unreadCount: Number(user?.count || 0),
      popups,
    };
  }
}
