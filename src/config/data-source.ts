import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';
import environments from '../environments';
dotenv.config();
// cargar .env
const nodeEnv = (process.env.NODE_ENV as 'dev' | 'prod' | 'test') || 'dev';
const envFile = environments[nodeEnv] || '.env.dev';
dotenv.config({ path: path.resolve(process.cwd(), envFile) });

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  username: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'tracking_db',
  entities:
    process.env.NODE_ENV === 'prod'
      ? ['dist/**/*.entity.js']
      : [path.join(__dirname, '/../**/*.entity{.ts,.js}')],
  migrations:
    process.env.NODE_ENV === 'prod'
      ? ['dist/database/migrations/*.js']
      : [path.join(__dirname, '/../database/migrations/*{.ts,.js}')],

  logging: process.env.DB_LOGGING === 'true',
  synchronize: false,
});
