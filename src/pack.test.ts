import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawPack, loadCards } from './pack.ts';

const japanese = (id: number) => ({ language: 'Japanese', name: `カード${id}`, imageUrl: `http://gatherer.wizards.com/${id}` });

test('draws ten distinct cards from all pages using only Japanese images', async () => {
  const cards = await loadCards(async (url) => {
    const page = new URL(url).searchParams.get('page');
    const ids = page === '1' ? [1, 2, 3, 4, 5, 6] : [6, 7, 8, 9, 10, 11];
    return Response.json({ cards: [
      { imageUrl: 'https://example.com/english', foreignNames: [{ ...japanese(99), language: 'French' }] },
      { imageUrl: 'https://example.com/english', foreignNames: [{ ...japanese(99), imageUrl: undefined }] },
      ...ids.map((id) => ({ foreignNames: [japanese(id)] })),
    ] }, { headers: page === '1' ? { Link: '<https://api.magicthegathering.io/v1/cards?page=2>; rel="next"' } : {} });
  });
  const pack = drawPack(cards, () => 0.999);
  assert.equal(pack[0]?.name, 'カード11');
  assert.equal(pack.length, 10);
  assert.equal(new Set(pack.map((card) => card.imageUrl)).size, 10);
  assert.ok(pack.every((card) => /^https:\/\/gatherer\.wizards\.com\/\d+$/.test(card.imageUrl)));
  assert.deepEqual(drawPack(cards, () => 0).map((card) => card.name), Array.from({ length: 10 }, (_, i) => `カード${i + 1}`));
});

test('rejects failed catalog requests and never returns a partial pack', async () => {
  await assert.rejects(loadCards(async () => new Response(null, { status: 503 })), /503/);
  assert.throws(() => drawPack([]), /10枚/);
});
