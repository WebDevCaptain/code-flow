import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CollaboratorDto {
  @ApiProperty({ description: 'Username of the collaborator to add/remove' })
  @IsNotEmpty()
  @IsString()
  username: string;
}
