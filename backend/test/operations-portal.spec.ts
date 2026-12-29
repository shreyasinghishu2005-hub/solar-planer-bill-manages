import 'reflect-metadata';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Task 6: Installations, Finance, Subsidies, Service, Reports & Consumer Portal', () => {
  let app: INestApplication;
  let adminToken: string;
  let consumerToken: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    const adminLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'admin@solarplanner.local', password: 'Admin@123' })
      .expect(201);
    adminToken = adminLogin.body.accessToken;

    const consumerLogin = await request(app.getHttpServer())
      .post('/api/auth/consumer-login')
      .send({ identifier: 'CON-2026-0001', password: 'Solar@123' })
      .expect(201);
    consumerToken = consumerLogin.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it('records payment, generates GST invoice automatically, and updates project profitability', async () => {
    const lead = await request(app.getHttpServer())
      .post('/api/leads/public-enquiry')
      .send({
        source: 'WEBSITE',
        consumerName: 'Rajesh Sharma Finance Test',
        mobile: '9876543210',
        city: 'Bengaluru',
        consumerType: 'RESIDENTIAL',
        monthlyBill: 5000,
        estimatedKw: 5,
      })
      .expect(201);

    const conv = await request(app.getHttpServer())
      .post(`/api/leads/${lead.body.id}/convert`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        state: 'Karnataka',
        district: 'Bengaluru Urban',
        pinCode: '560102',
        fullAddress: '114 HSR Layout',
        systemType: 'ON_GRID',
      })
      .expect(201);

    const testProjectId = conv.body.project.id;

    const quote = await request(app.getHttpServer())
      .post('/api/quotations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        projectId: testProjectId,
        panelBrand: 'Waaree',
        panelSpecs: '545Wp',
        panelWattageWp: 545,
        panelQuantity: 10,
        inverterBrand: 'Sungrow 5kW',
        inverterCapacityKw: 5,
        mountingStructure: 'HDG RCC',
        cablesAndProtection: 'ACDB/DCDB',
        subtotalEquipment: 200000,
        installationCharge: 20000,
        transportCharge: 5000,
        gstRatePercent: 10,
        estimatedSubsidy: 78000,
        advanceAmount: 75000,
        validUntil: '2027-02-01',
        termsAndConditions: 'Standard',
      })
      .expect(201);

    const payRes = await request(app.getHttpServer())
      .post('/api/finance/payments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        projectId: testProjectId,
        paymentType: 'ADVANCE',
        amount: 75000,
        paymentMethod: 'UPI',
        notes: 'Booking advance',
      })
      .expect(201);

    expect(payRes.body.invoice.invoiceNumber).toBeDefined();
    expect(payRes.body.projectPaymentStatus).toBe('PARTIALLY_PAID');

    const remaining = quote.body.totalProjectCost - 75000;
    const finalPayRes = await request(app.getHttpServer())
      .post('/api/finance/payments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        projectId: testProjectId,
        paymentType: 'FINAL',
        amount: remaining,
        paymentMethod: 'BANK_TRANSFER',
        notes: 'Final settlement',
      })
      .expect(201);

    expect(finalPayRes.body.projectPaymentStatus).toBe('PAID');

    const financeSummary = await request(app.getHttpServer())
      .get('/api/finance/summary')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(financeSummary.body.totals.totalRevenue).toBeGreaterThan(0);
  });

  it('calculates PM Surya Ghar subsidy eligibility and retrieves live executive reports', async () => {
    const calc = await request(app.getHttpServer())
      .get('/api/subsidies/calculate?consumerType=RESIDENTIAL&systemType=ON_GRID&capacityKw=3')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(calc.body.eligibleSchemes[0].estimatedSubsidy).toBe(78000);

    const overview = await request(app.getHttpServer())
      .get('/api/reports/overview')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(overview.body.cards.consumers.total).toBeGreaterThanOrEqual(3);

    const analytics = await request(app.getHttpServer())
      .get('/api/reports/analytics')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(analytics.body.solarReports.plannedCapacityKw).toBeGreaterThan(0);
  });

  it('isolates Consumer Portal to own records and lets consumer raise ticket and simulate generation', async () => {
    const portalRes = await request(app.getHttpServer())
      .get('/api/portal/dashboard')
      .set('Authorization', `Bearer ${consumerToken}`)
      .expect(200);

    expect(portalRes.body.consumerCode).toBe('CON-2026-0001');
    const ownProjectId = portalRes.body.projects[0].id;

    // Consumer cannot access internal admin reports
    await request(app.getHttpServer())
      .get('/api/reports/overview')
      .set('Authorization', `Bearer ${consumerToken}`)
      .expect(403);

    // Consumer raises own complaint
    const ticketRes = await request(app.getHttpServer())
      .post('/api/portal/tickets')
      .set('Authorization', `Bearer ${consumerToken}`)
      .send({
        projectId: ownProjectId,
        category: 'LOW_GENERATION',
        priority: 'HIGH',
        description: 'Afternoon inverter output dropped briefly.',
      })
      .expect(201);
    expect(ticketRes.body.ticketNumber).toBeDefined();

    // Consumer simulates live inverter reading
    const simRes = await request(app.getHttpServer())
      .post(`/api/monitoring/simulate/${ownProjectId}`)
      .set('Authorization', `Bearer ${consumerToken}`)
      .expect(201);
    expect(simRes.body.powerKw).toBeGreaterThan(0);
  });
});
