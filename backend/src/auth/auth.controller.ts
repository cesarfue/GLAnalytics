import { Controller, Post, Body, Param, ParseIntPipe } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { SetPasswordDto } from './dto/set-password.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('set-password/:userId')
  async setPassword(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() setPasswordDto: SetPasswordDto,
  ) {
    return this.authService.setPassword(userId, setPasswordDto);
  }
}
