import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { QuotationDecisionDto } from '../quotations/quotations.dto';
import { PortalService } from './portal.service';

class PortalTicketDto {
  @IsOptional()
  @IsString()
  projectId?: string;

  @IsIn(['INVERTER_FAULT', 'LOW_GENERATION', 'CLEANING', 'WIRING', 'NET_METER', 'BATTERY', 'OTHER'])
  category!: string;

  @IsIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  priority!: string;

  @IsString()
  description!: string;
}

@Controller('portal')
@Roles(ROLES.CONSUMER)
export class PortalController {
  constructor(private readonly service: PortalService) {}

  @Get('dashboard')
  dashboard(@CurrentUser() user: AuthenticatedUser) {
    return this.service.getConsumerDashboard(user.sub);
  }

  @Post('tickets')
  raiseComplaint(@CurrentUser() user: AuthenticatedUser, @Body() dto: PortalTicketDto) {
    return this.service.raiseComplaint(user, dto);
  }

  @Post('quotations/:id/decision')
  decideQuotation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: QuotationDecisionDto,
  ) {
    return this.service.decideQuotation(user, id, dto);
  }
}
