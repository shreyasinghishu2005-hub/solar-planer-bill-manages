import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export async function seedDatabase() {
  const existingBranch = await prisma.branch.findFirst({ where: { code: 'HQ-BLR' } });
  if (existingBranch) {
    console.log('Seed already present; skipping duplicate seed.');
    return;
  }

  const staffPasswordHash = await bcrypt.hash('Admin@123', 10);
  const consumerPasswordHash = await bcrypt.hash('Solar@123', 10);

  // 1. Branches
  const hqBranch = await prisma.branch.create({
    data: {
      code: 'HQ-BLR',
      name: 'Solar Planner HQ — Bengaluru',
      city: 'Bengaluru',
      state: 'Karnataka',
      address: '42 Outer Ring Road, Bellandur, Bengaluru 560103',
      phone: '+91-80-4120-9000',
      email: 'hq@solarplanner.local',
    },
  });

  const westBranch = await prisma.branch.create({
    data: {
      code: 'BR-PUN',
      name: 'Solar Planner West — Pune',
      city: 'Pune',
      state: 'Maharashtra',
      address: '18 Baner Road, Pune 411045',
      phone: '+91-20-6789-4100',
      email: 'pune@solarplanner.local',
    },
  });

  // 2. Employees across all 9 staff roles
  const employeesData = [
    { code: 'EMP-0001', name: 'Aarav Mehta', email: 'superadmin@solarplanner.local', phone: '9800000001', role: 'SUPER_ADMIN', branchId: hqBranch.id, mfaEnabled: true },
    { code: 'EMP-0002', name: 'Priya Nair', email: 'admin@solarplanner.local', phone: '9800000002', role: 'ADMIN', branchId: hqBranch.id, mfaEnabled: false },
    { code: 'EMP-0003', name: 'Rohan Kulkarni', email: 'salesmgr@solarplanner.local', phone: '9800000003', role: 'SALES_MANAGER', branchId: hqBranch.id, mfaEnabled: false },
    { code: 'EMP-0004', name: 'Neha Verma', email: 'salesexec@solarplanner.local', phone: '9800000004', role: 'SALES_EXECUTIVE', branchId: westBranch.id, mfaEnabled: false },
    { code: 'EMP-0005', name: 'Vikram Iyer', email: 'survey@solarplanner.local', phone: '9800000005', role: 'SURVEY_ENGINEER', branchId: hqBranch.id, mfaEnabled: false },
    { code: 'EMP-0006', name: 'Karan Deshmukh', email: 'pm@solarplanner.local', phone: '9800000006', role: 'PROJECT_MANAGER', branchId: hqBranch.id, mfaEnabled: false },
    { code: 'EMP-0007', name: 'Suresh Gowda', email: 'installer@solarplanner.local', phone: '9800000007', role: 'INSTALLATION_TEAM', branchId: hqBranch.id, mfaEnabled: false },
    { code: 'EMP-0008', name: 'Ananya Rao', email: 'accounts@solarplanner.local', phone: '9800000008', role: 'ACCOUNTANT', branchId: hqBranch.id, mfaEnabled: true },
    { code: 'EMP-0009', name: 'Deepak Joshi', email: 'service@solarplanner.local', phone: '9800000009', role: 'SERVICE_MANAGER', branchId: hqBranch.id, mfaEnabled: false },
  ];

  const empMap: Record<string, string> = {};
  for (const emp of employeesData) {
    const created = await prisma.employee.create({
      data: {
        employeeCode: emp.code,
        name: emp.name,
        email: emp.email,
        phone: emp.phone,
        passwordHash: staffPasswordHash,
        role: emp.role,
        branchId: emp.branchId,
        mfaEnabled: emp.mfaEnabled,
      },
    });
    empMap[emp.role] = created.id;
  }

  // 3. Warehouses, Suppliers & Products
  const whMain = await prisma.warehouse.create({
    data: { code: 'WH-BLR-01', name: 'Bengaluru Central Warehouse', city: 'Bengaluru', branchId: hqBranch.id },
  });
  const whPune = await prisma.warehouse.create({
    data: { code: 'WH-PUN-01', name: 'Pune Regional Depot', city: 'Pune', branchId: westBranch.id },
  });

  const supplier = await prisma.supplier.create({
    data: {
      name: 'SunPeak Photovoltaic Distributors Pvt Ltd',
      contactPerson: 'Rajiv Bansal',
      phone: '9820098200',
      email: 'orders@sunpeak.example',
      gstNumber: '29AABCS1429B1Z5',
      address: 'Peenya Industrial Area, Phase 2, Bengaluru',
    },
  });

  const pPanel = await prisma.product.create({
    data: {
      sku: 'PNL-WAA-545',
      category: 'SOLAR_PANEL',
      brand: 'Waaree',
      model: 'Bi-55 545Wp Mono PERC',
      name: 'Waaree 545Wp Bifacial Mono-PERC Panel',
      wattageOrCapacity: '545 Wp',
      unit: 'PCS',
      unitPrice: 14800,
      gstPercent: 12,
      warrantyMonths: 300,
      reorderLevel: 20,
      specifications: '21.3% efficiency, DCR compliant, IP68 junction box',
    },
  });

  const pInverter = await prisma.product.create({
    data: {
      sku: 'INV-SGR-5KW',
      category: 'INVERTER',
      brand: 'Sungrow',
      model: 'SG5.0RS',
      name: 'Sungrow 5kW Single-Phase On-Grid Inverter',
      wattageOrCapacity: '5 kW',
      unit: 'PCS',
      unitPrice: 46000,
      gstPercent: 12,
      warrantyMonths: 84,
      reorderLevel: 5,
      specifications: 'Dual MPPT, AFCI, built-in Wi-Fi monitoring stick',
    },
  });

  const pBattery = await prisma.product.create({
    data: {
      sku: 'BAT-LFP-5KWH',
      category: 'BATTERY',
      brand: 'Luminous',
      model: 'LiFePO4 5.12kWh',
      name: 'Luminous 48V 100Ah LFP Solar Battery',
      wattageOrCapacity: '5.12 kWh',
      unit: 'PCS',
      unitPrice: 88000,
      gstPercent: 18,
      warrantyMonths: 60,
      reorderLevel: 4,
      specifications: '6000 cycles @ 80% DoD, smart BMS',
    },
  });

  const pMount = await prisma.product.create({
    data: {
      sku: 'MNT-HDG-1KW',
      category: 'MOUNTING_STRUCTURE',
      brand: 'AeroMount',
      model: 'HDG Elevated RCC 1kW Kit',
      name: 'Hot-Dip Galvanized RCC Mounting Structure (per kW)',
      wattageOrCapacity: '1 kW Set',
      unit: 'SET',
      unitPrice: 4200,
      gstPercent: 18,
      warrantyMonths: 120,
      reorderLevel: 15,
      specifications: '160 km/h wind speed certified, SS304 fasteners',
    },
  });

  const pElec = await prisma.product.create({
    data: {
      sku: 'ELC-ACDC-BOS',
      category: 'ELECTRICAL_ITEM',
      brand: 'Polycab / Havells',
      model: 'ACDB + DCDB + 4sqmm DC Cable Kit',
      name: 'Complete ACDB/DCDB SPD & Solar Cable Kit',
      wattageOrCapacity: 'Up to 10 kW',
      unit: 'KIT',
      unitPrice: 9500,
      gstPercent: 18,
      warrantyMonths: 24,
      reorderLevel: 8,
      specifications: 'Type-2 SPD, MCB, MC4 connectors, UV DC cable',
    },
  });

  const pAccessory = await prisma.product.create({
    data: {
      sku: 'ACC-EARTH-LA',
      category: 'ACCESSORY',
      brand: 'TruePower',
      model: '3-Pit Chemical Earthing + LA',
      name: 'Copper Chemical Earthing & Lightning Arrester Kit',
      wattageOrCapacity: 'Standard',
      unit: 'KIT',
      unitPrice: 7800,
      gstPercent: 18,
      warrantyMonths: 36,
      reorderLevel: 6,
      specifications: '3x Copper bonded rods, backfill compound, ESE arrester',
    },
  });

  await prisma.inventoryStock.createMany({
    data: [
      { productId: pPanel.id, warehouseId: whMain.id, availableQuantity: 112, reservedQuantity: 18, damagedQuantity: 1 },
      { productId: pInverter.id, warehouseId: whMain.id, availableQuantity: 9, reservedQuantity: 2, damagedQuantity: 0 },
      { productId: pBattery.id, warehouseId: whMain.id, availableQuantity: 2, reservedQuantity: 0, damagedQuantity: 0 }, // triggers low-stock alert!
      { productId: pMount.id, warehouseId: whMain.id, availableQuantity: 34, reservedQuantity: 5, damagedQuantity: 0 },
      { productId: pElec.id, warehouseId: whMain.id, availableQuantity: 14, reservedQuantity: 2, damagedQuantity: 0 },
      { productId: pAccessory.id, warehouseId: whMain.id, availableQuantity: 11, reservedQuantity: 1, damagedQuantity: 0 },
      { productId: pPanel.id, warehouseId: whPune.id, availableQuantity: 45, reservedQuantity: 0, damagedQuantity: 0 },
    ],
  });

  await prisma.productSerial.createMany({
    data: [
      { productId: pPanel.id, warehouseId: whMain.id, serialNumber: 'WAA-545-2026-00101', status: 'INSTALLED' },
      { productId: pPanel.id, warehouseId: whMain.id, serialNumber: 'WAA-545-2026-00102', status: 'INSTALLED' },
      { productId: pInverter.id, warehouseId: whMain.id, serialNumber: 'SGR-5K-2026-8812', status: 'INSTALLED' },
      { productId: pInverter.id, warehouseId: whMain.id, serialNumber: 'SGR-5K-2026-8813', status: 'IN_STOCK' },
    ],
  });

  await prisma.purchaseOrder.create({
    data: {
      poNumber: 'PO-2026-0001',
      supplierId: supplier.id,
      warehouseId: whMain.id,
      status: 'RECEIVED',
      totalAmount: 540000,
      expectedDate: new Date('2026-11-10'),
      receivedDate: new Date('2026-11-12'),
      items: {
        create: [
          { productId: pPanel.id, quantity: 30, unitCost: 13800 },
          { productId: pInverter.id, quantity: 3, unitCost: 42000 },
        ],
      },
    },
  });

  // 4. Configurable Subsidy Schemes
  const pmSuryaGhar = await prisma.subsidyScheme.create({
    data: {
      code: 'PM-SURYA-GHAR-RES',
      name: 'PM Surya Ghar: Muft Bijli Yojana (Configurable)',
      consumerCategory: 'RESIDENTIAL',
      systemType: 'ON_GRID',
      maxEligibleKw: 10,
      rateFirst2Kw: 30000,
      rateUpTo3Kw: 18000,
      maxSubsidyCap: 78000,
      rulesDescription: '₹30,000/kW up to 2 kW + ₹18,000/kW for 2–3 kW (max ₹78,000). Requires DCR panels and residential grid-tied connection. Verify against latest MNRE guidelines.',
      isActive: true,
    },
  });

  await prisma.subsidyScheme.create({
    data: {
      code: 'STATE-INST-GREEN-01',
      name: 'Institutional Green Campus Capital Incentive',
      consumerCategory: 'INSTITUTIONAL',
      systemType: 'ALL',
      maxEligibleKw: 50,
      rateFirst2Kw: 15000,
      rateUpTo3Kw: 12000,
      maxSubsidyCap: 150000,
      rulesDescription: 'State capital grant for schools, hospitals, and non-profit campuses. Subject to state nodal agency sanction.',
      isActive: true,
    },
  });

  // 5. Consumers (Centralized Customer Database)
  const consumer1 = await prisma.consumer.create({
    data: {
      consumerCode: 'CON-2026-0001',
      name: 'Rajesh Sharma',
      mobile: '9876543210',
      email: 'consumer@solarplanner.local',
      passwordHash: consumerPasswordHash,
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      city: 'Bengaluru',
      pinCode: '560102',
      fullAddress: '114 HSR Layout Sector 2, Bengaluru',
      consumerType: 'RESIDENTIAL',
      solarRequirementKw: 5,
      mountingPreference: 'ROOFTOP',
      roofAreaSqFt: 650,
      roofType: 'RCC',
      ownershipType: 'OWNED',
      estimatedBudget: 310000,
      paymentStatus: 'PAID',
      branchId: hqBranch.id,
      assignedEmployeeId: empMap['SALES_MANAGER'],
      electricityDetails: {
        create: {
          discom: 'BESCOM',
          connectionNo: 'BES-88421009',
          connectionType: 'THREE_PHASE',
          monthlyUnitsKwh: 580,
          averageBillAmount: 4850,
          sanctionedLoadKw: 6,
          tariffPerUnit: 8.36,
        },
      },
    },
  });

  const consumer2 = await prisma.consumer.create({
    data: {
      consumerCode: 'CON-2026-0002',
      name: 'Apex Precision Packaging Pvt Ltd',
      mobile: '9845011223',
      email: 'facilities@apexpack.example',
      passwordHash: consumerPasswordHash,
      state: 'Maharashtra',
      district: 'Pune',
      city: 'Pune',
      pinCode: '411026',
      fullAddress: 'Plot 27 MIDC Bhosari, Pune',
      consumerType: 'INDUSTRIAL',
      solarRequirementKw: 25,
      mountingPreference: 'ROOFTOP',
      roofAreaSqFt: 3200,
      roofType: 'METAL',
      ownershipType: 'OWNED',
      estimatedBudget: 1250000,
      paymentStatus: 'PARTIALLY_PAID',
      branchId: westBranch.id,
      assignedEmployeeId: empMap['SALES_EXECUTIVE'],
      electricityDetails: {
        create: {
          discom: 'MSEDCL',
          connectionNo: 'MSED-44192011',
          connectionType: 'THREE_PHASE',
          monthlyUnitsKwh: 3200,
          averageBillAmount: 31400,
          sanctionedLoadKw: 40,
          tariffPerUnit: 9.81,
        },
      },
    },
  });

  const consumer3 = await prisma.consumer.create({
    data: {
      consumerCode: 'CON-2026-0003',
      name: 'Dr. Kavita Deshpande',
      mobile: '9911223344',
      email: 'kavita.d@example.com',
      passwordHash: consumerPasswordHash,
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      city: 'Bengaluru',
      pinCode: '560038',
      fullAddress: '29 Indiranagar 12th Main, Bengaluru',
      consumerType: 'RESIDENTIAL',
      solarRequirementKw: 3,
      mountingPreference: 'ROOFTOP',
      roofAreaSqFt: 420,
      roofType: 'RCC',
      ownershipType: 'OWNED',
      estimatedBudget: 210000,
      paymentStatus: 'UNPAID',
      branchId: hqBranch.id,
      assignedEmployeeId: empMap['SALES_MANAGER'],
      electricityDetails: {
        create: {
          discom: 'BESCOM',
          connectionNo: 'BES-77231044',
          connectionType: 'SINGLE_PHASE',
          monthlyUnitsKwh: 360,
          averageBillAmount: 2950,
          sanctionedLoadKw: 4,
          tariffPerUnit: 8.19,
        },
      },
    },
  });

  // 6. Leads
  await prisma.lead.createMany({
    data: [
      {
        leadCode: 'LD-2026-0001',
        source: 'WEBSITE',
        status: 'WON',
        aiCategory: 'SUBSIDY_ELIGIBLE',
        aiScore: 94,
        notes: 'Converted to CON-2026-0001 5kW rooftop project.',
        consumerName: 'Rajesh Sharma',
        mobile: '9876543210',
        email: 'consumer@solarplanner.local',
        city: 'Bengaluru',
        consumerType: 'RESIDENTIAL',
        monthlyBill: 4850,
        estimatedKw: 5,
        consumerId: consumer1.id,
        assignedToId: empMap['SALES_MANAGER'],
        branchId: hqBranch.id,
      },
      {
        leadCode: 'LD-2026-0002',
        source: 'WHATSAPP',
        status: 'SURVEY_SCHEDULED',
        aiCategory: 'SUBSIDY_ELIGIBLE',
        aiScore: 86,
        notes: 'Requested PM Surya Ghar 3kW quotation after site visit.',
        nextFollowUpAt: new Date('2026-12-31T10:30:00Z'),
        consumerName: 'Dr. Kavita Deshpande',
        mobile: '9911223344',
        email: 'kavita.d@example.com',
        city: 'Bengaluru',
        consumerType: 'RESIDENTIAL',
        monthlyBill: 2950,
        estimatedKw: 3,
        consumerId: consumer3.id,
        assignedToId: empMap['SALES_MANAGER'],
        branchId: hqBranch.id,
      },
      {
        leadCode: 'LD-2026-0003',
        source: 'PHONE',
        status: 'NEW',
        aiCategory: 'COMMERCIAL_HIGH_LOAD',
        aiScore: 91,
        notes: 'Cold storage facility looking for 30kW on-grid solar.',
        nextFollowUpAt: new Date('2026-12-30T11:00:00Z'),
        consumerName: 'FreshVault Logistics',
        mobile: '9739001122',
        email: 'ops@freshvault.example',
        city: 'Bengaluru',
        consumerType: 'COMMERCIAL',
        monthlyBill: 42000,
        estimatedKw: 30,
        assignedToId: empMap['SALES_EXECUTIVE'],
        branchId: hqBranch.id,
      },
    ],
  });

  // 7. Projects — Consumer 1 has TWO projects (demonstrating One Consumer -> Multiple Projects!)
  const project1 = await prisma.project.create({
    data: {
      projectCode: 'PRJ-2026-0001',
      title: 'Rajesh Sharma — 5.45 kW Rooftop On-Grid',
      consumerId: consumer1.id,
      branchId: hqBranch.id,
      assignedManagerId: empMap['PROJECT_MANAGER'],
      status: 'AFTER_SALES',
      systemType: 'ON_GRID',
      capacityKw: 5.45,
      totalContractValue: 315000,
      paymentStatus: 'PAID',
      startDate: new Date('2026-10-01'),
      targetCompletionDate: new Date('2026-11-15'),
      actualCompletionDate: new Date('2026-11-10'),
    },
  });

  const project1Expansion = await prisma.project.create({
    data: {
      projectCode: 'PRJ-2026-0002',
      title: 'Rajesh Sharma — 5.12 kWh Hybrid Battery Backup Upgrade',
      consumerId: consumer1.id,
      branchId: hqBranch.id,
      assignedManagerId: empMap['PROJECT_MANAGER'],
      status: 'QUOTATION',
      systemType: 'HYBRID',
      capacityKw: 3,
      totalContractValue: 132000,
      paymentStatus: 'UNPAID',
      startDate: new Date('2026-12-18'),
    },
  });

  const project2 = await prisma.project.create({
    data: {
      projectCode: 'PRJ-2026-0003',
      title: 'Apex Precision Packaging — 25 kW Industrial Shed Solar',
      consumerId: consumer2.id,
      branchId: westBranch.id,
      assignedManagerId: empMap['PROJECT_MANAGER'],
      status: 'INSTALLATION',
      systemType: 'ON_GRID',
      capacityKw: 25.07,
      totalContractValue: 1185000,
      paymentStatus: 'PARTIALLY_PAID',
      startDate: new Date('2026-12-01'),
      targetCompletionDate: new Date('2027-01-12'),
    },
  });

  const project3 = await prisma.project.create({
    data: {
      projectCode: 'PRJ-2026-0004',
      title: 'Dr. Kavita Deshpande — 3.27 kW Residential Solar',
      consumerId: consumer3.id,
      branchId: hqBranch.id,
      assignedManagerId: empMap['SURVEY_ENGINEER'],
      status: 'SITE_SURVEY',
      systemType: 'ON_GRID',
      capacityKw: 3.27,
      totalContractValue: 0,
      paymentStatus: 'UNPAID',
    },
  });

  // 8. Site Surveys & Solar Designs
  const survey1 = await prisma.siteSurvey.create({
    data: {
      surveyCode: 'SRV-2026-0001',
      projectId: project1.id,
      engineerId: empMap['SURVEY_ENGINEER'],
      roofAreaSqFt: 650,
      roofDirection: 'SOUTH',
      roofType: 'RCC',
      shadowPercentage: 3,
      gpsLat: 12.9121,
      gpsLng: 77.6446,
      monthlyUnitsKwh: 580,
      averageBillAmount: 4850,
      connectionType: 'THREE_PHASE',
      notes: 'Clear south-facing parapet roof; elevated 1.2m HDG structure recommended.',
      status: 'COMPLETED',
    },
  });

  const design1 = await prisma.solarDesign.create({
    data: {
      designCode: 'DSN-2026-0001',
      projectId: project1.id,
      surveyId: survey1.id,
      version: 1,
      monthlyUnitsKwh: 580,
      monthlyBillAmount: 4850,
      availableRoofAreaSqFt: 650,
      roofDirection: 'SOUTH',
      roofType: 'RCC',
      connectionType: 'THREE_PHASE',
      systemType: 'ON_GRID',
      panelWattageWp: 545,
      shadowPercentage: 3,
      calcRecommendedKw: 5.0,
      calcPanelCount: 10,
      calcInverterKw: 5,
      calcBatteryKwh: 0,
      calcRequiredAreaSqFt: 450,
      calcMonthlyGenKwh: 634.4,
      calcAnnualGenKwh: 7612.8,
      calcMonthlySavings: 4850,
      calcAnnualSavings: 58200,
      calcPaybackYears: 4.07,
      calcCo2OffsetTonsYr: 6.24,
      finalCapacityKw: 5.45,
      finalPanelCount: 10,
      finalInverterKw: 5,
      finalBatteryKwh: 0,
      isManualOverride: false,
      engineeringNotes: '10x 545Wp Waaree DCR panels paired with Sungrow 5kW on-grid inverter.',
      designedById: empMap['SURVEY_ENGINEER'],
    },
  });

  // 9. Quotations & Orders
  const quote1 = await prisma.quotation.create({
    data: {
      quotationCode: 'QT-2026-0001',
      projectId: project1.id,
      consumerId: consumer1.id,
      designId: design1.id,
      version: 1,
      status: 'CONVERTED',
      panelBrand: 'Waaree',
      panelSpecs: 'Bi-55 Mono PERC Bifacial DCR',
      panelWattageWp: 545,
      panelQuantity: 10,
      inverterBrand: 'Sungrow SG5.0RS',
      inverterCapacityKw: 5,
      mountingStructure: 'AeroMount HDG Elevated RCC Structure',
      cablesAndProtection: 'Polycab 4sqmm DC + ACDB/DCDB Type-2 SPD + 3-Pit Earthing',
      subtotalEquipment: 245000,
      installationCharge: 26000,
      transportCharge: 5796,
      gstRatePercent: 13.8,
      gstAmount: 38204,
      estimatedSubsidy: 78000,
      totalProjectCost: 315000,
      netCostAfterSubsidy: 237000,
      advanceAmount: 95000,
      remainingAmount: 220000,
      validUntil: new Date('2026-11-01'),
      termsAndConditions: '30% advance on order, 60% on material delivery, 10% post net-metering commissioning.',
      consumerDecisionAt: new Date('2026-10-05'),
      consumerDecisionNote: 'Approved digitally by Rajesh Sharma.',
      createdById: empMap['SALES_MANAGER'],
    },
  });

  await prisma.quotation.create({
    data: {
      quotationCode: 'QT-2026-0002',
      projectId: project1Expansion.id,
      consumerId: consumer1.id,
      version: 1,
      status: 'SENT',
      panelBrand: 'Waaree',
      panelSpecs: 'Existing 5.45kW Array Integration',
      panelWattageWp: 545,
      panelQuantity: 0,
      inverterBrand: 'Deye 5kW Hybrid',
      inverterCapacityKw: 5,
      batteryDetails: 'Luminous 5.12 kWh LiFePO4 Bank',
      mountingStructure: 'Wall-mounted Battery Rack',
      cablesAndProtection: 'DC Breaker + Battery Interconnect Kit',
      subtotalEquipment: 102000,
      installationCharge: 12000,
      transportCharge: 2000,
      gstRatePercent: 13.8,
      gstAmount: 16000,
      estimatedSubsidy: 0,
      totalProjectCost: 132000,
      netCostAfterSubsidy: 132000,
      advanceAmount: 40000,
      remainingAmount: 92000,
      validUntil: new Date('2027-01-20'),
      termsAndConditions: '50% advance, 50% on commissioning.',
      createdById: empMap['SALES_MANAGER'],
    },
  });

  const quoteApex = await prisma.quotation.create({
    data: {
      quotationCode: 'QT-2026-0003',
      projectId: project2.id,
      consumerId: consumer2.id,
      version: 1,
      status: 'CONVERTED',
      panelBrand: 'Waaree',
      panelSpecs: 'Bi-55 Mono PERC 545Wp',
      panelWattageWp: 545,
      panelQuantity: 46,
      inverterBrand: 'Sungrow SG25CX',
      inverterCapacityKw: 25,
      mountingStructure: 'Non-penetrating Standing Seam Metal Clamp Rail',
      cablesAndProtection: 'Industrial ACDB + DCDB + Lightning Protection',
      subtotalEquipment: 945000,
      installationCharge: 85000,
      transportCharge: 11300,
      gstRatePercent: 13.8,
      gstAmount: 143700,
      estimatedSubsidy: 0,
      totalProjectCost: 1185000,
      netCostAfterSubsidy: 1185000,
      advanceAmount: 355500,
      remainingAmount: 829500,
      validUntil: new Date('2026-12-15'),
      termsAndConditions: 'Commercial turnkey EPC milestones: 30% / 50% / 20%.',
      consumerDecisionAt: new Date('2026-12-02'),
      createdById: empMap['SALES_EXECUTIVE'],
    },
  });

  const order1 = await prisma.order.create({
    data: {
      orderCode: 'ORD-2026-0001',
      projectId: project1.id,
      consumerId: consumer1.id,
      quotationId: quote1.id,
      contractStatus: 'COMPLETED',
      contractAmount: 315000,
      advanceRequired: 95000,
      advancePaid: 95000,
      contractNotes: 'Turnkey rooftop solar contract with BESCOM net metering.',
    },
  });

  const order2 = await prisma.order.create({
    data: {
      orderCode: 'ORD-2026-0002',
      projectId: project2.id,
      consumerId: consumer2.id,
      quotationId: quoteApex.id,
      contractStatus: 'IN_EXECUTION',
      contractAmount: 1185000,
      advanceRequired: 355500,
      advancePaid: 500000,
      contractNotes: 'Industrial metal roof turnkey installation.',
    },
  });

  // 10. Installations
  await prisma.installation.create({
    data: {
      installationCode: 'INS-2026-0001',
      projectId: project1.id,
      projectManagerId: empMap['PROJECT_MANAGER'],
      technicianTeam: 'Suresh Gowda, Mahesh K., Arun R.',
      scheduledDate: new Date('2026-11-04T09:00:00Z'),
      progressStatus: 'COMPLETED',
      netMeterSerial: 'BES-NM-904412',
      inverterSerial: 'SGR-5K-2026-8812',
      commissioningDate: new Date('2026-11-10T15:30:00Z'),
      handoverNotes: 'All DC string Voc, earthing resistance (<1.4 ohm), and anti-islanding tests passed.',
      certificateCode: 'CERT-2026-0001',
      checklistJson: JSON.stringify([
        { item: 'Roof waterproofing & anchor torque check', passed: true },
        { item: 'DC string polarity & open-circuit voltage check', passed: true },
        { item: 'AC/DC SPD & earthing resistance < 2 ohm', passed: true },
        { item: 'Bi-directional net meter synchronization', passed: true },
        { item: 'Consumer app handover & safety briefing', passed: true },
      ]),
      photosJson: JSON.stringify([
        { stage: 'BEFORE', label: 'South RCC roof pre-install view', capturedAt: '2026-11-04' },
        { stage: 'DURING', label: 'HDG structure & rail mounting', capturedAt: '2026-11-05' },
        { stage: 'AFTER', label: 'Commissioned 5.45kW array & Sungrow inverter', capturedAt: '2026-11-10' },
      ]),
    },
  });

  await prisma.installation.create({
    data: {
      installationCode: 'INS-2026-0002',
      projectId: project2.id,
      projectManagerId: empMap['PROJECT_MANAGER'],
      technicianTeam: 'Suresh Gowda, Pune Crew B',
      scheduledDate: new Date('2026-12-28T08:30:00Z'),
      progressStatus: 'IN_PROGRESS',
      checklistJson: JSON.stringify([
        { item: 'Standing-seam clamp placement', passed: true },
        { item: 'Module array mounting (46 panels)', passed: false },
        { item: '25kW inverter & ACDB termination', passed: false },
      ]),
      photosJson: JSON.stringify([
        { stage: 'BEFORE', label: 'MIDC shed roof pre-work', capturedAt: '2026-12-27' },
      ]),
    },
  });

  // 11. Payments, Invoices & Expenses
  const pay1 = await prisma.payment.create({
    data: {
      paymentCode: 'PAY-2026-0001',
      projectId: project1.id,
      consumerId: consumer1.id,
      orderId: order1.id,
      paymentType: 'ADVANCE',
      amount: 95000,
      paymentMethod: 'UPI',
      transactionRef: 'UTR-6612098412',
      status: 'PAID',
      paidAt: new Date('2026-10-06'),
      recordedById: empMap['ACCOUNTANT'],
      notes: '30% booking advance',
    },
  });

  const pay2 = await prisma.payment.create({
    data: {
      paymentCode: 'PAY-2026-0002',
      projectId: project1.id,
      consumerId: consumer1.id,
      orderId: order1.id,
      paymentType: 'FINAL',
      amount: 220000,
      paymentMethod: 'BANK_TRANSFER',
      transactionRef: 'NEFT-8841203190',
      status: 'PAID',
      paidAt: new Date('2026-11-11'),
      recordedById: empMap['ACCOUNTANT'],
      notes: 'Final commissioning balance cleared',
    },
  });

  const pay3 = await prisma.payment.create({
    data: {
      paymentCode: 'PAY-2026-0003',
      projectId: project2.id,
      consumerId: consumer2.id,
      orderId: order2.id,
      paymentType: 'ADVANCE',
      amount: 500000,
      paymentMethod: 'BANK_TRANSFER',
      transactionRef: 'RTGS-9012441122',
      status: 'PAID',
      paidAt: new Date('2026-12-05'),
      recordedById: empMap['ACCOUNTANT'],
      notes: 'Advance + dispatch installment',
    },
  });

  await prisma.invoice.createMany({
    data: [
      { invoiceNumber: 'INV-2026-0001', projectId: project1.id, consumerId: consumer1.id, paymentId: pay1.id, subtotal: 83480, gstAmount: 11520, totalAmount: 95000, status: 'PAID' },
      { invoiceNumber: 'INV-2026-0002', projectId: project1.id, consumerId: consumer1.id, paymentId: pay2.id, subtotal: 193322, gstAmount: 26678, totalAmount: 220000, status: 'PAID' },
      { invoiceNumber: 'INV-2026-0003', projectId: project2.id, consumerId: consumer2.id, paymentId: pay3.id, subtotal: 439367, gstAmount: 60633, totalAmount: 500000, status: 'PAID' },
    ],
  });

  await prisma.expense.createMany({
    data: [
      { projectId: project1.id, category: 'MATERIAL', description: '10x Waaree 545Wp + Sungrow 5kW + BOS', amount: 218000, vendorName: 'SunPeak Distributors', recordedById: empMap['ACCOUNTANT'] },
      { projectId: project1.id, category: 'LABOR', description: 'Installation crew & net-metering liaison', amount: 24500, vendorName: 'In-house Crew', recordedById: empMap['ACCOUNTANT'] },
      { projectId: project2.id, category: 'MATERIAL', description: '46x Waaree panels & clamps batch 1', amount: 650000, vendorName: 'SunPeak Distributors', recordedById: empMap['ACCOUNTANT'] },
    ],
  });

  // 12. Subsidy Application
  await prisma.subsidyApplication.create({
    data: {
      applicationRef: 'PMSG-KA-2026-44109',
      projectId: project1.id,
      consumerId: consumer1.id,
      schemeId: pmSuryaGhar.id,
      discomName: 'BESCOM',
      submissionDate: new Date('2026-11-12'),
      applicationStatus: 'APPROVED',
      inspectionStatus: 'PASSED',
      subsidyAmountEstimated: 78000,
      subsidyAmountApproved: 78000,
      disbursedAmount: 0,
      requiredDocsJson: JSON.stringify(['Electricity Bill', 'Aadhaar ID', 'Cancelled Cheque', 'Net Meter Commissioning Report', 'DCR Panel Certificate']),
      notes: 'BESCOM technical inspection passed; bank DBT disbursement queued.',
    },
  });

  // 13. Service Tickets, Warranties, AMC & Generation Logs
  await prisma.serviceTicket.create({
    data: {
      ticketNumber: 'TKT-2026-0001',
      consumerId: consumer1.id,
      projectId: project1.id,
      category: 'CLEANING',
      priority: 'MEDIUM',
      severity: 'MINOR',
      description: 'Quarterly preventive panel cleaning and Wi-Fi logger signal check.',
      status: 'ASSIGNED',
      assignedTechnicianId: empMap['INSTALLATION_TEAM'],
      visitScheduledAt: new Date('2027-01-05T10:00:00Z'),
    },
  });

  await prisma.warranty.createMany({
    data: [
      {
        warrantyCode: 'WRN-2026-0001',
        consumerId: consumer1.id,
        projectId: project1.id,
        itemType: 'SOLAR_PANEL',
        brandOrModel: 'Waaree Bi-55 545Wp (10 Nos)',
        serialNumber: 'WAA-545-2026-00101..110',
        startDate: new Date('2026-11-10'),
        expiryDate: new Date('2051-11-10'),
        terms: '25-year linear performance warranty (84.8% @ Year 25)',
        status: 'ACTIVE',
      },
      {
        warrantyCode: 'WRN-2026-0002',
        consumerId: consumer1.id,
        projectId: project1.id,
        itemType: 'INVERTER',
        brandOrModel: 'Sungrow SG5.0RS',
        serialNumber: 'SGR-5K-2026-8812',
        startDate: new Date('2026-11-10'),
        expiryDate: new Date('2033-11-10'),
        terms: '7-year OEM replacement & repair warranty',
        status: 'ACTIVE',
      },
      {
        warrantyCode: 'WRN-2026-0003',
        consumerId: consumer1.id,
        projectId: project1.id,
        itemType: 'INSTALLATION',
        brandOrModel: 'Solar Planner Turnkey Workmanship',
        startDate: new Date('2026-11-10'),
        expiryDate: new Date('2031-11-10'),
        terms: '5-year structural, waterproofing & electrical workmanship warranty',
        status: 'ACTIVE',
      },
    ],
  });

  await prisma.amcContract.create({
    data: {
      contractCode: 'AMC-2026-0001',
      consumerId: consumer1.id,
      projectId: project1.id,
      planName: 'Gold Preventive Solar Care (Quarterly Wash + Thermal Scan)',
      annualFee: 6500,
      startDate: new Date('2026-11-10'),
      endDate: new Date('2027-11-10'),
      visitsPerYear: 4,
      nextPreventiveVisitAt: new Date('2027-02-10'),
      status: 'ACTIVE',
    },
  });

  await prisma.solarGenerationLog.createMany({
    data: [
      { projectId: project1.id, consumerId: consumer1.id, recordedAt: new Date('2026-12-27T12:00:00Z'), powerKw: 4.32, dailyEnergyKwh: 22.8, monthlyEnergyKwh: 562, totalEnergyKwh: 980, inverterStatus: 'ONLINE', source: 'SIMULATOR' },
      { projectId: project1.id, consumerId: consumer1.id, recordedAt: new Date('2026-12-28T12:00:00Z'), powerKw: 4.58, dailyEnergyKwh: 24.1, monthlyEnergyKwh: 586, totalEnergyKwh: 1004.1, inverterStatus: 'ONLINE', source: 'SIMULATOR' },
      { projectId: project1.id, consumerId: consumer1.id, recordedAt: new Date('2026-12-29T12:00:00Z'), powerKw: 4.45, dailyEnergyKwh: 23.4, monthlyEnergyKwh: 609.4, totalEnergyKwh: 1027.5, inverterStatus: 'ONLINE', source: 'SIMULATOR' },
    ],
  });

  await prisma.communicationLog.createMany({
    data: [
      {
        consumerId: consumer1.id,
        employeeId: empMap['SALES_MANAGER'],
        channel: 'WHATSAPP',
        direction: 'OUTBOUND',
        subject: 'Quotation QT-2026-0001 Shared',
        message: 'Shared 5.45kW Waaree + Sungrow proposal with PM Surya Ghar ₹78,000 subsidy estimate.',
      },
      {
        consumerId: consumer1.id,
        employeeId: empMap['PROJECT_MANAGER'],
        channel: 'EMAIL',
        direction: 'OUTBOUND',
        subject: 'Commissioning Certificate CERT-2026-0001 Issued',
        message: 'Handover complete. BESCOM net meter BES-NM-904412 synchronized.',
      },
    ],
  });

  await prisma.notification.createMany({
    data: [
      {
        recipientType: 'ROLE',
        recipientRole: 'ADMIN',
        title: 'Low Stock Alert: BAT-LFP-5KWH',
        message: 'Luminous 48V 100Ah LFP Solar Battery has 2 units remaining (reorder level: 4).',
        eventType: 'LOW_INVENTORY',
        channel: 'IN_APP',
      },
      {
        recipientType: 'ROLE',
        recipientRole: 'SALES_MANAGER',
        title: 'New High-Intent Lead LD-2026-0003',
        message: 'FreshVault Logistics (30 kW Commercial) waiting for qualification.',
        eventType: 'NEW_ENQUIRY',
        channel: 'IN_APP',
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      actorType: 'SYSTEM',
      actorId: 'SEED',
      actorEmail: 'system@solarplanner.local',
      action: 'DATABASE_SEEDED',
      entityType: 'System',
      entityId: 'INITIAL',
      detailsJson: JSON.stringify({ branches: 2, employees: 9, consumers: 3, projects: 4 }),
    },
  });

  console.log('Solar Planner database seeded successfully.');
}

if (require.main === module) {
  seedDatabase()
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
