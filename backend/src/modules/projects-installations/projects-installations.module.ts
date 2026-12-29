import { Module } from '@nestjs/common';
import { ProjectsInstallationsController } from './projects-installations.controller';
import { ProjectsInstallationsService } from './projects-installations.service';

@Module({
  controllers: [ProjectsInstallationsController],
  providers: [ProjectsInstallationsService],
  exports: [ProjectsInstallationsService],
})
export class ProjectsInstallationsModule {}
