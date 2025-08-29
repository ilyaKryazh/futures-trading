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

    // Check password
    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    try {
      // Generate token pair
      const tokens = this.tokenService.generateTokenPair({
        sub: user.id.toString(),
        email: user.email,
      });

      // Store tokens in DB (upsert)
      await this.prisma.token.create({
        data: {
          userId: user.id,
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token,
        },
      });

      return {
        user,
        tokens,
      };
    } catch (err) {
      console.error(err);
      throw new Error('Token Creation Error');
    }
  }

  async refreshToken(refreshToken: string) {
    const decoded = this.tokenService.verifyRefreshToken(refreshToken);
    const user = await this.prisma.user.findUnique({
      where: { id: decoded.sub },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Find the token record in the database
    const tokenRecord = await this.prisma.token.findFirst({
      where: {
        userId: user.id,
        refresh_token: refreshToken,
      },
    });

    if (!tokenRecord) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Generate new token pair
    const tokens = this.tokenService.generateTokenPair({
      sub: user.id.toString(),
      email: user.email,
    });

    // Update the token record with new tokens
    await this.prisma.token.update({
      where: { id: tokenRecord.id },
      data: {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
      },
    });

    return {
      user,
      tokens,
    };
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

    await this.prisma.token.create({
      data: {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        userId: newUser.id,
      },
    });

    return {
      user: newUser,
      tokens,
    };
  }
}
