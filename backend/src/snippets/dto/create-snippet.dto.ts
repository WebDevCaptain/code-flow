import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateSnippetDto {
  @ApiProperty({ description: 'Title of the code snippet' })
  @IsNotEmpty()
  @IsString()
  title: string;

  @ApiProperty({ description: 'Code content' })
  @IsNotEmpty()
  @IsString()
  content: string;

  @ApiProperty({ description: 'Programming language', default: 'python' })
  @IsNotEmpty()
  @IsString()
  language: string;

  // @ApiProperty({ description: 'Collaborators', default: [] })
  // collaborators: string[];

  @IsOptional()
  ownerId: string;
}
