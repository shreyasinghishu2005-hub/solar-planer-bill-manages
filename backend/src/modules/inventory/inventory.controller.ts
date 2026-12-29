import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  AllocateMaterialDto,
  CreateProductDto,
  CreatePurchaseOrderDto,
  CreateSupplierDto,
  StockMovementDto,
} from './inventory.dto';
import { InventoryService } from './inventory.service';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly service: InventoryService) {}

  @Get('products')
  @Roles(...STAFF_ROLES)
  listCatalog(@Query('category') category?: string) {
    return this.service.listCatalog(category);
  }

  @Post('products')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER)
  createProduct(@Body() dto: CreateProductDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.createProduct(dto, user);
  }

  @Get('warehouses')
  @Roles(...STAFF_ROLES)
  listWarehouses() {
    return this.service.listWarehouses();
  }

  @Get('suppliers')
  @Roles(...STAFF_ROLES)
  listSuppliers() {
    return this.service.listSuppliers();
  }

  @Post('suppliers')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER)
  createSupplier(@Body() dto: CreateSupplierDto) {
    return this.service.createSupplier(dto);
  }

  @Get('low-stock')
  @Roles(...STAFF_ROLES)
  getLowStockAlerts() {
    return this.service.getLowStockAlerts();
  }

  @Get('movements')
  @Roles(...STAFF_ROLES)
  listMovements() {
    return this.service.listMovements();
  }

  @Post('movements')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER)
  recordMovement(@Body() dto: StockMovementDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.recordMovement(dto, user);
  }

  @Get('serials')
  @Roles(...STAFF_ROLES)
  listSerials(@Query('productId') productId?: string) {
    return this.service.listSerials(productId);
  }

  @Get('purchase-orders')
  @Roles(...STAFF_ROLES)
  listPurchaseOrders() {
    return this.service.listPurchaseOrders();
  }

  @Post('purchase-orders')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.ACCOUNTANT)
  createPurchaseOrder(@Body() dto: CreatePurchaseOrderDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.createPurchaseOrder(dto, user);
  }

  @Post('purchase-orders/:id/receive')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER)
  receivePurchaseOrder(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.service.receivePurchaseOrder(id, user);
  }

  @Get('allocations')
  @Roles(...STAFF_ROLES)
  listAllocations(@Query('projectId') projectId?: string) {
    return this.service.listAllocations(projectId);
  }

  @Post('allocations')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER)
  allocateToProject(@Body() dto: AllocateMaterialDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.allocateToProject(dto, user);
  }
}
