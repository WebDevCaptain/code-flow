/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Injectable } from '@nestjs/common';

@Injectable()
export class CrdtService {
  /**
   * For this MVP we assume a very basic operation:
   * Operation: { position: number, type: 'insert' | 'delete', text?: string, length?: number }
   */
  applyOperation(currentState: string, operation: any): string {
    if (operation.type === 'insert' && typeof operation.text === 'string') {
      return (
        currentState.slice(0, operation.position) +
        operation.text +
        currentState.slice(operation.position)
      );
    } else if (
      operation.type === 'delete' &&
      typeof operation.length === 'number'
    ) {
      return (
        currentState.slice(0, operation.position) +
        currentState.slice(operation.position + operation.length)
      );
    }
    return currentState;
  }
}
