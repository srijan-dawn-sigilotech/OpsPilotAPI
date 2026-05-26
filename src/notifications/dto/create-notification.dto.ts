import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { NotificationCategories } from '@/enums/notification-categories.enum';

export class CreateNotificationDto {
  @IsEnum(NotificationCategories)
  category: NotificationCategories;

  @IsNumber()
  runbookId: number;

  @IsOptional()
  @IsNumber()
  taskId?: number;

  @IsOptional()
  @IsNumber()
  gateId?: number;

  @IsString()
  title: string;

  @IsString()
  message: string;
}
