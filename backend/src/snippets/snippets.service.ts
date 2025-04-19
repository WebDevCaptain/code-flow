import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Snippet,
  SnippetDocument,
  SnippetFilter,
} from './schemas/snippet.schema';
import {
  ExecutionResult,
  ExecutionResultDocument,
} from './schemas/execution-result.schema';
import { CreateSnippetDto } from './dto/create-snippet.dto';
import { UpdateSnippetDto } from './dto/update-snippet.dto';
import { ExecutionService } from '../execution/execution.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class SnippetsService {
  constructor(
    @InjectModel(Snippet.name) private snippetModel: Model<SnippetDocument>,
    @InjectModel(ExecutionResult.name)
    private executionResultModel: Model<ExecutionResultDocument>,
    private executionService: ExecutionService,
    private usersService: UsersService,
  ) {}

  async create(createSnippetDto: CreateSnippetDto): Promise<Snippet> {
    const owner = await this.usersService.findById(createSnippetDto.ownerId);

    if (!owner) {
      throw new NotFoundException('Owner not found');
    }

    const createdSnippet = await this.snippetModel.create(createSnippetDto);
    createdSnippet.collaborators = [owner];

    await createdSnippet.save();

    return createdSnippet;
  }

  async findAll(
    ownerId: string,
    title: string,
    page: number,
    limit: number,
    collaboratorOnly?: boolean,
  ): Promise<{
    snippets: Snippet[];
    totalCount: number;
  }> {
    let query: SnippetFilter = {};

    if (collaboratorOnly) {
      // Only list snippets where the user is added as a collaborator (and not the owner).
      query = { collaborators: ownerId, ownerId: { $ne: ownerId } };
    } else {
      // Default: list snippets where the user is the owner
      query = {
        ownerId,
      };
    }

    if (title) {
      query.title = { $regex: title, $options: 'i' }; // case-insensitive search
    }
    const skip = (page - 1) * limit;

    const snippets = await this.snippetModel
      .find(query)
      // .populate('collaborators', 'username')
      .skip(skip)
      .limit(limit)
      .exec();

    const totalCount = await this.snippetModel.countDocuments(query);

    return {
      snippets,
      totalCount,
    };
  }

  async findOne(id: string, currentUserId: string): Promise<Snippet> {
    const snippet = await this.snippetModel
      .findById(id)
      .populate('collaborators', 'username')
      .exec();
    if (!snippet) {
      throw new NotFoundException(`Snippet with id ${id} not found`);
    }
    if (
      snippet.ownerId.toString() !== currentUserId &&
      !snippet.collaborators.some(
        (collab) => collab._id.toString() === currentUserId,
      )
    ) {
      throw new ForbiddenException(
        'You are not authorized to access this snippet',
      );
    }

    // console.log(JSON.stringify(snippet));

    return snippet;
  }

  async update(
    id: string,
    updateSnippetDto: UpdateSnippetDto,
    currentUserId: string,
  ): Promise<Snippet> {
    const snippet = await this.snippetModel.findById(id).exec();
    if (!snippet) {
      throw new NotFoundException(`Snippet with id ${id} not found`);
    }

    if (
      snippet.ownerId.toString() !== currentUserId &&
      !snippet.collaborators.some(
        (collab) => collab._id.toString() === currentUserId,
      )
    ) {
      throw new ForbiddenException(
        'You are not authorized to update this snippet',
      );
    }

    if (updateSnippetDto.ownerId) {
      updateSnippetDto.ownerId = snippet.ownerId.toString();
    }

    const updatedSnippet = await this.snippetModel
      .findByIdAndUpdate(id, updateSnippetDto, { new: true })
      .exec();
    if (!updatedSnippet) {
      throw new NotFoundException(`Snippet with id ${id} not found`);
    }
    return updatedSnippet;
  }

  async delete(id: string, currentUserId: string): Promise<Snippet> {
    const snippet = await this.snippetModel.findById(id).exec();
    if (!snippet) {
      throw new NotFoundException(`Snippet with id ${id} not found`);
    }

    if (snippet.ownerId.toString() !== currentUserId) {
      throw new ForbiddenException(
        'You are not authorized to delete this snippet',
      );
    }
    const deletedSnippet = await this.snippetModel.findByIdAndDelete(id).exec();
    if (!deletedSnippet) {
      throw new NotFoundException(`Snippet with id ${id} not found`);
    }
    // Also remove the execution result if it exists (TODO: refactor to use transactions or delete hook on snippet model)
    await this.executionResultModel
      .findOneAndDelete({ snippetId: deletedSnippet._id })
      .exec();
    return deletedSnippet;
  }

  async execute(id: string, currentUserId: string): Promise<ExecutionResult> {
    const snippet = await this.findOne(id, currentUserId);

    // Check if it's the snippet owner or a collaborator
    if (
      snippet.ownerId.toString() !== currentUserId &&
      !snippet.collaborators.some(
        (collab) => collab._id.toString() === currentUserId,
      )
    ) {
      throw new ForbiddenException(
        'You are not authorized to execute this snippet',
      );
    }

    const executionOutcome = await this.executionService.executePythonCode(
      snippet.content,
    );

    // Upsert execution result: if one exists for the snippet, update it; otherwise, insert a new one
    const executionResult = await this.executionResultModel
      .findOneAndUpdate(
        { snippetId: id },
        {
          snippetId: id,
          result: executionOutcome.result,
          status: executionOutcome.status,
          executionTime: executionOutcome.executionTime,
        },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      )
      .exec();
    return executionResult;
  }

  async addCollaborator(
    snippetId: string,
    currentUserId: string,
    collaboratorUsername: string,
  ): Promise<Snippet> {
    // Retrieve snippet first.
    const snippet = await this.snippetModel
      .findById(snippetId)
      .populate('collaborators', 'username')
      .exec();
    if (!snippet) {
      throw new NotFoundException(`Snippet with id ${snippetId} not found`);
    }
    // Authorization: allow add only if currentUser is owner or already a collaborator.
    if (
      snippet.ownerId.toString() !== currentUserId &&
      !snippet.collaborators
        .map((c) => c._id.toString())
        .includes(currentUserId)
    ) {
      throw new ForbiddenException(
        'You are not authorized to add collaborators to this snippet',
      );
    }
    // Find the user by username (assume you have a User model available, or delegate to UsersService)
    // For example, if you inject the UsersService:
    const userToAdd =
      await this.usersService.findByUsername(collaboratorUsername);
    if (!userToAdd) {
      throw new NotFoundException(
        `User with username ${collaboratorUsername} not found`,
      );
    }
    // // Prevent adding the owner as a collaborator.
    // if (snippet.ownerId.toString() === userToAdd._id.toString()) {
    //   throw new ForbiddenException('Owner cannot be added as a collaborator');
    // }
    // Check for duplicates.
    if (
      !snippet.collaborators
        .map((c) => c._id.toString())
        .includes(userToAdd._id.toString())
    ) {
      snippet.collaborators.push(userToAdd);
      await snippet.save();
    }
    return this.findOne(snippetId, currentUserId);
  }

  async removeCollaborator(
    snippetId: string,
    currentUserId: string,
    collaboratorUsername: string,
  ): Promise<Snippet> {
    const snippet = await this.snippetModel
      .findById(snippetId)
      .populate('collaborators', 'username')
      .exec();
    if (!snippet) {
      throw new NotFoundException(`Snippet with id ${snippetId} not found`);
    }
    // Authorization: allow removal if currentUser is owner or collaborator.
    if (
      snippet.ownerId.toString() !== currentUserId &&
      !snippet.collaborators
        .map((c) => c._id.toString())
        .includes(currentUserId)
    ) {
      throw new ForbiddenException(
        'You are not authorized to remove collaborators from this snippet',
      );
    }
    // Find user by username.
    const userToRemove =
      await this.usersService.findByUsername(collaboratorUsername);
    if (!userToRemove) {
      throw new NotFoundException(
        `User with username ${collaboratorUsername} not found`,
      );
    }
    // Owner cannot be removed.
    if (snippet.ownerId.toString() === userToRemove._id.toString()) {
      throw new ForbiddenException('Cannot remove the snippet owner');
    }
    // Remove collaborator from snippet
    snippet.collaborators = snippet.collaborators.filter(
      (c) => c._id.toString() !== userToRemove._id.toString(),
    );
    await snippet.save();
    return this.findOne(snippetId, currentUserId);
  }

  /**
   * List only public snippets (paginated, optional title search).
   */
  async findPublic(
    title: string,
    page: number,
    limit: number,
  ): Promise<{ snippets: Snippet[]; totalCount: number }> {
    const query: SnippetFilter = { isPublic: true };
    if (title) {
      query.title = { $regex: title, $options: 'i' };
    }
    const skip = (page - 1) * limit;

    const snippets = await this.snippetModel
      .find(query)
      .skip(skip)
      .limit(limit)
      .exec();

    const totalCount = await this.snippetModel.countDocuments(query);
    return { snippets, totalCount };
  }

  /**
   * Toggle public/private on a snippet (owner only).
   */
  async setPublic(
    id: string,
    isPublic: boolean,
    currentUserId: string,
  ): Promise<Snippet> {
    const snippet = await this.snippetModel.findById(id).exec();
    if (!snippet) {
      throw new NotFoundException(`Snippet with id ${id} not found`);
    }
    if (snippet.ownerId.toString() !== currentUserId) {
      throw new ForbiddenException('Not authorized');
    }
    snippet.isPublic = isPublic;
    await snippet.save();
    return snippet;
  }

  /**
   * Fork a public snippet into user's account.
   */
  async forkSnippet(snippetId: string, newOwnerId: string): Promise<Snippet> {
    const original = await this.snippetModel.findById(snippetId).exec();
    if (!original || !original.isPublic) {
      throw new NotFoundException('Public snippet not found');
    }

    const user = await this.usersService.findById(newOwnerId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const forkData = {
      title: `Forked: ${original.title}`,
      content: original.content,
      language: original.language,
      ownerId: newOwnerId,
      collaborators: [user],
      isPublic: false,
    };

    const forked = await this.snippetModel.create(forkData);
    return forked;
  }
}
