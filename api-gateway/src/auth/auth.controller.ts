import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthGuard } from './guards/auth.guard';
import { Public } from './decorators/public.decorator';
import type { LoginDto, RegisterDto } from './dto';

interface AuthenticatedRequest extends Request {
  user: {
    sub: string;
    email: string;
    iat: number;
    exp: number;
  };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    return await this.authService.login(loginDto);
  }

  @UseGuards(AuthGuard)
  @Get('profile')
  getProfile(@Request() req: AuthenticatedRequest) {
    return {
      message: 'Profile accessed successfully',
      user: req.user,
    };
  }

  @UseGuards(AuthGuard)
  @Get('protected')
  getProtectedData() {
    return {
      message: 'This is protected data',
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    return await this.authService.register(registerDto);
  }
}
