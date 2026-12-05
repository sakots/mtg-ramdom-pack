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
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selectedCard = selectedIndex === null ? null : pack[selectedIndex];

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

  function showCard(index: number) {
    setSelectedIndex(index);
    preview.current?.showModal();
  }

  function moveCard(offset: number) {
    setSelectedIndex((index) => {
      if (index === null) return null;
      const next = index + offset;
      return next >= 0 && next < pack.length ? next : index;
    });
  }

  const swipeStart = useRef<{ id: number; x: number; y: number } | null>(null);

  return (
    <main>
      <h1>MTG ランダムパック</h1>
      <p>『タルキール覇王譚』の日本語カードを10枚引きます。</p>
      <button type="button" onClick={openPack} disabled={loading}>パックを開ける</button>
      <p role="status">{loading ? 'カードを取得中…' : pack.length > 0 && !error ? `${pack.length}枚引きました。` : ''}</p>
      {error && <p role="alert">パックを開けませんでした。もう一度お試しください。<br />{error}</p>}
      {pack.length > 0 && (
        <ul aria-label="引いたカード">
          {pack.map((card, index) => (
            <li key={card.imageUrl}>
              <button className="card-thumbnail" type="button" aria-haspopup="dialog" onClick={() => showCard(index)}>
                <img src={card.imageUrl} alt={card.name} width="223" height="310" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <dialog
        className="card-preview"
        ref={preview}
        closedby="any"
        aria-label={selectedCard?.name ?? 'カードの拡大表示'}
        onClose={() => {
          swipeStart.current = null;
          setSelectedIndex(null);
        }}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          moveCard(event.key === 'ArrowLeft' ? -1 : 1);
        }}
        onTouchStart={(event) => {
          const touch = event.touches[0];
          swipeStart.current = event.touches.length === 1 && event.target instanceof HTMLImageElement
            ? { id: touch.identifier, x: touch.clientX, y: touch.clientY }
            : null;
        }}
        onTouchCancel={() => { swipeStart.current = null; }}
        onTouchEnd={(event) => {
          const start = swipeStart.current;
          swipeStart.current = null;
          const touch = event.changedTouches[0];
          if (!start || event.touches.length !== 0 || touch.identifier !== start.id) return;
          const dx = touch.clientX - start.x;
          const dy = touch.clientY - start.y;
          if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) moveCard(dx < 0 ? 1 : -1);
        }}
      >
        <div className="card-preview-controls">
          <button type="button" onClick={() => preview.current?.close()}>閉じる</button>
          <button type="button" aria-disabled={selectedIndex === null || selectedIndex === 0} onClick={() => moveCard(-1)}>前へ</button>
          <button type="button" aria-disabled={selectedIndex === null || selectedIndex === pack.length - 1} onClick={() => moveCard(1)}>次へ</button>
          <span className="card-preview-position" role="status">
            {selectedIndex === null ? '' : `${selectedIndex + 1} / ${pack.length}`}
          </span>
        </div>
        {selectedCard && <img src={selectedCard.imageUrl} alt={selectedCard.name} />}
      </dialog>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
