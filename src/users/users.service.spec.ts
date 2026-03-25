import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { User } from './user.entity';

const mockRepo = {
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
};

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: mockRepo },
      ],
    }).compile();
    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => expect(service).toBeDefined());

  describe('create', () => {
    it('hashes password and saves user', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      const saved = { id: 1, username: 'john', email: 'j@x.com' };
      mockRepo.create.mockReturnValue(saved);
      mockRepo.save.mockResolvedValue(saved);

      const result = await service.create({
        username: 'john',
        email: 'j@x.com',
        password: 'plaintext',
      });
      expect(result).toEqual(saved);
      // Verify that create was called with a hashed (non-plain) password
      const createArg = mockRepo.create.mock.calls[0][0];
      expect(createArg.password).not.toBe('plaintext');
    });

    it('throws BadRequestException on duplicate email/username', async () => {
      mockRepo.findOne.mockResolvedValue({ id: 1 });
      await expect(
        service.create({ username: 'john', email: 'j@x.com', password: 'pass' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('validatePassword', () => {
    it('returns false for wrong password', async () => {
      const result = await service.validatePassword('wrong', '$2b$10$invalidhash');
      expect(result).toBe(false);
    });
  });
});
