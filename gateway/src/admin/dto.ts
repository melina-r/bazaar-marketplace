import { ApiProperty } from '@nestjs/swagger';

export class CreateAdminUserRequestDto {
  @ApiProperty()
  uid!: string;
}

export class CreateAdminUserResponseDto {
  @ApiProperty()
  uid!: string;
}
