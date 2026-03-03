import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import {
  User,
  SupplierProfile,
  LeaderProfile,
  ConsumerProfile,
  UserRole,
  UserStatus,
} from './entities';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(SupplierProfile)
    private supplierProfilesRepository: Repository<SupplierProfile>,
    @InjectRepository(LeaderProfile)
    private leaderProfilesRepository: Repository<LeaderProfile>,
    @InjectRepository(ConsumerProfile)
    private consumerProfilesRepository: Repository<ConsumerProfile>,
  ) {}

  async findById(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async findByPhone(phone: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { phone } });
  }

  async createUser(
    email: string,
    phone: string | null,
    password: string,
    role: UserRole,
  ): Promise<User> {
    const passwordHash = await bcrypt.hash(password, 10);
    const userData: Partial<User> = {
      passwordHash,
      role,
    };
    if (email) userData.email = email;
    if (phone) userData.phone = phone;

    const user = this.usersRepository.create(userData);
    return this.usersRepository.save(user);
  }

  async createSupplierProfile(
    userId: string,
    data: Partial<SupplierProfile>,
  ): Promise<SupplierProfile> {
    const profile = this.supplierProfilesRepository.create({
      userId,
      ...data,
    });
    return this.supplierProfilesRepository.save(profile);
  }

  async createLeaderProfile(
    userId: string,
    data: Partial<LeaderProfile>,
  ): Promise<LeaderProfile> {
    const profile = this.leaderProfilesRepository.create({
      userId,
      ...data,
    });
    return this.leaderProfilesRepository.save(profile);
  }

  async createConsumerProfile(
    userId: string,
    data: Partial<ConsumerProfile>,
  ): Promise<ConsumerProfile> {
    const profile = this.consumerProfilesRepository.create({
      userId,
      ...data,
    });
    return this.consumerProfilesRepository.save(profile);
  }

  async getSupplierProfile(userId: string): Promise<SupplierProfile | null> {
    return this.supplierProfilesRepository.findOne({
      where: { userId },
    });
  }

  async getLeaderProfile(userId: string): Promise<LeaderProfile | null> {
    return this.leaderProfilesRepository.findOne({
      where: { userId },
    });
  }

  async getConsumerProfile(userId: string): Promise<ConsumerProfile | null> {
    return this.consumerProfilesRepository.findOne({
      where: { userId },
    });
  }

  async findAllLeaders(): Promise<LeaderProfile[]> {
    return this.leaderProfilesRepository.find();
  }

  async findLeadersByName(name: string): Promise<LeaderProfile[]> {
    return this.leaderProfilesRepository
      .createQueryBuilder('lp')
      .where('lp.name ILIKE :name', { name: `%${name}%` })
      .getMany();
  }

  async findLeadersByArea(area: string): Promise<LeaderProfile[]> {
    return this.leaderProfilesRepository
      .createQueryBuilder('lp')
      .where('lp.area ILIKE :area', { area: `%${area}%` })
      .getMany();
  }

  async getLeadersWithinRadius(
    lat: number,
    lon: number,
    radiusKm: number,
  ): Promise<LeaderProfile[]> {
    return this.leaderProfilesRepository
      .createQueryBuilder('lp')
      .where(
        `ST_DWithin(
          ST_MakePoint(lp.longitude, lp.latitude)::geography,
          ST_MakePoint(:lon, :lat)::geography,
          :radius * 1000
        )`,
        { lat, lon, radius: radiusKm },
      )
      .orderBy(
        `ST_Distance(
          ST_MakePoint(lp.longitude, lp.latitude)::geography,
          ST_MakePoint(:lon, :lat)::geography
        )`,
        'ASC',
      )
      .setParameters({ lat, lon, radius: radiusKm })
      .getMany();
  }

  async findAllUsers(): Promise<User[]> {
    return this.usersRepository.find();
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.usersRepository.update(userId, { passwordHash });
  }

  async findAll(params: { role?: string; status?: string }): Promise<User[]> {
    const query = this.usersRepository.createQueryBuilder('user');
    if (params.role) {
      query.andWhere('user.role = :role', { role: params.role });
    }
    if (params.status) {
      query.andWhere('user.status = :status', { status: params.status });
    }
    return query.orderBy('user.createdAt', 'DESC').getMany();
  }

  async create(dto: CreateUserDto): Promise<User> {
    const existing = await this.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email already exists');
    }
    if (dto.phone) {
      const existingPhone = await this.findByPhone(dto.phone);
      if (existingPhone) {
        throw new ConflictException('Phone already exists');
      }
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.usersRepository.create({
      email: dto.email,
      phone: dto.phone,
      passwordHash,
      role: dto.role,
      status: dto.status || UserStatus.ACTIVE,
    });
    return this.usersRepository.save(user);
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.findById(id);
    if (dto.role) user.role = dto.role;
    if (dto.status) user.status = dto.status;
    if (dto.phone !== undefined) user.phone = dto.phone;
    return this.usersRepository.save(user);
  }

  async delete(id: string): Promise<void> {
    const user = await this.findById(id);
    await this.usersRepository.remove(user);
  }
}
