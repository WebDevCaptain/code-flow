import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Snippet, SnippetDocument } from './schemas/snippet.schema';
import {
  ExecutionResult,
  ExecutionResultDocument,
} from './schemas/execution-result.schema';
import { CreateSnippetDto } from './dto/create-snippet.dto';
import { UpdateSnippetDto } from './dto/update-snippet.dto';
import { ExecutionService } from '../execution/execution.service';

@Injectable()
export class SnippetsService {
  constructor(
    @InjectModel(Snippet.name) private snippetModel: Model<SnippetDocument>,
    @InjectModel(ExecutionResult.name)
    private executionResultModel: Model<ExecutionResultDocument>,
    private executionService: ExecutionService,
  ) {}

  async create(createSnippetDto: CreateSnippetDto): Promise<Snippet> {
    const createdSnippet = new this.snippetModel(createSnippetDto);
    return createdSnippet.save();
  }

  async findAll(): Promise<Snippet[]> {
    return this.snippetModel.find().exec();
  }

  async findOne(id: string): Promise<Snippet> {
    const snippet = await this.snippetModel.findById(id).exec();
    if (!snippet) {
      throw new NotFoundException(`Snippet with id ${id} not found`);
    }
    return snippet;
  }

  async update(
    id: string,
    updateSnippetDto: UpdateSnippetDto,
  ): Promise<Snippet> {
    const updatedSnippet = await this.snippetModel
      .findByIdAndUpdate(id, updateSnippetDto, { new: true })
      .exec();
    if (!updatedSnippet) {
      throw new NotFoundException(`Snippet with id ${id} not found`);
    }
    return updatedSnippet;
  }

  async delete(id: string): Promise<Snippet> {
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

  async execute(id: string) {
    const snippet = await this.findOne(id);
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
}
