import { ApiProperty } from '@nestjs/swagger';

export class RegisterDeviceTokenRequestDto {
  @ApiProperty()
  pushToken!: string;
}
