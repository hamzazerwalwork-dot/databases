import { describe, it, expect, vi, beforeEach } from 'vitest';
import { seedDatabase } from '../async-create.js';

function createMockClient() {
  return {
    connect: vi.fn().mockResolvedValue(undefined),
    query: vi.fn().mockResolvedValue({ rowCount: 1 }),
    end: vi.fn().mockResolvedValue(undefined),
  };
}

describe('seedDatabase (Week1)', () => {
  let mockClient;

  beforeEach(() => {
    mockClient = createMockClient();
  });

  it('connects to the database', async () => {
    await seedDatabase(mockClient);
    expect(mockClient.connect).toHaveBeenCalledOnce();
  });

  it('creates the students table', async () => {
    await seedDatabase(mockClient);

    const createStudentsCall = mockClient.query.mock.calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes('CREATE TABLE IF NOT EXISTS students')
    );
    expect(createStudentsCall).toBeDefined();
  });

  it('creates the teachers table', async () => {
    await seedDatabase(mockClient);

    const createTeachersCall = mockClient.query.mock.calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes('CREATE TABLE IF NOT EXISTS teachers')
    );
    expect(createTeachersCall).toBeDefined();
  });

  it('inserts two students with parameterized queries', async () => {
    await seedDatabase(mockClient);

    const insertCalls = mockClient.query.mock.calls.filter(
      ([sql]) => typeof sql === 'string' && sql.includes('INSERT INTO students')
    );
    expect(insertCalls).toHaveLength(2);

    // First student: Ben
    expect(insertCalls[0][1]).toEqual([1001, 'Ben', '1995-04-26', 8.3, 'm']);
    // Second student: Henri
    expect(insertCalls[1][1]).toEqual([1002, 'Henri', '1998-05-12', 8.5, 'm']);
  });

  it('uses ON CONFLICT DO NOTHING for inserts', async () => {
    await seedDatabase(mockClient);

    const insertCalls = mockClient.query.mock.calls.filter(
      ([sql]) => typeof sql === 'string' && sql.includes('INSERT INTO students')
    );
    insertCalls.forEach(([sql]) => {
      expect(sql).toContain('ON CONFLICT');
      expect(sql).toContain('DO NOTHING');
    });
  });

  it('always closes the connection', async () => {
    await seedDatabase(mockClient);
    expect(mockClient.end).toHaveBeenCalledOnce();
  });

  it('closes connection on error and rethrows', async () => {
    mockClient.connect.mockRejectedValue(new Error('Connection failed'));

    await expect(seedDatabase(mockClient)).rejects.toThrow('Connection failed');
    expect(mockClient.end).toHaveBeenCalledOnce();
  });
});
