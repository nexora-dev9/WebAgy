import fs from 'node:fs';
import { rename, writeFile } from 'node:fs/promises';

const limit = 100;

export class ActivityHistory {
  constructor(file) {
    this.file = file;
    this.items = [];
    this.revision = 0;
    this.savedRevision = 0;
    try {
      const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (Array.isArray(saved)) this.items = saved.slice(-limit);
    } catch {}
  }

  record(item) {
    this.items.push(item);
    if (this.items.length > limit) this.items.shift();
    this.revision++;
    if (this.timer) return;
    this.timer = setTimeout(() => this.flush().catch(reportHistoryError), 150);
    this.timer.unref();
  }

  flush() {
    clearTimeout(this.timer);
    this.timer = null;
    if (!this.writing) this.writing = this.#persist().finally(() => { this.writing = null; });
    return this.writing;
  }

  async #persist() {
    const temporary = this.file + '.tmp';
    while (this.savedRevision !== this.revision) {
      const revision = this.revision;
      await writeFile(temporary, JSON.stringify(this.items));
      await rename(temporary, this.file);
      this.savedRevision = revision;
    }
  }
}

export function reportHistoryError(error) {
  console.error('Could not save WebAgy activity history: ' + (error.code || 'unknown error'));
}
