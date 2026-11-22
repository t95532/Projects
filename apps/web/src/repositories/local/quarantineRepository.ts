/** Access to records set aside because they failed validation (DATABASE_SCHEMA.md §3.6). */
import { mapStorageError } from '../errors.ts';
import type { ChangeBus } from './changeBus.ts';
import type { ApplyMateDB, QuarantineRecord } from './db.ts';

export type QuarantineEntry = {
  qid: number;
  table: QuarantineRecord['table'];
  quarantinedAt: string;
  /** Field paths and messages only. */
  reason: string;
};

export class LocalQuarantineRepository {
  constructor(
    private readonly db: ApplyMateDB,
    private readonly bus: ChangeBus,
  ) {}

  async list(table: QuarantineRecord['table']): Promise<QuarantineEntry[]> {
    const rows = await this.db.quarantine.where('table').equals(table).sortBy('quarantinedAt');
    return rows.flatMap((r) =>
      r.qid === undefined ? [] : [{ qid: r.qid, table: r.table, quarantinedAt: r.quarantinedAt, reason: r.reason }],
    );
  }

  /** The original raw record, for the user to download. */
  async raw(qid: number): Promise<unknown> {
    return (await this.db.quarantine.get(qid))?.record;
  }

  async delete(qid: number): Promise<void> {
    try {
      await this.db.quarantine.delete(qid);
    } catch (e) {
      throw mapStorageError(e);
    }
    // Lists show quarantine counts; let every tab refresh.
    this.bus.publish({ type: 'cleared' });
  }
}
