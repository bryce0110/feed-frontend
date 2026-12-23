#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/58e1c4e8dee38fbe85317834ba86856c4034aa26a7ef22159642ca9a17b871e2/contract';
import endContract from '../../snapshots/58e1c4e8dee38fbe85317834ba86856c4034aa26a7ef22159642ca9a17b871e2/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'FeedItem',
        columns: [
          col('author', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('image', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('progress', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sourceId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'FeedItem',
        index: 'FeedItem_createdAt_id_idx',
        columns: ['createdAt', 'id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'FeedItem',
        index: 'FeedItem_sourceId_key',
        columns: ['sourceId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'FeedItem',
        index: 'FeedItem_type_createdAt_idx',
        columns: ['type', 'createdAt'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
