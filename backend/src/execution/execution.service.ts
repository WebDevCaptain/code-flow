import { Injectable } from '@nestjs/common';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

const execPromise = promisify(exec);

@Injectable()
export class ExecutionService {
  async executePythonCode(
    code: string,
  ): Promise<{ result: string; status: string; executionTime: number }> {
    // Create a temporary directory if not exists
    const tempDir = path.join(__dirname, '../../temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir);
    }
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    const filename = path.join(tempDir, `snippet_${uuidv4()}.py`);
    fs.writeFileSync(filename, code);

    const startTime = Date.now();
    try {
      // Execute python code with a timeout of 5 seconds
      const { stdout, stderr } = await execPromise(`python ${filename}`, {
        timeout: 5000,
      });
      const executionTime = Date.now() - startTime;
      fs.unlinkSync(filename); // clean up the temp file
      if (stderr) {
        return { result: stderr, status: 'error', executionTime };
      }
      return { result: stdout, status: 'success', executionTime };
    } catch (error) {
      const executionTime = Date.now() - startTime;
      fs.unlinkSync(filename);
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      return { result: error.message, status: 'error', executionTime };
    }
  }
}
