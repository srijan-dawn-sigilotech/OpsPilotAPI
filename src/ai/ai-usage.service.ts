import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class AiUsageService {
  constructor(
    @Inject(Redis)
    private readonly redis: Redis,
  ) {}

  private readonly userLimit =
    Number(process.env.AI_USER_DAILY_LIMIT ?? 20);

  private readonly platformLimit =
    Number(process.env.AI_PLATFORM_DAILY_LIMIT ?? 200);

  async consumeQuota(userId: number) {
    const date = new Date().toISOString().slice(0, 10);

    const userKey = `ai:user:${userId}:${date}`;
    const platformKey = `ai:platform:${date}`;

    const [userCount, platformCount] =
      await this.redis.mget(userKey, platformKey);

    if (+userCount! >= this.userLimit) {
      throw new ForbiddenException(
        'Daily AI limit reached for this account',
      );
    }

    if (+platformCount! >= this.platformLimit) {
      throw new ForbiddenException(
        'Platform AI daily limit reached',
      );
    }

    const ttl = Math.ceil(
      (
        new Date().setHours(24, 0, 0, 0) -
        Date.now()
      ) / 1000,
    );

    await this.redis
      .multi()
      .incr(userKey)
      .expire(userKey, ttl)
      .incr(platformKey)
      .expire(platformKey, ttl)
      .exec();
  }
}
