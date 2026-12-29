import { Injectable, NotFoundException } from '@nestjs/common';
import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';

export class IngestGenerationDto {
  @IsString()
  projectId!: string;

  @IsNumber()
  @Min(0)
  powerKw!: number;

  @IsNumber()
  @Min(0)
  dailyEnergyKwh!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  monthlyEnergyKwh?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  totalEnergyKwh?: number;

  @IsOptional()
  @IsIn(['ONLINE', 'STANDBY', 'FAULT'])
  inverterStatus?: string;
}

@Injectable()
export class MonitoringService {
  constructor(private readonly prisma: PrismaService) {}

  listByProject(projectId: string) {
    return this.prisma.solarGenerationLog.findMany({
      where: { projectId },
      orderBy: { recordedAt: 'desc' },
      take: 30,
    });
  }

  async ingest(dto: IngestGenerationDto, source = 'INVERTER_API') {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new NotFoundException('Project not found');

    const lastLog = await this.prisma.solarGenerationLog.findFirst({
      where: { projectId: project.id },
      orderBy: { recordedAt: 'desc' },
    });

    return this.prisma.solarGenerationLog.create({
      data: {
        projectId: project.id,
        consumerId: project.consumerId,
        powerKw: dto.powerKw,
        dailyEnergyKwh: dto.dailyEnergyKwh,
        monthlyEnergyKwh: dto.monthlyEnergyKwh ?? (lastLog?.monthlyEnergyKwh ?? 0) + dto.dailyEnergyKwh,
        totalEnergyKwh: dto.totalEnergyKwh ?? (lastLog?.totalEnergyKwh ?? 0) + dto.dailyEnergyKwh,
        inverterStatus: dto.inverterStatus ?? 'ONLINE',
        source,
      },
    });
  }

  async simulateReading(projectId: string) {
    const project = await this.prisma.project.findUnique({ where: { id: projectId } });
    if (!project) throw new NotFoundException('Project not found');
    const capacity = Math.max(project.capacityKw || 3, 1);
    const powerKw = Number((capacity * (0.68 + Math.random() * 0.22)).toFixed(2));
    const dailyEnergyKwh = Number((capacity * (3.8 + Math.random() * 0.9)).toFixed(1));
    return this.ingest({ projectId, powerKw, dailyEnergyKwh, inverterStatus: 'ONLINE' }, 'SIMULATOR');
  }
}
