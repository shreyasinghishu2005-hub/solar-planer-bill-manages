import 'reflect-metadata';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Task 3: Auth, MFA, RBAC & Audit Logs', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects unauthenticated access to protected routes', async () => {
    await request(app.getHttpServer()).get('/api/access/employees').expect(401);
  });

  it('challenges MFA for privileged Super Admin and verifies login with MFA code', async () => {
    const challenge = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'superadmin@solarplanner.local', password: 'Admin@123' })
      .expect(201);

    expect(challenge.body.mfaRequired).toBe(true);

    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'superadmin@solarplanner.local', password: 'Admin@123', mfaCode: '654321' })
      .expect(201);

    expect(login.body.accessToken).toBeDefined();
    expect(login.body.user.role).toBe('SUPER_ADMIN');

    const audit = await request(app.getHttpServer())
      .get('/api/access/audit-logs')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);

    expect(Array.isArray(audit.body)).toBe(true);
    expect(audit.body.some((entry: { action: string }) => entry.action === 'STAFF_LOGIN')).toBe(true);
  });

  it('enforces RBAC so Sales Executive cannot read audit logs while Consumer login works', async () => {
    const salesLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'salesexec@solarplanner.local', password: 'Admin@123' })
      .expect(201);

    await request(app.getHttpServer())
      .get('/api/access/audit-logs')
      .set('Authorization', `Bearer ${salesLogin.body.accessToken}`)
      .expect(403);

    const consumerLogin = await request(app.getHttpServer())
      .post('/api/auth/consumer-login')
      .send({ identifier: 'CON-2026-0001', password: 'Solar@123' })
      .expect(201);

    expect(consumerLogin.body.user.role).toBe('CONSUMER');

    await request(app.getHttpServer())
      .get('/api/access/employees')
      .set('Authorization', `Bearer ${consumerLogin.body.accessToken}`)
      .expect(403);
  });
});
