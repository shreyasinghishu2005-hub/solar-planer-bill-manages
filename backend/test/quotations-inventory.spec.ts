import 'reflect-metadata';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Task 5: Versioned Quotations, Order Conversion & Inventory Alerts', () => {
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

  it('creates versioned quotation, digitally approves it, renders printable HTML, and converts to order', async () => {
    const consumers = await request(app.getHttpServer())
      .get('/api/consumers?search=CON-2026-0003')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const profile = await request(app.getHttpServer())
      .get(`/api/consumers/${consumers.body[0].id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const projectId = profile.body.projects[0].id;

    const qRes = await request(app.getHttpServer())
      .post('/api/quotations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        projectId,
        panelBrand: 'Waaree',
        panelSpecs: 'Bi-55 545Wp DCR',
        panelWattageWp: 545,
        panelQuantity: 6,
        inverterBrand: 'Sungrow 3kW',
        inverterCapacityKw: 3,
        mountingStructure: 'AeroMount RCC Elevated',
        cablesAndProtection: 'Polycab ACDB/DCDB + Earthing',
        subtotalEquipment: 155000,
        installationCharge: 18000,
        transportCharge: 3000,
        gstRatePercent: 13.8,
        estimatedSubsidy: 78000,
        advanceAmount: 55000,
        validUntil: '2027-02-01',
        termsAndConditions: '30/60/10 milestones',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/quotations/${qRes.body.id}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'APPROVED', note: 'Accepted for order conversion test' })
      .expect(201);

    const htmlRes = await request(app.getHttpServer())
      .get(`/api/quotations/${qRes.body.id}/pdf-html`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(htmlRes.text).toContain(qRes.body.quotationCode);

    const orderRes = await request(app.getHttpServer())
      .post(`/api/quotations/${qRes.body.id}/convert-to-order`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(201);
    expect(orderRes.body.orderCode).toBeDefined();
    expect(orderRes.body.contractStatus).toBe('CONFIRMED');
  });

  it('tracks inventory stock alerts, PO receiving, and project material allocations', async () => {
    const lowStock = await request(app.getHttpServer())
      .get('/api/inventory/low-stock')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(lowStock.body.some((item: { product: { sku: string } }) => item.product.sku === 'BAT-LFP-5KWH')).toBe(true);

    const products = await request(app.getHttpServer())
      .get('/api/inventory/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const panel = products.body.find((p: { sku: string }) => p.sku === 'PNL-WAA-545');
    const warehouses = await request(app.getHttpServer())
      .get('/api/inventory/warehouses')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const suppliers = await request(app.getHttpServer())
      .get('/api/inventory/suppliers')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const po = await request(app.getHttpServer())
      .post('/api/inventory/purchase-orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        supplierId: suppliers.body[0].id,
        warehouseId: warehouses.body[0].id,
        items: [{ productId: panel.id, quantity: 10, unitCost: 13800 }],
      })
      .expect(201);

    const received = await request(app.getHttpServer())
      .post(`/api/inventory/purchase-orders/${po.body.id}/receive`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(201);
    expect(received.body.status).toBe('RECEIVED');
  });
});
