import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogService } from '../../common/services/audit-log.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { formatBusinessCode } from '../../common/utils/id-generator.util';
import { CalculateSolarDto, SaveSolarDesignDto } from './solar-calculator.dto';

const DIRECTION_FACTOR: Record<string, number> = {
  SOUTH: 1.0,
  EAST: 0.9,
  WEST: 0.9,
  NORTH: 0.78,
};

const AREA_PER_KW_SQ_FT: Record<string, number> = {
  RCC: 90,
  METAL: 80,
  GROUND_MOUNTED: 100,
};

const STANDARD_INVERTER_KW = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100];

@Injectable()
export class SolarCalculatorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  /**
   * Computes baseline engineering estimates; engineers may override these before saving a design version.
   */
  calculate(dto: CalculateSolarDto) {
    const availableRoofAreaSqFt =
      dto.areaUnit === 'SQ_M' ? Number((dto.availableRoofArea * 10.7639).toFixed(1)) : dto.availableRoofArea;

    const panelWattageWp = dto.panelWattageWp ?? 545;
    const shadowPct = dto.shadowPercentage ?? 5;
    const dirFactor = DIRECTION_FACTOR[dto.roofDirection] ?? 0.95;
    const areaPerKw = AREA_PER_KW_SQ_FT[dto.roofType] ?? 90;

    // Effective monthly generation yield per installed kW
    const baseMonthlyYieldPerKw = 124; // ~4.1 kWh/kW/day baseline
    const effectiveMonthlyYieldPerKw = baseMonthlyYieldPerKw * dirFactor * (1 - shadowPct / 100);

    const demandTargetKw = dto.monthlyUnitsKwh / Math.max(effectiveMonthlyYieldPerKw, 40);
    const maxRoofKw = availableRoofAreaSqFt / areaPerKw;
    const recommendedKwRaw = Math.min(demandTargetKw, maxRoofKw);
    const calcRecommendedKw = Math.max(1, Number(recommendedKwRaw.toFixed(2)));

    const calcPanelCount = Math.max(2, Math.ceil((calcRecommendedKw * 1000) / panelWattageWp));
    const installedDcKw = Number(((calcPanelCount * panelWattageWp) / 1000).toFixed(2));
    const calcRequiredAreaSqFt = Math.round(installedDcKw * areaPerKw);

    const calcInverterKw =
      STANDARD_INVERTER_KW.find((size) => size >= installedDcKw * 0.9) ??
      Math.ceil(installedDcKw);

    const dailyLoadKwh = dto.monthlyUnitsKwh / 30;
    let calcBatteryKwh = 0;
    if (dto.systemType === 'HYBRID') {
      calcBatteryKwh = Number((dailyLoadKwh * 0.55).toFixed(1));
    } else if (dto.systemType === 'OFF_GRID') {
      calcBatteryKwh = Number(((dailyLoadKwh * 1.25) / 0.8).toFixed(1));
    }

    const calcMonthlyGenKwh = Number((installedDcKw * effectiveMonthlyYieldPerKw).toFixed(1));
    const calcAnnualGenKwh = Number((calcMonthlyGenKwh * 12).toFixed(1));

    const effectiveTariff =
      dto.monthlyUnitsKwh > 0 && dto.monthlyBillAmount > 0
        ? dto.monthlyBillAmount / dto.monthlyUnitsKwh
        : 8.2;

    const calcMonthlySavings = Math.round(
      Math.min(calcMonthlyGenKwh * effectiveTariff, dto.monthlyBillAmount > 0 ? dto.monthlyBillAmount : calcMonthlyGenKwh * 8.2),
    );
    const calcAnnualSavings = calcMonthlySavings * 12;

    const baseCostPerKw = dto.systemType === 'ON_GRID' ? 56000 : dto.systemType === 'HYBRID' ? 76000 : 82000;
    const estimatedGrossCost = installedDcKw * baseCostPerKw + calcBatteryKwh * 14000;
    const calcPaybackYears =
      calcAnnualSavings > 0 ? Number((estimatedGrossCost / calcAnnualSavings).toFixed(2)) : 0;
    const calcCo2OffsetTonsYr = Number(((calcAnnualGenKwh * 0.82) / 1000).toFixed(2));

    const advisories: string[] = [];
    if (demandTargetKw > maxRoofKw) {
      advisories.push(
        `Roof area (${availableRoofAreaSqFt} sq.ft) caps system at ~${maxRoofKw.toFixed(1)} kW vs demand of ${demandTargetKw.toFixed(1)} kW.`,
      );
    }
    if (dto.connectionType === 'SINGLE_PHASE' && installedDcKw > 5) {
      advisories.push('Installed DC capacity exceeds 5 kW; check DISCOM rules for Three-Phase upgrade.');
    }
    if (dto.roofDirection === 'NORTH') {
      advisories.push('North-facing roof reduces output (~22% derating); consider south-tilted elevated structures.');
    }

    return {
      inputs: {
        ...dto,
        availableRoofAreaSqFt,
        panelWattageWp,
        shadowPercentage: shadowPct,
      },
      calculations: {
        calcRecommendedKw: installedDcKw,
        calcPanelCount,
        calcInverterKw,
        calcBatteryKwh,
        calcRequiredAreaSqFt,
        calcMonthlyGenKwh,
        calcAnnualGenKwh,
        calcMonthlySavings,
        calcAnnualSavings,
        calcPaybackYears,
        calcCo2OffsetTonsYr,
        estimatedGrossCost: Math.round(estimatedGrossCost),
      },
      advisories,
      disclaimer:
        'Calculated values are planning estimates. Final technical design must be verified by an engineer before procurement.',
    };
  }

  listDesigns(projectId?: string) {
    return this.prisma.solarDesign.findMany({
      where: projectId ? { projectId } : undefined,
      include: {
        project: {
          select: {
            id: true,
            projectCode: true,
            title: true,
            consumer: { select: { id: true, consumerCode: true, name: true } },
          },
        },
        designedBy: { select: { id: true, name: true, role: true } },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async saveDesign(dto: SaveSolarDesignDto, actor: AuthenticatedUser) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new NotFoundException('Project not found');

    const result = this.calculate(dto);
    const calc = result.calculations;

    const isManualOverride =
      dto.overrideCapacityKw !== undefined ||
      dto.overridePanelCount !== undefined ||
      dto.overrideInverterKw !== undefined ||
      dto.overrideBatteryKwh !== undefined;

    const finalCapacityKw = dto.overrideCapacityKw ?? calc.calcRecommendedKw;
    const finalPanelCount = dto.overridePanelCount ?? calc.calcPanelCount;
    const finalInverterKw = dto.overrideInverterKw ?? calc.calcInverterKw;
    const finalBatteryKwh = dto.overrideBatteryKwh ?? calc.calcBatteryKwh;

    const existingCountForProject = await this.prisma.solarDesign.count({
      where: { projectId: dto.projectId },
    });
    const totalDesigns = await this.prisma.solarDesign.count();

    const design = await this.prisma.solarDesign.create({
      data: {
        designCode: formatBusinessCode('DSN', totalDesigns + 1, true),
        projectId: dto.projectId,
        surveyId: dto.surveyId ?? null,
        version: existingCountForProject + 1,
        monthlyUnitsKwh: dto.monthlyUnitsKwh,
        monthlyBillAmount: dto.monthlyBillAmount,
        availableRoofAreaSqFt: result.inputs.availableRoofAreaSqFt,
        roofDirection: dto.roofDirection,
        roofType: dto.roofType,
        connectionType: dto.connectionType,
        systemType: dto.systemType,
        panelWattageWp: result.inputs.panelWattageWp,
        shadowPercentage: result.inputs.shadowPercentage,
        calcRecommendedKw: calc.calcRecommendedKw,
        calcPanelCount: calc.calcPanelCount,
        calcInverterKw: calc.calcInverterKw,
        calcBatteryKwh: calc.calcBatteryKwh,
        calcRequiredAreaSqFt: calc.calcRequiredAreaSqFt,
        calcMonthlyGenKwh: calc.calcMonthlyGenKwh,
        calcAnnualGenKwh: calc.calcAnnualGenKwh,
        calcMonthlySavings: calc.calcMonthlySavings,
        calcAnnualSavings: calc.calcAnnualSavings,
        calcPaybackYears: calc.calcPaybackYears,
        calcCo2OffsetTonsYr: calc.calcCo2OffsetTonsYr,
        finalCapacityKw,
        finalPanelCount,
        finalInverterKw,
        finalBatteryKwh,
        isManualOverride,
        engineeringNotes: dto.engineeringNotes,
        designedById: actor.sub,
      },
    });

    await this.prisma.project.update({
      where: { id: project.id },
      data: {
        capacityKw: finalCapacityKw,
        systemType: dto.systemType,
        status: 'QUOTATION',
      },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'SAVE_SOLAR_DESIGN',
      entityType: 'SolarDesign',
      entityId: design.id,
      details: { designCode: design.designCode, version: design.version, isManualOverride, finalCapacityKw },
    });

    return { ...design, advisories: result.advisories };
  }

  async getDesignById(id: string) {
    const design = await this.prisma.solarDesign.findUnique({
      where: { id },
      include: { project: true, survey: true, designedBy: { select: { id: true, name: true, role: true } } },
    });
    if (!design) throw new NotFoundException('Solar design not found');
    return design;
  }

  async getGenerationEstimate(id: string) {
    const design = await this.getDesignById(id);
    return {
      designId: design.id,
      designCode: design.designCode,
      finalCapacityKw: design.finalCapacityKw,
      monthlyGenKwh: design.calcMonthlyGenKwh,
      annualGenKwh: design.calcAnnualGenKwh,
      co2OffsetTonsYr: design.calcCo2OffsetTonsYr,
    };
  }

  async getSavingsEstimate(id: string) {
    const design = await this.getDesignById(id);
    return {
      designId: design.id,
      designCode: design.designCode,
      monthlySavingsInr: design.calcMonthlySavings,
      annualSavingsInr: design.calcAnnualSavings,
      paybackYears: design.calcPaybackYears,
    };
  }
}
