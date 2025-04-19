import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
  Request,
  Query,
  Patch,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { SnippetsService } from './snippets.service';
import { CreateSnippetDto } from './dto/create-snippet.dto';
import { UpdateSnippetDto } from './dto/update-snippet.dto';
import { Snippet } from './schemas/snippet.schema';
import { ExecutionResult } from './schemas/execution-result.schema';
import { AuthGuard } from '@nestjs/passport';
import { CollaboratorDto } from './dto/collaborator.dto';
import { AuthenticatedRequest } from 'src/auth/authenticated-request.interface';
import { SetPublicDto } from './dto/set-public.dto';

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
    @Request() req: AuthenticatedRequest,
    @Body() createSnippetDto: CreateSnippetDto,
  ): Promise<Snippet> {
    createSnippetDto.ownerId = req.user.userId;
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
    @Request() req: AuthenticatedRequest,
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
      req.user.userId,
      title,
      pageNum,
      limitNum,
      collaboratorOnlyFlag,
    );
  }

  @Get('public')
  @ApiOperation({ summary: 'List all public snippets' })
  @ApiResponse({ status: 200, type: [Snippet] })
  async listPublic(
    @Query('title') title: string,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    return this.snippetsService.findPublic(title, pageNum, limitNum);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a code snippet by id' })
  @ApiResponse({
    status: 200,
    description: 'Return the snippet.',
    type: Snippet,
  })
  async findOne(
    @Param('id') id: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<Snippet> {
    return this.snippetsService.findOne(id, req.user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a code snippet by id' })
  @ApiResponse({
    status: 200,
    description: 'The snippet has been successfully updated.',
    type: Snippet,
  })
  async update(
    @Param('id') id: string,
    @Body() updateSnippetDto: UpdateSnippetDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<Snippet> {
    updateSnippetDto.ownerId = req.user.userId;
    return this.snippetsService.update(id, updateSnippetDto, req.user.userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a code snippet by id' })
  @ApiResponse({
    status: 200,
    description: 'The snippet has been successfully deleted.',
    type: Snippet,
  })
  async delete(
    @Param('id') id: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<Snippet> {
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
    @Request() req: AuthenticatedRequest,
  ): Promise<ExecutionResult> {
    return this.snippetsService.execute(id, req.user.userId);
  }

  @Post(':id/collaborators')
  @ApiOperation({ summary: 'Add a collaborator to a snippet by username' })
  addCollaborator(
    @Param('id') snippetId: string,
    @Body() collaboratorDto: CollaboratorDto,
    @Request() req: AuthenticatedRequest,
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
    @Request() req: AuthenticatedRequest,
  ): Promise<Snippet> {
    return this.snippetsService.removeCollaborator(
      snippetId,
      req.user.userId,
      collaboratorUsername,
    );
  }

  @Post(':id/fork')
  @ApiOperation({ summary: 'Fork a public snippet into your account' })
  @ApiResponse({ status: 201, type: Snippet })
  async forkSnippet(
    @Param('id') id: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<Snippet> {
    return this.snippetsService.forkSnippet(id, req.user.userId);
  }

  @Patch(':id/change-visibility')
  @ApiOperation({ summary: 'Set snippet visibility to public/private' })
  @ApiResponse({ status: 200, type: Snippet })
  async setPublic(
    @Param('id') id: string,
    @Body() dto: SetPublicDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<Snippet> {
    return this.snippetsService.setPublic(id, dto.isPublic, req.user.userId);
  }
}
