import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { JwtWsAdapter } from './auth/jwt-adapter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useWebSocketAdapter(new JwtWsAdapter(app, process.env.JWT_SECRET!));

  // Configuring Swagger for auto-generated OpenAPI docs
  const config = new DocumentBuilder()
    .setTitle('CodeFlow API')
    .setDescription('API for managing and executing code snippets')
    .setVersion('0.0.1')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap()
  .then(() => {
    console.log('Server started on port 3000');
  })
  .catch((error) => {
    console.error(error);
  });
