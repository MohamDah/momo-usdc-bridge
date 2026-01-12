import { type INestApplication, ValidationPipe } from '@nestjs/common';

export function configureGlobalEnhancers(
  app: INestApplication,
): INestApplication {
  return app
    .useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
        forbidUnknownValues: true,
      }),
    )
    .enableShutdownHooks();
}
