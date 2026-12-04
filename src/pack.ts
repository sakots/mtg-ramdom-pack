export type Card = { name: string; imageUrl: string };
type ApiCard = { foreignNames?: Array<{ language: string; name: string; imageUrl?: string }> };

const packSize = 10;
const catalogUrl = 'https://api.magicthegathering.io/v1/cards?set=KTK&pageSize=100&page=1';

export async function loadCards(request: (url: string) => Promise<Response> = fetch): Promise<Card[]> {
  const cards = new Map<string, Card>();
  let url: string | undefined = catalogUrl;
  while (url) {
    const response: Response = await request(url);
    if (!response.ok) throw new Error(`カード一覧を取得できませんでした (${response.status})。`);
    const data: { cards: ApiCard[] } = await response.json();
    for (const card of data.cards) {
      const japanese = card.foreignNames?.find((entry) => entry.language === 'Japanese' && entry.imageUrl);
      if (!japanese?.imageUrl) continue;
      const imageUrl = japanese.imageUrl.replace(/^http:/, 'https:');
      cards.set(imageUrl, { name: japanese.name, imageUrl });
    }
    url = response.headers.get('Link')?.match(/<([^>]+)>;\s*rel="next"/)?.[1];
  }
  return [...cards.values()];
}

export function drawPack(cards: readonly Card[], random = Math.random): Card[] {
  if (cards.length < packSize) throw new Error('日本語画像付きのカードが10枚揃いませんでした。');
  const remaining = cards.slice();
  for (let i = 0; i < packSize; i++) {
    const j = i + Math.floor(random() * (remaining.length - i));
    [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
  }
  remaining.length = packSize;
  return remaining;
}
