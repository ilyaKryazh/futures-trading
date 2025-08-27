import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma';
import { LoginDto, RegisterDto } from './dto';
import { TokenService } from './token.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService,
  ) {}

  async login(loginDto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: loginDto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
  }

  async refreshToken(refreshToken: string) {
    const decoded = this.tokenService.verifyRefreshToken(refreshToken);
    const user = await this.prisma.user.findUnique({
      where: { id: decoded.sub },
    });
  }

  async register(registerDto: RegisterDto) {
    const hashedPassword = await bcrypt.hash(registerDto.password, 10);
    const registerData = {
      ...registerDto,
      password: hashedPassword,
    };

    const user = await this.prisma.user.findUnique({
      where: { email: registerDto.email },
    });

    if (user) {
      throw new ConflictException('User already exists');
    }

    const newUser = await this.prisma.user.create({
      data: registerData,
    });

    const tokens = this.tokenService.generateTokenPair({
      sub: newUser.id.toString(),
      email: newUser.email,
    });

    return {
      user: newUser,
      tokens,
    };
  }
}
