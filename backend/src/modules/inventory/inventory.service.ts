import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogService } from '../../common/services/audit-log.service';
import { AutomationService } from '../../common/services/automation.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { formatBusinessCode } from '../../common/utils/id-generator.util';
import {
  AllocateMaterialDto,
  CreateProductDto,
  CreatePurchaseOrderDto,
  CreateSupplierDto,
  StockMovementDto,
} from './inventory.dto';

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
    private readonly automation: AutomationService,
  ) {}

  listCatalog(category?: string) {
    return this.prisma.product.findMany({
      where: category ? { category } : undefined,
      include: {
        inventoryStocks: {
          include: { warehouse: { select: { id: true, code: true, name: true, city: true } } },
        },
      },
      orderBy: { category: 'asc' },
    });
  }

  async createProduct(dto: CreateProductDto, actor: AuthenticatedUser) {
    const sku = dto.sku.trim().toUpperCase();
    const exists = await this.prisma.product.findUnique({ where: { sku } });
    if (exists) throw new ConflictException('Product SKU already exists');

    const product = await this.prisma.product.create({
      data: {
        sku,
        category: dto.category,
        brand: dto.brand,
        model: dto.model,
        name: dto.name,
        wattageOrCapacity: dto.wattageOrCapacity,
        unit: dto.unit,
        unitPrice: dto.unitPrice,
        gstPercent: dto.gstPercent ?? 12,
        warrantyMonths: dto.warrantyMonths ?? 60,
        reorderLevel: dto.reorderLevel ?? 10,
        specifications: dto.specifications,
      },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'CREATE_PRODUCT',
      entityType: 'Product',
      entityId: product.id,
      details: { sku: product.sku, category: product.category },
    });

    return product;
  }

  listWarehouses() {
    return this.prisma.warehouse.findMany({
      include: { branch: { select: { id: true, code: true, name: true } } },
      orderBy: { code: 'asc' },
    });
  }

  listSuppliers() {
    return this.prisma.supplier.findMany({ orderBy: { createdAt: 'desc' } });
  }

  createSupplier(dto: CreateSupplierDto) {
    return this.prisma.supplier.create({ data: dto });
  }

  async getLowStockAlerts() {
    const stocks = await this.prisma.inventoryStock.findMany({
      include: { product: true, warehouse: true },
    });
    return stocks.filter((s) => s.availableQuantity <= s.product.reorderLevel);
  }

  private async upsertStock(productId: string, warehouseId: string) {
    return this.prisma.inventoryStock.upsert({
      where: { productId_warehouseId: { productId, warehouseId } },
      update: {},
      create: { productId, warehouseId, availableQuantity: 0, reservedQuantity: 0, damagedQuantity: 0 },
    });
  }

  private async checkAndTriggerLowStock(productId: string, availableQty: number) {
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (product && availableQty <= product.reorderLevel) {
      await this.automation.trigger({
        eventType: 'LOW_INVENTORY',
        recipientType: 'ROLE',
        recipientRole: 'ADMIN',
        title: `Low Stock Alert: ${product.sku}`,
        message: `${product.name} available stock is ${availableQty} (reorder level ${product.reorderLevel}).`,
      });
    }
  }

  async recordMovement(dto: StockMovementDto, actor: AuthenticatedUser) {
    const product = await this.prisma.product.findUnique({ where: { id: dto.productId } });
    if (!product) throw new NotFoundException('Product not found');

    const warehouse = await this.prisma.warehouse.findUnique({ where: { id: dto.warehouseId } });
    if (!warehouse) throw new NotFoundException('Warehouse not found');

    const stock = await this.upsertStock(dto.productId, dto.warehouseId);

    let nextAvailable = stock.availableQuantity;
    let nextDamaged = stock.damagedQuantity;

    if (dto.movementType === 'STOCK_IN' || dto.movementType === 'RETURNED') {
      nextAvailable += dto.quantity;
    } else if (dto.movementType === 'STOCK_OUT') {
      if (stock.availableQuantity < dto.quantity) {
        throw new BadRequestException(`Insufficient stock: ${stock.availableQuantity} available`);
      }
      nextAvailable -= dto.quantity;
    } else if (dto.movementType === 'DAMAGED') {
      if (stock.availableQuantity < dto.quantity) {
        throw new BadRequestException(`Insufficient available stock to mark damaged`);
      }
      nextAvailable -= dto.quantity;
      nextDamaged += dto.quantity;
    }

    const updatedStock = await this.prisma.inventoryStock.update({
      where: { id: stock.id },
      data: { availableQuantity: nextAvailable, damagedQuantity: nextDamaged },
    });

    if (dto.serialNumbers && dto.serialNumbers.length > 0) {
      for (const sn of dto.serialNumbers) {
        await this.prisma.productSerial.upsert({
          where: { serialNumber: sn.trim() },
          update: {
            status:
              dto.movementType === 'DAMAGED'
                ? 'DAMAGED'
                : dto.movementType === 'RETURNED'
                  ? 'RETURNED'
                  : 'IN_STOCK',
            warehouseId: dto.warehouseId,
          },
          create: {
            productId: dto.productId,
            warehouseId: dto.warehouseId,
            serialNumber: sn.trim(),
            status: dto.movementType === 'DAMAGED' ? 'DAMAGED' : 'IN_STOCK',
          },
        });
      }
    }

    const movement = await this.prisma.stockMovement.create({
      data: {
        productId: dto.productId,
        warehouseId: dto.warehouseId,
        movementType: dto.movementType,
        quantity: dto.quantity,
        referenceCode: dto.referenceCode,
        notes: dto.notes,
        createdById: actor.sub,
      },
    });

    await this.checkAndTriggerLowStock(dto.productId, nextAvailable);

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: `INVENTORY_${dto.movementType}`,
      entityType: 'InventoryStock',
      entityId: updatedStock.id,
      details: { sku: product.sku, quantity: dto.quantity, availableQuantity: nextAvailable },
    });

    return { stock: updatedStock, movement };
  }

  listSerials(productId?: string) {
    return this.prisma.productSerial.findMany({
      where: productId ? { productId } : undefined,
      include: {
        product: { select: { sku: true, name: true, category: true } },
        warehouse: { select: { code: true, name: true } },
        project: { select: { projectCode: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  listPurchaseOrders() {
    return this.prisma.purchaseOrder.findMany({
      include: {
        supplier: true,
        warehouse: true,
        items: { include: { product: { select: { sku: true, name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createPurchaseOrder(dto: CreatePurchaseOrderDto, actor: AuthenticatedUser) {
    const count = await this.prisma.purchaseOrder.count();
    const poNumber = formatBusinessCode('PO', count + 1, true);
    const totalAmount = dto.items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);

    const po = await this.prisma.purchaseOrder.create({
      data: {
        poNumber,
        supplierId: dto.supplierId,
        warehouseId: dto.warehouseId,
        status: 'ORDERED',
        totalAmount,
        expectedDate: dto.expectedDate ? new Date(dto.expectedDate) : null,
        items: {
          create: dto.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitCost: item.unitCost,
          })),
        },
      },
      include: { items: true, supplier: true, warehouse: true },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'CREATE_PURCHASE_ORDER',
      entityType: 'PurchaseOrder',
      entityId: po.id,
      details: { poNumber, totalAmount },
    });

    return po;
  }

  async receivePurchaseOrder(id: string, actor: AuthenticatedUser) {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!po) throw new NotFoundException('Purchase order not found');
    if (po.status === 'RECEIVED') throw new BadRequestException('Purchase order already received');

    for (const item of po.items) {
      await this.recordMovement(
        {
          productId: item.productId,
          warehouseId: po.warehouseId,
          movementType: 'STOCK_IN',
          quantity: item.quantity,
          referenceCode: po.poNumber,
          notes: `Received from PO ${po.poNumber}`,
        },
        actor,
      );
    }

    return this.prisma.purchaseOrder.update({
      where: { id },
      data: { status: 'RECEIVED', receivedDate: new Date() },
      include: { items: true },
    });
  }

  listAllocations(projectId?: string) {
    return this.prisma.materialAllocation.findMany({
      where: projectId ? { projectId } : undefined,
      include: {
        project: { select: { projectCode: true, title: true } },
        product: { select: { sku: true, name: true, category: true } },
        warehouse: { select: { code: true, name: true } },
      },
      orderBy: { allocatedAt: 'desc' },
    });
  }

  async allocateToProject(dto: AllocateMaterialDto, actor: AuthenticatedUser) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new NotFoundException('Project not found');

    const stock = await this.upsertStock(dto.productId, dto.warehouseId);
    if (stock.availableQuantity < dto.quantity) {
      throw new BadRequestException(
        `Cannot allocate ${dto.quantity} units; only ${stock.availableQuantity} available in warehouse`,
      );
    }

    const updatedStock = await this.prisma.inventoryStock.update({
      where: { id: stock.id },
      data: {
        availableQuantity: stock.availableQuantity - dto.quantity,
        reservedQuantity: stock.reservedQuantity + dto.quantity,
      },
    });

    const allocation = await this.prisma.materialAllocation.create({
      data: {
        projectId: dto.projectId,
        productId: dto.productId,
        warehouseId: dto.warehouseId,
        quantityAllocated: dto.quantity,
        status: 'ALLOCATED',
      },
    });

    await this.prisma.stockMovement.create({
      data: {
        productId: dto.productId,
        warehouseId: dto.warehouseId,
        movementType: 'PROJECT_ALLOCATION',
        quantity: dto.quantity,
        referenceCode: project.projectCode,
        projectId: project.id,
        createdById: actor.sub,
      },
    });

    await this.checkAndTriggerLowStock(dto.productId, updatedStock.availableQuantity);

    return allocation;
  }

  listMovements() {
    return this.prisma.stockMovement.findMany({
      include: {
        product: { select: { sku: true, name: true } },
        warehouse: { select: { code: true, name: true } },
        project: { select: { projectCode: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 80,
    });
  }
}
