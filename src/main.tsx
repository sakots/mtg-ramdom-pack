import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { drawPack, loadCards, type Card } from './pack.ts';
import './style.css';

function App() {
  const catalog = useRef<Card[] | null>(null);
  const [pack, setPack] = useState<Card[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const preview = useRef<HTMLDialogElement>(null);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  async function openPack() {
    setLoading(true);
    setError('');
    try {
      const cards = catalog.current ?? await loadCards();
      setPack(drawPack(cards));
      catalog.current = cards;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'カードを取得できませんでした。');
    } finally {
      setLoading(false);
    }
  }

  function showCard(card: Card) {
    setSelectedCard(card);
    preview.current?.showModal();
  }

  return (
    <main>
      <h1>MTG ランダムパック</h1>
      <p>『タルキール覇王譚』の日本語カードを10枚引きます。</p>
      <button type="button" onClick={openPack} disabled={loading}>パックを開ける</button>
      <p role="status">{loading ? 'カードを取得中…' : pack.length > 0 && !error ? `${pack.length}枚引きました。` : ''}</p>
      {error && <p role="alert">パックを開けませんでした。もう一度お試しください。<br />{error}</p>}
      {pack.length > 0 && (
        <ul aria-label="引いたカード">
          {pack.map((card) => (
            <li key={card.imageUrl}>
              <button className="card-thumbnail" type="button" aria-haspopup="dialog" onClick={() => showCard(card)}>
                <img src={card.imageUrl} alt={card.name} width="223" height="310" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <dialog className="card-preview" ref={preview} closedby="any" aria-label={selectedCard?.name ?? 'カードの拡大表示'} onClose={() => setSelectedCard(null)}>
        <button type="button" onClick={() => preview.current?.close()}>閉じる</button>
        {selectedCard && <img src={selectedCard.imageUrl} alt={selectedCard.name} />}
      </dialog>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
