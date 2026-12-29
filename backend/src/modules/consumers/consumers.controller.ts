import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateCommunicationDto, CreateConsumerDto, UpdateConsumerDto } from './consumers.dto';
import { ConsumersService } from './consumers.service';

@Controller('consumers')
export class ConsumersController {
  constructor(private readonly service: ConsumersService) {}

  @Get('check-duplicate')
  @Roles(...STAFF_ROLES)
  checkDuplicate(
    @Query('mobile') mobile?: string,
    @Query('email') email?: string,
    @Query('connectionNo') connectionNo?: string,
  ) {
    return this.service.findDuplicate(mobile, email, connectionNo);
  }

  @Get('search')
  @Roles(...STAFF_ROLES)
  search(
    @Query('search') search?: string,
    @Query('type') type?: string,
    @Query('status') status?: string,
    @Query('city') city?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.searchPaginated({
      search,
      type,
      status,
      city,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
  }

  @Get('export/csv')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.ACCOUNTANT)
  async exportCsv(@Res() res: Response) {
    const csv = await this.service.exportCsv();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="solar-planner-consumers.csv"');
    res.send(csv);
  }

  @Get()
  @Roles(...STAFF_ROLES)
  list(
    @Query('search') search?: string,
    @Query('consumerType') consumerType?: string,
    @Query('type') type?: string,
    @Query('status') status?: string,
    @Query('city') city?: string,
  ) {
    return this.service.list(search, consumerType || type, status, city);
  }

  @Post()
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_EXECUTIVE)
  create(@Body() dto: CreateConsumerDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.create(dto, user);
  }

  @Get(':id')
  @Roles(...STAFF_ROLES)
  getFullProfile(@Param('id') id: string) {
    return this.service.getFullProfile(id);
  }

  @Get(':id/projects')
  @Roles(...STAFF_ROLES)
  getProjects(@Param('id') id: string) {
    return this.service.getConsumerProjects(id);
  }

  @Get(':id/payments')
  @Roles(...STAFF_ROLES)
  getPayments(@Param('id') id: string) {
    return this.service.getConsumerPayments(id);
  }

  @Get(':id/documents')
  @Roles(...STAFF_ROLES)
  getDocuments(@Param('id') id: string) {
    return this.service.getConsumerDocuments(id);
  }

  @Get(':id/activity')
  @Roles(...STAFF_ROLES)
  getActivity(@Param('id') id: string) {
    return this.service.getConsumerActivity(id);
  }

  @Get(':id/export-html')
  @Roles(...STAFF_ROLES)
  async exportHtml(@Param('id') id: string, @Res() res: Response) {
    const html = await this.service.exportDossierHtml(id);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }

  @Put(':id')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_EXECUTIVE)
  putUpdate(@Param('id') id: string, @Body() dto: UpdateConsumerDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.update(id, dto, user);
  }

  @Patch(':id')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_EXECUTIVE)
  update(@Param('id') id: string, @Body() dto: UpdateConsumerDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER)
  archive(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.service.archive(id, user);
  }

  @Post(':id/notes')
  @Roles(...STAFF_ROLES)
  addNote(
    @Param('id') id: string,
    @Body('note') note: string,
    @Body('message') message: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const text = (note || message || '').trim();
    if (!text) throw new BadRequestException('Note text is required');
    return this.service.addNote(id, text, user);
  }

  @Post(':id/communications')
  @Roles(...STAFF_ROLES)
  addCommunication(
    @Param('id') id: string,
    @Body() dto: CreateCommunicationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.addCommunication(id, dto, user);
  }

  @Post(':id/documents')
  @Roles(...STAFF_ROLES)
  @UseInterceptors(FileInterceptor('file'))
  uploadDocument(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('documentType') documentType: string,
    @Body('projectId') projectId: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!file) throw new BadRequestException('File upload is required');
    return this.service.uploadDocument(id, file, documentType, projectId, user);
  }

  @Get('documents/:docId/download')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  async downloadDocument(@Param('docId') docId: string, @Res() res: Response) {
    const { doc, absolutePath } = await this.service.getDocumentForDownload(docId);
    res.download(absolutePath, doc.fileName);
  }
}
