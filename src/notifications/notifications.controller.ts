import { Controller, Post, Body, Get, Query, Patch, Param, ParseIntPipe, Delete, UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { CurrentUser } from '@/auth/current-user.decorator';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

@Controller('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Notification (for Testing Purpose only)' })
  createNotification(@Body() dto: CreateNotificationDto) {
    return this.notificationsService.createNotification(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get User Notifications (along with read & unread counts)' })
  getNotifications(@CurrentUser() userId: number, @Query('isRead') isRead: boolean, @Query('cursor') cursor?: number) {
    return this.notificationsService.getUserNotifications(userId, isRead, cursor);
  }

  @Get('sync')
  @ApiOperation({ summary: 'Sync User Notifications (Polling after 20sec)' })
  syncNotifications(@CurrentUser() userId: number) {
    return this.notificationsService.syncNotifications(userId);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all Notifications as Read' })
  markAllAsRead(@CurrentUser() userId: number) {
    return this.notificationsService.markAllAsRead(userId);
  }

  @Delete('delete-all-read')
  @ApiOperation({ summary: 'Delete all Read Notifications' })
  deleteAllReadNotifications(@CurrentUser() userId: number) {
    return this.notificationsService.deleteAllReadNotifications(userId);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark a Specific Notification as Read' })
  markAsRead(@CurrentUser() userId: number, @Param('id', ParseIntPipe) nr_id: number) {
    return this.notificationsService.markAsRead(nr_id, userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a Specific Notification' })
  deleteNotification(@CurrentUser() userId: number, @Param('id', ParseIntPipe) nr_id: number) {
    return this.notificationsService.deleteNotification(nr_id, userId);
  }
}
