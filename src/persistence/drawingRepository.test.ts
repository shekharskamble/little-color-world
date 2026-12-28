/** @jest-environment node */
import type { ColoringPage } from '../content/schema/page';
import { openTestDatabase } from '../test-utils/nodeSqlite';
import { clearDraft, listDrawings, saveDrawing } from './drawingRepository';
import { migrate } from './migrations';

async function freshDb() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}

const page = (id: string): ColoringPage => ({
  schemaVersion: 1,
  id,
  version: 1,
  themeId: 'drawings',
  title: 'My drawing',
  ageBand: 'all',
  viewBox: [0, 0, 1024, 768],
  background: '#FFFFFF',
  outlineColor: '#1E1B2E',
  regions: [{ id: 'part-1', d: 'M0 0 L100 0 L100 100 Z', fillRule: 'evenodd', locked: false }],
  outline: [],
});

describe('drawingRepository', () => {
  it('keeps drawings newest first, whole, with their strokes', async () => {
    const db = await freshDb();
    await saveDrawing(db, page('drawing-a'), [{ regionId: 'paper', color: '#000', width: 20, points: [1, 2, 3, 4] }], 1000);
    await saveDrawing(db, page('drawing-b'), [], 2000);
    expect((await listDrawings(db)).map((p) => p.id)).toEqual(['drawing-b', 'drawing-a']);
    const row = await db.getFirstAsync<{ strokes_json: string }>("SELECT strokes_json FROM drawing WHERE page_id = 'drawing-a'");
    expect(JSON.parse(row!.strokes_json)).toHaveLength(1);
  });

  it('clears only the draft', async () => {
    const db = await freshDb();
    await db.runAsync(
      `INSERT INTO artwork (id, kind, page_id, page_version, state_json, status, created_at, updated_at)
       VALUES ('w1', 'coloring', 'draw:draft', 1, '{}', 'in_progress', 1, 1), ('w2', 'coloring', 'drawing-a', 1, '{}', 'in_progress', 1, 1)`,
    );
    await clearDraft(db, 'draw:draft');
    expect((await db.getAllAsync<{ id: string }>('SELECT id FROM artwork')).map((r) => r.id)).toEqual(['w2']);
  });
});
