import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationRecipients } from './entities/notification-recipients.entity';
import { Notifications } from './entities/notifications.entity';

@Module({
  imports: [TypeOrmModule.forFeature([
    Notifications, NotificationRecipients,
  ])],
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
