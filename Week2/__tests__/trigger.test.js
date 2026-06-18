import { describe, it, expect, vi, beforeEach } from 'vitest';

// trigger.js is CJS, dynamic-import to load it
const triggerModule = await import('../optional advanced SQL/trigger.js');
const { execQuery, seedDatabase } = triggerModule;

function createMockPool() {
  const mockClient = {
    query: vi.fn().mockResolvedValue({ rows: [] }),
    release: vi.fn(),
  };

  return {
    connect: vi.fn().mockResolvedValue(mockClient),
    end: vi.fn().mockResolvedValue(undefined),
    _mockClient: mockClient,
  };
}

describe('execQuery', () => {
  let mockPool;

  beforeEach(() => {
    mockPool = createMockPool();
  });

  it('acquires a client from the pool', async () => {
    await execQuery('SELECT 1', [], mockPool);
    expect(mockPool.connect).toHaveBeenCalledOnce();
  });

  it('executes the query with params', async () => {
    await execQuery('SELECT * FROM users WHERE id = $1', [42], mockPool);
    expect(mockPool._mockClient.query).toHaveBeenCalledWith(
      'SELECT * FROM users WHERE id = $1',
      [42]
    );
  });

  it('returns the query result', async () => {
    mockPool._mockClient.query.mockResolvedValue({ rows: [{ id: 1 }] });

    const result = await execQuery('SELECT 1', [], mockPool);
    expect(result.rows).toEqual([{ id: 1 }]);
  });

  it('releases the client after successful query', async () => {
    await execQuery('SELECT 1', [], mockPool);
    expect(mockPool._mockClient.release).toHaveBeenCalledOnce();
  });

  it('releases the client even on query error', async () => {
    mockPool._mockClient.query.mockRejectedValue(new Error('Syntax error'));

    await expect(execQuery('BAD SQL', [], mockPool)).rejects.toThrow('Syntax error');
    expect(mockPool._mockClient.release).toHaveBeenCalledOnce();
  });

  it('uses empty params array by default', async () => {
    await execQuery('SELECT 1', undefined, mockPool);
    // Should not throw
    expect(mockPool._mockClient.query).toHaveBeenCalled();
  });
});

describe('seedDatabase (trigger)', () => {
  let mockPool;

  beforeEach(() => {
    mockPool = createMockPool();
  });

  it('creates the trigger function', async () => {
    await seedDatabase(mockPool);

    const calls = mockPool._mockClient.query.mock.calls;
    const triggerFnCall = calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes('CREATE OR REPLACE FUNCTION check_project_dates()')
    );
    expect(triggerFnCall).toBeDefined();
  });

  it('creates the trigger', async () => {
    await seedDatabase(mockPool);

    const calls = mockPool._mockClient.query.mock.calls;
    const triggerCall = calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes('CREATE TRIGGER end_date_trigger')
    );
    expect(triggerCall).toBeDefined();
  });

  it('creates function before trigger (correct order)', async () => {
    await seedDatabase(mockPool);

    const calls = mockPool._mockClient.query.mock.calls.map(([sql]) => sql);
    const fnIdx = calls.findIndex((sql) => sql.includes('CREATE OR REPLACE FUNCTION'));
    const triggerIdx = calls.findIndex((sql) => sql.includes('CREATE TRIGGER'));

    expect(fnIdx).toBeLessThan(triggerIdx);
  });

  it('closes the pool after completion', async () => {
    await seedDatabase(mockPool);
    expect(mockPool.end).toHaveBeenCalledOnce();
  });

  it('closes the pool on error and rethrows', async () => {
    mockPool._mockClient.query.mockRejectedValue(new Error('Permission denied'));

    await expect(seedDatabase(mockPool)).rejects.toThrow('Permission denied');
    expect(mockPool.end).toHaveBeenCalledOnce();
  });
});
