/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { SnippetsService } from './snippets.service';
import { CreateSnippetDto } from './dto/create-snippet.dto';
import { UpdateSnippetDto } from './dto/update-snippet.dto';
import { Snippet } from './schemas/snippet.schema';
import { ExecutionResult } from './schemas/execution-result.schema';
import { AuthGuard } from '@nestjs/passport';
import { CollaboratorDto } from './dto/collaborator.dto';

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
  async create(
    @Request() req,
    @Body() createSnippetDto: CreateSnippetDto,
  ): Promise<Snippet> {
    createSnippetDto.ownerId = req.user.userId as string;
    return this.snippetsService.create(createSnippetDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all code snippets' })
  @ApiResponse({
    status: 200,
    description: 'Return all snippets.',
    type: [Snippet],
  })
  async findAll(
    @Request() req,
    @Query('title') title: string,
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Query('collaboratorOnly') collaboratorOnly: string,
  ): Promise<{
    snippets: Snippet[];
    totalCount: number;
  }> {
    // console.log(`User: ${JSON.stringify(req.user)}`);
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 10;

    const collaboratorOnlyFlag = collaboratorOnly === 'true';

    return this.snippetsService.findAll(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      req.user.userId as string,
      title,
      pageNum,
      limitNum,
      collaboratorOnlyFlag,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a code snippet by id' })
  @ApiResponse({
    status: 200,
    description: 'Return the snippet.',
    type: Snippet,
  })
  async findOne(@Param('id') id: string, @Request() req): Promise<Snippet> {
    return this.snippetsService.findOne(id, req.user.userId);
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
    @Request() req,
  ): Promise<Snippet> {
    updateSnippetDto.ownerId = req.user.userId as string;
    return this.snippetsService.update(id, updateSnippetDto, req.user.userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a code snippet by id' })
  @ApiResponse({
    status: 200,
    description: 'The snippet has been successfully deleted.',
    type: Snippet,
  })
  async delete(@Param('id') id: string, @Request() req): Promise<Snippet> {
    return this.snippetsService.delete(id, req.user.userId);
  }

  @Post(':id/execute')
  @ApiOperation({ summary: 'Execute a code snippet and store the result' })
  @ApiResponse({
    status: 200,
    description: 'The execution result of the snippet.',
    type: ExecutionResult,
  })
  async execute(
    @Param('id') id: string,
    @Request() req,
  ): Promise<ExecutionResult> {
    return this.snippetsService.execute(id, req.user.userId);
  }

  @Post(':id/collaborators')
  @ApiOperation({ summary: 'Add a collaborator to a snippet by username' })
  addCollaborator(
    @Param('id') snippetId: string,
    @Body() collaboratorDto: CollaboratorDto,
    @Request() req,
  ): Promise<Snippet> {
    return this.snippetsService.addCollaborator(
      snippetId,
      req.user.userId,
      collaboratorDto.username,
    );
  }

  @Delete(':id/collaborators/:username')
  @ApiOperation({ summary: 'Remove a collaborator from a snippet by username' })
  removeCollaborator(
    @Param('id') snippetId: string,
    @Param('username') collaboratorUsername: string,
    @Request() req,
  ): Promise<Snippet> {
    return this.snippetsService.removeCollaborator(
      snippetId,
      req.user.userId,
      collaboratorUsername,
    );
  }
}
