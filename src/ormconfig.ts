import { config } from 'dotenv';
import { DataSource } from 'typeorm';
import { PostgresSetup } from './config/database.config';

config();
export default new DataSource(
  PostgresSetup(process.env)
);