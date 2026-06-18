import { describe, it, expect, vi, beforeEach } from 'vitest';
import { performTransaction } from '../async-transaction.js';

function createMockClient() {
  return {
    connect: vi.fn().mockResolvedValue(undefined),
    query: vi.fn().mockResolvedValue({ rowCount: 1 }),
    end: vi.fn().mockResolvedValue(undefined),
  };
}

describe('performTransaction', () => {
  let mockClient;

  beforeEach(() => {
    mockClient = createMockClient();
  });

  it('connects to the database', async () => {
    await performTransaction(mockClient);
    expect(mockClient.connect).toHaveBeenCalledOnce();
  });

  it('begins a transaction', async () => {
    await performTransaction(mockClient);

    const beginCall = mockClient.query.mock.calls.find(
      ([sql]) => sql === 'BEGIN'
    );
    expect(beginCall).toBeDefined();
  });

  it('updates two student grades within the transaction', async () => {
    await performTransaction(mockClient);

    const updateCalls = mockClient.query.mock.calls.filter(
      ([sql]) => typeof sql === 'string' && sql.includes('UPDATE students SET grade')
    );
    expect(updateCalls).toHaveLength(2);

    // Student 4444 grade -> 10
    expect(updateCalls[0][1]).toEqual([10, 4444]);
    // Student 3333 grade -> 2
    expect(updateCalls[1][1]).toEqual([2, 3333]);
  });

  it('commits the transaction on success', async () => {
    await performTransaction(mockClient);

    const commitCall = mockClient.query.mock.calls.find(
      ([sql]) => sql === 'COMMIT'
    );
    expect(commitCall).toBeDefined();
  });

  it('does not rollback on success', async () => {
    await performTransaction(mockClient);

    const rollbackCall = mockClient.query.mock.calls.find(
      ([sql]) => sql === 'ROLLBACK'
    );
    expect(rollbackCall).toBeUndefined();
  });

  it('rolls back on update error', async () => {
    let callCount = 0;
    mockClient.query.mockImplementation((sql) => {
      callCount++;
      // Fail on the first UPDATE (4th call: connect implicit, BEGIN, CREATE x2 ... UPDATE)
      if (typeof sql === 'string' && sql.includes('UPDATE') && callCount === 3) {
        return Promise.reject(new Error('Update failed'));
      }
      return Promise.resolve({ rowCount: 1 });
    });

    await expect(performTransaction(mockClient)).rejects.toThrow('Update failed');

    const rollbackCall = mockClient.query.mock.calls.find(
      ([sql]) => sql === 'ROLLBACK'
    );
    expect(rollbackCall).toBeDefined();
  });

  it('executes queries in correct order: BEGIN -> UPDATEs -> COMMIT', async () => {
    await performTransaction(mockClient);

    const sqlCalls = mockClient.query.mock.calls.map(([sql]) => {
      if (sql === 'BEGIN') return 'BEGIN';
      if (sql === 'COMMIT') return 'COMMIT';
      if (typeof sql === 'string' && sql.includes('UPDATE')) return 'UPDATE';
      return 'OTHER';
    });

    const beginIdx = sqlCalls.indexOf('BEGIN');
    const firstUpdateIdx = sqlCalls.indexOf('UPDATE');
    const commitIdx = sqlCalls.indexOf('COMMIT');

    expect(beginIdx).toBeLessThan(firstUpdateIdx);
    expect(firstUpdateIdx).toBeLessThan(commitIdx);
  });

  it('always closes the connection', async () => {
    await performTransaction(mockClient);
    expect(mockClient.end).toHaveBeenCalledOnce();
  });

  it('closes connection even on connect failure', async () => {
    mockClient.connect.mockRejectedValue(new Error('No connection'));

    await expect(performTransaction(mockClient)).rejects.toThrow('No connection');
    expect(mockClient.end).toHaveBeenCalledOnce();
  });
});
