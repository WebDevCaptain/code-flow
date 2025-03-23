import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { SnippetsService } from './snippets.service';
import { CreateSnippetDto } from './dto/create-snippet.dto';
import { UpdateSnippetDto } from './dto/update-snippet.dto';
import { Snippet } from './schemas/snippet.schema';
import { ExecutionResult } from './schemas/execution-result.schema';
import { AuthGuard } from '@nestjs/passport';

@ApiTags('snippets')
@UseGuards(AuthGuard('jwt'))
@Controller('snippets')
export class SnippetsController {
  constructor(private readonly snippetsService: SnippetsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new code snippet' })
  @ApiResponse({
    status: 201,
    description: 'The snippet has been successfully created.',
    type: Snippet,
  })
  async create(@Body() createSnippetDto: CreateSnippetDto): Promise<Snippet> {
    return this.snippetsService.create(createSnippetDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all code snippets' })
  @ApiResponse({
    status: 200,
    description: 'Return all snippets.',
    type: [Snippet],
  })
  async findAll(): Promise<Snippet[]> {
    return this.snippetsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a code snippet by id' })
  @ApiResponse({
    status: 200,
    description: 'Return the snippet.',
    type: Snippet,
  })
  async findOne(@Param('id') id: string): Promise<Snippet> {
    return this.snippetsService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a code snippet by id' })
  @ApiResponse({
    status: 200,
    description: 'The snippet has been successfully updated.',
    type: Snippet,
  })
  async update(
    @Param('id') id: string,
    @Body() updateSnippetDto: UpdateSnippetDto,
  ): Promise<Snippet> {
    return this.snippetsService.update(id, updateSnippetDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a code snippet by id' })
  @ApiResponse({
    status: 200,
    description: 'The snippet has been successfully deleted.',
    type: Snippet,
  })
  async delete(@Param('id') id: string): Promise<Snippet> {
    return this.snippetsService.delete(id);
  }

  @Post(':id/execute')
  @ApiOperation({ summary: 'Execute a code snippet and store the result' })
  @ApiResponse({
    status: 200,
    description: 'The execution result of the snippet.',
    type: ExecutionResult,
  })
  async execute(@Param('id') id: string) {
    return this.snippetsService.execute(id);
  }
}
