import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

export interface TokenPayload {
  sub: string; // user ID
  email?: string;
  role?: string;
  [key: string]: any; // allow additional custom claims
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number; // access token expiration time in seconds
}

@Injectable()
export class TokenService {
  constructor(private readonly jwtService: JwtService) {}

  /**
   * Generate access token with short expiration time
   * @param payload - Token payload containing user information
   * @returns JWT access token
   */
  generateAccessToken(payload: TokenPayload): string {
    return this.jwtService.sign(payload, {
      expiresIn: '15m', // 15 minutes - typical for access tokens
      secret: process.env.JWT_ACCESS_SECRET || 'access-secret',
    });
  }

  /**
   * Generate refresh token with long expiration time
   * @param payload - Token payload containing user information
   * @returns JWT refresh token
   */
  generateRefreshToken(payload: TokenPayload): string {
    return this.jwtService.sign(payload, {
      expiresIn: '7d', // 7 days - typical for refresh tokens
      secret: process.env.JWT_REFRESH_SECRET || 'refresh-secret',
    });
  }

  /**
   * Generate both access and refresh tokens
   * @param payload - Token payload containing user information
   * @returns Object containing both tokens and expiration info
   */
  generateTokenPair(payload: TokenPayload): TokenResponse {
    const access_token = this.generateAccessToken(payload);
    const refresh_token = this.generateRefreshToken(payload);

    // Calculate expiration time in seconds (15 minutes = 900 seconds)
    const expires_in = 15 * 60;

    return {
      access_token,
      refresh_token,
      expires_in,
    };
  }

  /**
   * Verify access token
   * @param token - JWT access token to verify
   * @returns Decoded token payload
   */
  verifyAccessToken(token: string): TokenPayload {
    return this.jwtService.verify(token, {
      secret: process.env.JWT_ACCESS_SECRET || 'access-secret',
    });
  }

  /**
   * Verify refresh token
   * @param token - JWT refresh token to verify
   * @returns Decoded token payload
   */
  verifyRefreshToken(token: string): TokenPayload {
    return this.jwtService.verify(token, {
      secret: process.env.JWT_REFRESH_SECRET || 'refresh-secret',
    });
  }

  /**
   * Decode token without verification (for reading payload)
   * @param token - JWT token to decode
   * @returns Decoded token payload
   */
  decodeToken(token: string): any {
    return this.jwtService.decode(token);
  }
}
