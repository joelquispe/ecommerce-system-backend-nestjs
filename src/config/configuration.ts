import { registerAs } from '@nestjs/config';

export default registerAs('', () => ({
  jwtSecret: process.env.JWT_SECRET,
  database: {
    database: process.env.DB_NAME || 'parking_db',
    type: process.env.DB_TYPE || 'mysql',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT!, 10) || 3306,
    username: process.env.DB_USERNAME || 'root',
    password: process.env.DB_PASSWORD || '',

    entities: [__dirname + '/**/*.entity{.ts,.js}'], // Will be populated in app.module
    synchronize: process.env.DB_SYNCHRONIZE === 'true',
    logging: process.env.DB_LOGGING === 'true',
  },
}));
