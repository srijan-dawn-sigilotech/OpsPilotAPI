import { registerAs } from '@nestjs/config';
import { DataSourceOptions } from 'typeorm';

export const PostgresSetup = 
  (env: NodeJS.ProcessEnv): DataSourceOptions => ({

  type: 'postgres',
  host: env.POSTGRES_HOST,
  port: parseInt(env.POSTGRES_PORT!),
  username: env.POSTGRES_USERNAME,
  password: env.POSTGRES_PASSWORD,
  database: env.POSTGRES_DATABASE,

  synchronize: false,
  logging: false,

  entities: ['dist/**/*.entity.js'],
  migrations: ['dist/migrations/**/*.js'],
  subscribers: ['dist/subscriber/**/*.js'],
});

export default registerAs('database', () =>
  PostgresSetup(process.env)
);