import 'reflect-metadata';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Task 4: Consumers 360, Duplicate Guard, Leads, Site Surveys & Solar Calculator', () => {
  let app: INestApplication;
  let adminToken: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'admin@solarplanner.local', password: 'Admin@123' })
      .expect(201);
    adminToken = login.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it('prevents duplicate consumer creation by mobile or electricity connection number', async () => {
    await request(app.getHttpServer())
      .post('/api/consumers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Duplicate Rajesh',
        mobile: '9876543210',
        state: 'Karnataka',
        district: 'Bengaluru',
        city: 'Bengaluru',
        pinCode: '560102',
        fullAddress: 'Test Address',
        consumerType: 'RESIDENTIAL',
      })
      .expect(409);

    const check = await request(app.getHttpServer())
      .get('/api/consumers/check-duplicate?connectionNo=BES-88421009')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(check.body.duplicate).toBe(true);
    expect(check.body.consumer.consumerCode).toBe('CON-2026-0001');
  });

  it('returns Consumer 360 profile with multiple projects and exports CSV', async () => {
    const profile = await request(app.getHttpServer())
      .get('/api/consumers/CON-2026-0001')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(profile.body.projects.length).toBeGreaterThanOrEqual(2);
    expect(Array.isArray(profile.body.timeline)).toBe(true);

    const csv = await request(app.getHttpServer())
      .get('/api/consumers/export/csv')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(csv.text).toContain('CON-2026-0001');
  });

  it('captures public enquiry, matches existing consumer, converts to new project, logs survey, and calculates solar design with override', async () => {
    const leadRes = await request(app.getHttpServer())
      .post('/api/leads/public-enquiry')
      .send({
        source: 'WHATSAPP',
        consumerName: 'Rajesh Sharma Expansion',
        mobile: '9876543210',
        city: 'Bengaluru',
        consumerType: 'RESIDENTIAL',
        monthlyBill: 6500,
        estimatedKw: 6,
      })
      .expect(201);

    expect(leadRes.body.existingConsumerMatched).toBe(true);

    const convertRes = await request(app.getHttpServer())
      .post(`/api/leads/${leadRes.body.id}/convert`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        state: 'Karnataka',
        district: 'Bengaluru Urban',
        pinCode: '560102',
        fullAddress: '114 HSR Layout Sector 2',
        systemType: 'HYBRID',
      })
      .expect(201);

    expect(convertRes.body.reusedExistingConsumer).toBe(true);
    const projectId = convertRes.body.project.id;

    await request(app.getHttpServer())
      .post('/api/surveys')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        projectId,
        roofArea: 60,
        areaUnit: 'SQ_M',
        roofDirection: 'SOUTH',
        roofType: 'RCC',
        shadowPercentage: 4,
        gpsLat: 12.91,
        gpsLng: 77.64,
        monthlyUnitsKwh: 650,
        averageBillAmount: 5400,
        connectionType: 'THREE_PHASE',
      })
      .expect(201);

    const design = await request(app.getHttpServer())
      .post('/api/solar-calculator/designs')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        projectId,
        monthlyUnitsKwh: 650,
        monthlyBillAmount: 5400,
        availableRoofArea: 645,
        roofDirection: 'SOUTH',
        roofType: 'RCC',
        connectionType: 'THREE_PHASE',
        systemType: 'HYBRID',
        overrideCapacityKw: 6.0,
        engineeringNotes: 'Engineer bumped capacity for future EV charger load.',
      })
      .expect(201);

    expect(design.body.isManualOverride).toBe(true);
    expect(design.body.finalCapacityKw).toBe(6);
    expect(design.body.calcBatteryKwh).toBeGreaterThan(0);
  });
});
