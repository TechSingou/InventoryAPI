import { Test, TestingModule } from '@nestjs/testing';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { AccessTokenGuard } from '../auth/guards/access-token.guard';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';

const mockProduct = {
  id: 1,
  name: 'Laptop Pro',
  slug: 'laptop-pro',
  price: 1299.99,
  categoryId: 1,
  tags: ['electronics'],
  isActive: true,
};

const mockProductsService = {
  findAll: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

const mockGuard = { canActivate: jest.fn(() => true) };

describe('ProductsController', () => {
  let controller: ProductsController;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        { provide: ProductsService, useValue: mockProductsService },
        { provide: JwtService, useValue: {} },
        { provide: ConfigService, useValue: { get: jest.fn() } },
        { provide: Reflector, useValue: {} },
      ],
    })
      .overrideGuard(AccessTokenGuard)
      .useValue(mockGuard)
      .compile();

    controller = module.get<ProductsController>(ProductsController);
  });

  it('should be defined', () => expect(controller).toBeDefined());

  describe('findAll', () => {
    it('returns paginated result from service', async () => {
      const paginated = { data: [mockProduct], total: 1, page: 1, pages: 1 };
      mockProductsService.findAll.mockResolvedValue(paginated);
      expect(await controller.findAll({ page: 1, limit: 20 })).toEqual(paginated);
    });
  });

  describe('findOne', () => {
    it('returns the product for the given id', async () => {
      mockProductsService.findOne.mockResolvedValue(mockProduct);
      expect(await controller.findOne(1)).toEqual(mockProduct);
    });
  });

  describe('create', () => {
    it('delegates creation to service', async () => {
      const dto = { name: 'Laptop Pro', slug: 'laptop-pro', price: 1299.99, categoryId: 1, tags: ['electronics'] };
      mockProductsService.create.mockResolvedValue(mockProduct);
      expect(await controller.create(dto)).toEqual(mockProduct);
      expect(mockProductsService.create).toHaveBeenCalledWith(dto);
    });
  });

  describe('update', () => {
    it('delegates update to service', async () => {
      const dto = { price: 999.99 };
      const updated = { ...mockProduct, price: 999.99 };
      mockProductsService.update.mockResolvedValue(updated);
      expect(await controller.update(1, dto)).toEqual(updated);
    });
  });

  describe('remove', () => {
    it('delegates soft-delete to service', async () => {
      mockProductsService.remove.mockResolvedValue(undefined);
      await expect(controller.remove(1)).resolves.toBeUndefined();
      expect(mockProductsService.remove).toHaveBeenCalledWith(1);
    });
  });
});
