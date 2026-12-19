// How many messages are kept (and saved with the run) for the history view.
const KEPT = 300;

export class MessageLog {
  private messages: string[] = [];
  // How many have been added, ever (for since).
  private added = 0;

  add(message: string): void {
    this.messages.push(message);
    this.added++;
    if (this.messages.length > KEPT) this.messages.shift();
  }

  recent(count: number): string[] {
    return this.messages.slice(-count);
  }

  // Every message kept, oldest first.
  all(): string[] {
    return [...this.messages];
  }

  // A mark to read the messages added after it by (since).
  mark(): number {
    return this.added;
  }

  // The messages added since mark() gave `from` (those still kept).
  since(from: number): string[] {
    const n = Math.min(this.added - from, this.messages.length);
    return n > 0 ? this.messages.slice(-n) : [];
  }

  clear(): void {
    this.messages = [];
  }
}
