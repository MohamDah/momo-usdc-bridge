import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureGlobalEnhancers } from './setup-app';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  configureGlobalEnhancers(app);

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
