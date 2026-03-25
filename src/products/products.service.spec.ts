import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ProductsService } from './products.service';
import { Product } from './products.entity';

const mockProduct: Partial<Product> = {
  id: 1,
  name: 'Laptop Pro',
  slug: 'laptop-pro',
  price: 1299.99,
  categoryId: 1,
  tags: ['electronics'],
  isActive: true,
};

const mockRepo = {
  findOne: jest.fn(),
  findAndCount: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  softRemove: jest.fn(),
};

describe('ProductsService', () => {
  let service: ProductsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: getRepositoryToken(Product), useValue: mockRepo },
      ],
    }).compile();
    service = module.get<ProductsService>(ProductsService);
  });

  it('should be defined', () => expect(service).toBeDefined());

  describe('create', () => {
    it('creates and returns a product', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      mockRepo.create.mockReturnValue(mockProduct);
      mockRepo.save.mockResolvedValue(mockProduct);

      const result = await service.create({
        name: 'Laptop Pro',
        slug: 'laptop-pro',
        price: 1299.99,
        categoryId: 1,
        tags: ['electronics'],
        isActive: true,
      });
      expect(result).toEqual(mockProduct);
    });

    it('throws BadRequestException when name already exists', async () => {
      mockRepo.findOne.mockResolvedValue(mockProduct);
      await expect(
        service.create({ name: 'Laptop Pro', slug: 'laptop-pro', price: 100, categoryId: 1, tags: ['a'] }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findAll', () => {
    it('returns paginated result', async () => {
      mockRepo.findAndCount.mockResolvedValue([[mockProduct], 1]);
      const result = await service.findAll({ page: 1, limit: 20 });
      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.pages).toBe(1);
    });
  });

  describe('findOne', () => {
    it('returns a product by id', async () => {
      mockRepo.findOne.mockResolvedValue(mockProduct);
      const result = await service.findOne(1);
      expect(result).toEqual(mockProduct);
    });

    it('throws NotFoundException when not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('updates and returns the product', async () => {
      const updated = { ...mockProduct, price: 999 };
      mockRepo.findOne.mockResolvedValue({ ...mockProduct });
      mockRepo.save.mockResolvedValue(updated);
      const result = await service.update(1, { price: 999 });
      expect(result.price).toBe(999);
    });
  });

  describe('remove', () => {
    it('soft-removes the product', async () => {
      mockRepo.findOne.mockResolvedValue(mockProduct);
      mockRepo.softRemove.mockResolvedValue(undefined);
      await expect(service.remove(1)).resolves.not.toThrow();
      expect(mockRepo.softRemove).toHaveBeenCalledWith(mockProduct);
    });

    it('throws NotFoundException when product does not exist', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      await expect(service.remove(99)).rejects.toThrow(NotFoundException);
    });
  });
});
