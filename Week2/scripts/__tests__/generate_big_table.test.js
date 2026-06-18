import { describe, it, expect, vi, beforeEach } from 'vitest';
import { seedDatabase, performanceQueries } from '../generate_big_table.js';

function createMockClient() {
  return {
    connect: vi.fn().mockResolvedValue(undefined),
    query: vi.fn().mockResolvedValue({ rows: [] }),
    end: vi.fn().mockResolvedValue(undefined),
  };
}

describe('seedDatabase (generate_big_table)', () => {
  let mockClient;

  beforeEach(() => {
    mockClient = createMockClient();
  });

  it('connects and creates the big table', async () => {
    await seedDatabase(mockClient);

    expect(mockClient.connect).toHaveBeenCalledOnce();

    const createCall = mockClient.query.mock.calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes('CREATE TABLE IF NOT EXISTS big')
    );
    expect(createCall).toBeDefined();
  });

  it('truncates the table before seeding', async () => {
    await seedDatabase(mockClient);

    const truncateCall = mockClient.query.mock.calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes('TRUNCATE TABLE big RESTART IDENTITY')
    );
    expect(truncateCall).toBeDefined();
  });

  it('performs batch inserts with correct placeholder format', async () => {
    await seedDatabase(mockClient);

    const insertCalls = mockClient.query.mock.calls.filter(
      ([sql]) => typeof sql === 'string' && sql.includes('INSERT INTO big(number) VALUES')
    );
    expect(insertCalls.length).toBe(100);

    // Each batch should have 20000 values
    const [sql, values] = insertCalls[0];
    expect(values).toHaveLength(20000);
    expect(sql).toContain('($1)');
    expect(sql).toContain('($20000)');
  });

  it('generates sequential values across batches', async () => {
    await seedDatabase(mockClient);

    const insertCalls = mockClient.query.mock.calls.filter(
      ([sql]) => typeof sql === 'string' && sql.includes('INSERT INTO big(number) VALUES')
    );

    // First batch: 1 to 20000
    expect(insertCalls[0][1][0]).toBe(1);
    expect(insertCalls[0][1][19999]).toBe(20000);

    // Second batch: 20001 to 40000
    expect(insertCalls[1][1][0]).toBe(20001);
    expect(insertCalls[1][1][19999]).toBe(40000);
  });

  it('rethrows errors from queries', async () => {
    mockClient.query.mockRejectedValue(new Error('Disk full'));

    await expect(seedDatabase(mockClient)).rejects.toThrow('Disk full');
  });
});

describe('performanceQueries', () => {
  let mockClient;

  beforeEach(() => {
    mockClient = createMockClient();
  });

  it('runs DISCARD ALL before each performance test', async () => {
    await performanceQueries(mockClient);

    const discardCalls = mockClient.query.mock.calls.filter(
      ([sql]) => typeof sql === 'string' && sql === 'DISCARD ALL'
    );
    expect(discardCalls.length).toBe(3);
  });

  it('queries by primary key', async () => {
    await performanceQueries(mockClient);

    const pkQuery = mockClient.query.mock.calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes('WHERE id_pk = $1')
    );
    expect(pkQuery).toBeDefined();
    expect(pkQuery[1]).toEqual([230]);
  });

  it('queries by non-indexed column', async () => {
    await performanceQueries(mockClient);

    const noIndexQuery = mockClient.query.mock.calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes('WHERE number = $1') && !sql.includes('id_pk')
    );
    expect(noIndexQuery).toBeDefined();
  });

  it('creates an index on the number column', async () => {
    await performanceQueries(mockClient);

    const indexQuery = mockClient.query.mock.calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes('CREATE INDEX IF NOT EXISTS idx_big_number')
    );
    expect(indexQuery).toBeDefined();
  });

  it('always closes the connection', async () => {
    await performanceQueries(mockClient);
    expect(mockClient.end).toHaveBeenCalledOnce();
  });

  it('closes connection on error and rethrows', async () => {
    mockClient.query.mockRejectedValue(new Error('Query failed'));

    await expect(performanceQueries(mockClient)).rejects.toThrow('Query failed');
    expect(mockClient.end).toHaveBeenCalledOnce();
  });
});
