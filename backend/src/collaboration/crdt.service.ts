/* eslint-disable @typescript-eslint/no-base-to-string */
import { Injectable } from '@nestjs/common';
import * as Y from 'yjs';
import { Buffer } from 'buffer';

@Injectable()
export class CrdtService {
  // Maintain a map from snippetId to Y.Doc instance
  private docs: Map<string, Y.Doc> = new Map();

  /**
   * Get (or create) the Y.Doc for a given snippet.
   * If creating, initialize with the current snippet content.
   */
  getDoc(snippetId: string, initialContent: string): Y.Doc {
    if (!this.docs.has(snippetId)) {
      const doc = new Y.Doc();
      const yText = doc.getText('content');
      yText.insert(0, initialContent);
      this.docs.set(snippetId, doc);
    }
    return this.docs.get(snippetId) as Y.Doc;
  }

  /**
   * Apply a Yjs update (encoded in base64) to the Y.Doc.
   */
  applyUpdate(snippetId: string, updateBase64: string): void {
    console.log('applyUpdate', atob(updateBase64));

    const update = Uint8Array.from(Buffer.from(updateBase64, 'base64'));

    const doc = this.docs.get(snippetId);

    console.log('doc', doc?.getText('content').toString());

    if (doc) {
      Y.applyUpdate(doc, update);
    }
  }

  /**
   * Retrieve the current content from the Y.Doc.
   */
  getCurrentContent(snippetId: string): string {
    const doc = this.docs.get(snippetId);
    if (doc) {
      return doc.getText('content').toString();
    }
    return '';
  }

  /**
   * Remove the Y.Doc from memory (e.g. when a session ends).
   */
  removeDoc(snippetId: string): void {
    this.docs.delete(snippetId);
  }
}
