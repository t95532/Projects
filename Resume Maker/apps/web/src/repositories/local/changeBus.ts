/**
 * Change notifications within this tab and across tabs (DATABASE_SCHEMA.md §5.3).
 * Messages carry IDs and revisions only — never resume content.
 */
import { z } from 'zod';
import type { ChangeEvent, Unsubscribe } from '../types.ts';

export const CHANNEL_NAME = 'applymate';

const tableName = z.enum(['resumes', 'profiles']);
const MessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('saved'), table: tableName, id: z.string(), revision: z.int() }),
  z.object({ type: z.literal('deleted'), table: tableName, id: z.string() }),
  z.object({ type: z.literal('cleared') }),
  z.object({ type: z.literal('erased') }),
]);

export class ChangeBus {
  private readonly listeners = new Set<(e: ChangeEvent) => void>();
  private readonly channel: BroadcastChannel | undefined;

  constructor(channelName = CHANNEL_NAME) {
    this.channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(channelName) : undefined;
    this.channel?.addEventListener('message', (msg: MessageEvent<unknown>) => {
      // Same-origin only, but still validated: never trust message shape.
      const parsed = MessageSchema.safeParse(msg.data);
      if (parsed.success) this.emitLocal(parsed.data);
    });
  }

  /** Notify listeners in this tab and all other tabs. */
  publish(e: ChangeEvent): void {
    this.emitLocal(e);
    this.channel?.postMessage(e);
  }

  subscribe(listener: (e: ChangeEvent) => void): Unsubscribe {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  close(): void {
    this.listeners.clear();
    this.channel?.close();
  }

  private emitLocal(e: ChangeEvent) {
    for (const l of this.listeners) l(e);
  }
}
