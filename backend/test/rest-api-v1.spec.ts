import 'reflect-metadata';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Unified REST API v1 Architecture Endpoints (Modules A-P)', () => {
  let app: INestApplication;
  let adminToken: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use((req: Request, _res: Response, next: NextFunction) => {
      if (req.url === '/api/v1' || req.url.startsWith('/api/v1/')) {
        req.url = req.url.replace(/^\/api\/v1\b/, '/api');
      }
      next();
    });
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@solarplanner.local', password: 'Admin@123' })
      .expect(201);
    adminToken = loginRes.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it('supports /api/v1/consumers/search, sub-resources, notes, and /api/v1/electricity-details', async () => {
    const searchRes = await request(app.getHttpServer())
      .get('/api/v1/consumers/search?page=1&limit=5')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(Array.isArray(searchRes.body.items)).toBe(true);
    expect(searchRes.body.pagination.limit).toBe(5);
    const consumerId = searchRes.body.items[0].id;

    await request(app.getHttpServer())
      .get(`/api/v1/consumers/${consumerId}/projects`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/api/v1/consumers/${consumerId}/activity`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/consumers/${consumerId}/notes`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ note: 'Verified rooftop orientation via REST API v1' })
      .expect(201);

    const elecRes = await request(app.getHttpServer())
      .get(`/api/v1/electricity-details/${consumerId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(Array.isArray(elecRes.body)).toBe(true);
  });

  it('supports lead follow-ups, analytics, project tasks & timeline, maintenance visits, and notification preferences', async () => {
    const leadRes = await request(app.getHttpServer())
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        source: 'WEBSITE',
        consumerName: 'Sakura Solar Test',
        mobile: '9829012345',
        city: 'Jaipur',
        monthlyBill: 4800,
        estimatedKw: 5,
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/leads/${leadRes.body.id}/follow-ups`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ channel: 'PHONE', outcome: 'Site visit requested', notes: 'Scheduled call back' })
      .expect(201);

    const analyticsRes = await request(app.getHttpServer())
      .get('/api/v1/leads/analytics')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(analyticsRes.body.totalLeads).toBeGreaterThan(0);

    const projectsRes = await request(app.getHttpServer())
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const projectId = projectsRes.body[0].id;

    const taskRes = await request(app.getHttpServer())
      .post(`/api/v1/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Verify DC SPD earthing', priority: 'HIGH' })
      .expect(201);
    expect(taskRes.body.status).toBe('TODO');

    await request(app.getHttpServer())
      .patch(`/api/v1/projects/tasks/${taskRes.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'DONE' })
      .expect(200);

    const timelineRes = await request(app.getHttpServer())
      .get(`/api/v1/projects/${projectId}/timeline`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(Array.isArray(timelineRes.body.events)).toBe(true);

    const visitRes = await request(app.getHttpServer())
      .post('/api/v1/maintenance-visits')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ projectId, scheduledDate: '2027-02-01', notes: 'Quarterly cleaning visit' })
      .expect(201);
    expect(visitRes.body.visitCode).toBeDefined();

    const prefRes = await request(app.getHttpServer())
      .put('/api/v1/notifications/preferences')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ smsEnabled: true })
      .expect(200);
    expect(prefRes.body.smsEnabled).toBe(true);

    await request(app.getHttpServer())
      .get('/api/v1/analytics/dashboard')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('supports auth OTP verification, session listing/revocation, and consumer self-registration', async () => {
    const regPhone = `98${Date.now().toString().slice(-8)}`;
    const regRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ name: 'Ananya Verma', phone: regPhone, password: 'Password@123', city: 'Jaipur' })
      .expect(201);
    expect(regRes.body.consumerCode).toBeDefined();

    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-otp')
      .send({ identifier: regPhone, otp: '654321' })
      .expect(201);

    const sessionsRes = await request(app.getHttpServer())
      .get('/api/v1/auth/sessions')
      .set('Authorization', `Bearer ${regRes.body.accessToken}`)
      .expect(200);
    expect(sessionsRes.body.length).toBeGreaterThan(0);

    await request(app.getHttpServer())
      .delete(`/api/v1/auth/sessions/${sessionsRes.body[0].id}`)
      .set('Authorization', `Bearer ${regRes.body.accessToken}`)
      .expect(200);
  });
});
