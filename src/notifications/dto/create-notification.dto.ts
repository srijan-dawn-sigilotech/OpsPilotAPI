import { IsArray, IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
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

  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  recipientIds?: number[];

  @IsString()
  title: string;

  @IsString()
  message: string;
}
