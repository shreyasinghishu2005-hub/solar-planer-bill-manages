import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';

function createAuthRateLimiter(maxRequests = Number(process.env.AUTH_RATE_LIMIT_MAX || 120), windowMs = 60_000) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  const guardedPaths = new Set([
    '/api/auth/login',
    '/api/auth/consumer-login',
    '/api/auth/forgot-password',
    '/api/auth/verify-otp',
  ]);

  return (req: Request, res: Response, next: NextFunction) => {
    const cleanPath = req.path.replace(/^\/api\/v1\b/, '/api');
    if (req.method === 'POST' && guardedPaths.has(cleanPath)) {
      const key = `${req.ip || 'local'}:${cleanPath}`;
      const now = Date.now();
      const entry = buckets.get(key);
      if (!entry || entry.resetAt <= now) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
      } else {
        entry.count += 1;
        if (entry.count > maxRequests) {
          res.status(429).json({
            success: false,
            message: 'Too many authentication attempts. Please retry shortly.',
          });
          return;
        }
      }
    }
    next();
  };
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Rewrite /api/v1/* -> /api/* so both versioned and legacy paths work identically
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (req.url === '/api/v1' || req.url.startsWith('/api/v1/')) {
      req.url = req.url.replace(/^\/api\/v1\b/, '/api');
    }
    next();
  });

  app.use(createAuthRateLimiter());
  app.setGlobalPrefix('api');

  const origins = (process.env.CORS_ORIGIN || 'http://localhost:3000,http://127.0.0.1:3000')
    .split(',')
    .map((o) => o.trim());

  app.enableCors({
    origin: origins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Solar Planner ERP + CRM API')
    .setDescription(
      'Centralized Solar Business Management API (/api and /api/v1): Auth, Consumers, Leads, Electricity, Site Surveys, Solar Designs, Quotations, Orders, Projects, Installations, Inventory, Finance, Subsidies, Service/AMC, Analytics & Notifications',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(process.env.PORT || 4000);
  await app.listen(port, '127.0.0.1');
  console.log(`Solar Planner API listening on http://127.0.0.1:${port}/api & /api/v1 (Docs: /api/docs)`);
}

bootstrap();
