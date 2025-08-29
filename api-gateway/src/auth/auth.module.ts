import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthGuard } from './guards/auth.guard';
import { TokenService } from './token.service';

@Module({
  imports: [PrismaModule],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard, TokenService],
  exports: [AuthService, AuthGuard],
})
export class AuthModule {}
