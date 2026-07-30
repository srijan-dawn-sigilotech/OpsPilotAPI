import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import * as bodyParser from 'body-parser';
import cookieParser from 'cookie-parser';

const SWAGGER_ENVS = ['local', 'dev', 'staging', 'prod', 'production'];
async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: process.env.NODE_ENV != 'production' ? [ 'verbose' ] : ['error', 'warn']
  });
  const configService = app.get<ConfigService>(ConfigService);

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );
  app.use(bodyParser.json({ limit: '10mb' }));
  app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));

  if (SWAGGER_ENVS.includes(configService.get<any>('NODE_ENV'))) {
    const config = new DocumentBuilder().setTitle('OpsPilot API')
      .setVersion('').addBearerAuth().build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('/docs', app, document, {
      swaggerOptions: {
        tryItOutEnabled: true,
        deepLinking: false,
        defaultModelsExpandDepth: 0,
      }});
  }

  app.use(cookieParser());
  app.enableCors({
    origin: process.env.APP_URL,
    credentials: true,
    exposedHeaders: ['content-disposition']
  });

  await app.listen(Number(process.env.PORT));
  console.log('Open Swagger at http://localhost:3002/docs');
}
bootstrap();