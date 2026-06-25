import { ForbiddenException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class AiUsageService {
  constructor(
    private readonly dataSource: DataSource
  ) {}

  private readonly userLimit =
    Number(process.env.AI_USER_DAILY_LIMIT ?? 20);

  private readonly platformLimit =
    Number(process.env.AI_PLATFORM_DAILY_LIMIT ?? 200);


  async validateUsage(userId: number) {
    const [[user], [platform]] = await Promise.all([
      this.dataSource.query(
        `SELECT "requestCount" FROM ai_usage WHERE
        "userId" = $1 AND "usageDate" = CURRENT_DATE`,
        [userId]),

      this.dataSource.query(
        `SELECT COALESCE(SUM("requestCount"), 0) total
        FROM ai_usage WHERE "usageDate" = CURRENT_DATE`,
      ),
    ]);


    if((user?.requestCount ?? 0) >= this.userLimit) {
      throw new ForbiddenException(
        'Daily AI limit reached for this account'
      );
    }

    if(+platform.total >= this.platformLimit) {
      throw new ForbiddenException(
        'Platform AI daily limit reached'
      );
    }
  }


  async incrementUsage(userId: number) {
    await this.dataSource.query(
      `INSERT INTO ai_usage
      ("userId", "usageDate", "requestCount", "lastUsedAt")
      VALUES ($1, CURRENT_DATE, 1, NOW())
      ON CONFLICT ("userId", "usageDate")
      DO UPDATE SET "lastUsedAt" = NOW(),
      "requestCount" = ai_usage."requestCount" + 1`,
      [userId]);
  }
}
