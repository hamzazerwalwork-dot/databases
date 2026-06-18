import { describe, it, expect, vi, beforeEach } from 'vitest';

// The seedDatabase module is CJS; we dynamic-import to avoid top-level CJS/ESM issues.
const { transformData, seedDatabase } = await import('../seedDatabase.js');

describe('transformData', () => {
  it('transforms a single episode with depiction elements', () => {
    const input = [
      {
        EPISODE: 'S01E01',
        TITLE: '"A WALK IN THE WOODS"',
        TREE: 1,
        MOUNTAIN: 0,
        RIVER: 1,
      },
    ];

    const result = transformData(input);

    expect(result).toEqual([
      {
        episode: 'S01E01',
        title: 'A WALK IN THE WOODS',
        elements: ['TREE', 'RIVER'],
      },
    ]);
  });

  it('strips extra quotation marks from titles', () => {
    const input = [
      {
        EPISODE: 'S02E01',
        TITLE: '"WINTER SUN"',
      },
    ];

    const result = transformData(input);
    expect(result[0].title).toBe('WINTER SUN');
  });

  it('returns empty elements when no depiction keys equal 1', () => {
    const input = [
      {
        EPISODE: 'S03E01',
        TITLE: '"EMPTY CANVAS"',
        TREE: 0,
        MOUNTAIN: 0,
      },
    ];

    const result = transformData(input);
    expect(result[0].elements).toEqual([]);
  });

  it('handles multiple episodes', () => {
    const input = [
      { EPISODE: 'S01E01', TITLE: '"FIRST"', CLOUD: 1 },
      { EPISODE: 'S01E02', TITLE: '"SECOND"', CLOUD: 0, SUN: 1 },
    ];

    const result = transformData(input);
    expect(result).toHaveLength(2);
    expect(result[0].elements).toEqual(['CLOUD']);
    expect(result[1].elements).toEqual(['SUN']);
  });

  it('handles empty input array', () => {
    expect(transformData([])).toEqual([]);
  });

  it('includes only keys with value exactly 1', () => {
    const input = [
      {
        EPISODE: 'S01E01',
        TITLE: '"TEST"',
        TREE: 1,
        MOUNTAIN: 2,
        RIVER: 'yes',
        LAKE: 0,
      },
    ];

    const result = transformData(input);
    expect(result[0].elements).toEqual(['TREE']);
  });
});

describe('seedDatabase', () => {
  let mockClient;
  let mockDb;
  let mockCollection;
  let mockListCollections;

  beforeEach(() => {
    mockCollection = {
      deleteMany: vi.fn().mockResolvedValue({}),
      insertMany: vi.fn().mockResolvedValue({}),
    };

    mockListCollections = {
      hasNext: vi.fn().mockResolvedValue(true),
    };

    mockDb = {
      listCollections: vi.fn().mockReturnValue(mockListCollections),
      collection: vi.fn().mockReturnValue(mockCollection),
    };

    mockClient = {
      db: vi.fn().mockReturnValue(mockDb),
    };
  });

  it('clears existing documents and inserts transformed data', async () => {
    await seedDatabase(mockClient);

    expect(mockClient.db).toHaveBeenCalledWith('databaseWeek3');
    expect(mockCollection.deleteMany).toHaveBeenCalledWith({});
    expect(mockCollection.insertMany).toHaveBeenCalled();

    const insertedDocs = mockCollection.insertMany.mock.calls[0][0];
    expect(insertedDocs.length).toBeGreaterThan(0);
    expect(insertedDocs[0]).toHaveProperty('episode');
    expect(insertedDocs[0]).toHaveProperty('title');
    expect(insertedDocs[0]).toHaveProperty('elements');
  });

  it('throws when collection does not exist', async () => {
    mockListCollections.hasNext.mockResolvedValue(false);

    await expect(seedDatabase(mockClient)).rejects.toThrow(
      'The collection `bob_ross_episodes` does not exist!'
    );
  });

  it('checks the correct collection name', async () => {
    await seedDatabase(mockClient);

    expect(mockDb.listCollections).toHaveBeenCalledWith({
      name: 'bob_ross_episodes',
    });
    expect(mockDb.collection).toHaveBeenCalledWith('bob_ross_episodes');
  });
});
