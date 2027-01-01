import { useCallback, useEffect, useMemo, useState } from 'react';
import GlossaryText from './GlossaryTooltip.jsx';
import TusPearlCardEditor from './TusPearlCardEditor.jsx';
import { branches } from '../data/branches.js';
import { addId, loadPearlState, removeId, removeUserPearlCard, savePearlState, toggleId, upsertUserPearlCard } from '../utils/pearlCardStorage.js';
import { getPearlBackContent } from '../utils/pearlCardContent.js';

import { FEATURED_CARD_IDS } from '../data/demo.js';

const featured = new Set(FEATURED_CARD_IDS);


const BRANCH_NAMES = Object.fromEntries(branches.map((branch) => [branch.id, branch.name]));
const DECISIONS = [['wrong', 'Bilemedim', '1'], ['review', 'Zorlandım', '2'], ['known', 'Biliyorum', '3']];
const EMPTY = {
  favorites: 'Favori kartın yok. Çalışırken yıldıza basınca kart buraya gelir.',
  wrong: 'Bilemediğin kart yok.',
  review: 'Zorlandığın kart yok.',
  known: 'Henüz “Biliyorum” dediğin kart yok.',
  user: 'Kendi kartın yok. “Yeni kart yaz” ile ilkini yaz.',
};

function shuffle(list) {
  const next = [...list];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [next[index], next[other]] = [next[other], next[index]];
  }
  return next;
}

function pick(state, cards, filter, branchId) {
  const bonus = new Set(cards.slice(50, 100).map(c => c.id));
  const ids = {
    favorites: state.favoritePearlCardIds, wrong: state.wrongPearlCardIds, review: state.reviewPearlCardIds, known: state.knownPearlCardIds,
  }[filter];
  const catalog = filter.startsWith('set:') ? state.customCatalogs.find((item) => item.id === filter.slice(4)) : null;
  const allowed = filter === 'bonus' ? bonus : filter === 'featured' ? featured : catalog ? new Set(catalog.cardIds) : ids ? new Set(ids) : null;
  const known = filter === 'new' ? new Set([...state.knownPearlCardIds, ...state.wrongPearlCardIds, ...state.reviewPearlCardIds]) : null;
  const hidden = new Set(['bonus', 'featured'].includes(filter) ? [] : state.hiddenPearlCardIds);
  return cards.filter((card) => !hidden.has(card.id) && (branchId === 'all' || card.branchId === branchId)
    && (!allowed || allowed.has(card.id)) && (!known || !known.has(card.id)) && (filter !== 'user' || card.source === 'user'));
}

function TusPearlStudyScreen({ systemCards, membership, onDemoHome, demo = false, initialFilter = 'all', initialBranchFilter = 'all' }) {
  const [state, setState] = useState(loadPearlState);
  const [filter, setFilter] = useState(['bonus', 'featured', 'favorites', 'wrong', 'review', 'known', 'user'].includes(initialFilter) ? initialFilter : 'all');
  const [branchId, setBranchId] = useState(initialBranchFilter || 'all');
  const [flipped, setFlipped] = useState(false);
  const [editing, setEditing] = useState(null);
  const [setName, setSetName] = useState('');
  const [undo, setUndo] = useState(null);
  const system = useMemo(() => systemCards.map(card => ({ ...card, source: "system" })),[systemCards]);
  const cards = useMemo(() => demo ? system : [...system, ...state.userPearlCards], [demo, system, state.userPearlCards]);
  const cardById = useMemo(() => new Map(cards.map((card) => [card.id, card])), [cards]);
  const [deck, setDeck] = useState(() => shuffle(pick(state, cards, filter, branchId)).map((card) => card.id));
  const restIds = useMemo(() => new Set(deck), [deck]);
  const [index, setIndex] = useState(0);
  const card = cardById.get(deck[index]) || null;
  const back = card ? getPearlBackContent(card) : null;

  const commit = useCallback((updater) => setState((current) => savePearlState(updater(current))), []);
  const open = (nextFilter, nextBranch, from = state) => {
    if (demo && nextFilter === 'all') nextFilter = 'featured';
    setFilter(nextFilter); setBranchId(nextBranch); setIndex(0); setFlipped(false);
    setDeck(shuffle(pick(from, cards, nextFilter, nextBranch)).map((item) => item.id));
  };
  const move = useCallback((step) => { setFlipped(false); setIndex((current) => Math.min(deck.length, Math.max(0, current + step))); }, [deck.length]);
  const decide = useCallback((decision) => {
    if (!card) return;
    // Üç yanıt üç ayrı listeye gider; eski listeden çıkar.
    commit((current) => {
      const cleared = { ...current, knownPearlCardIds: removeId(current.knownPearlCardIds, card.id), wrongPearlCardIds: removeId(current.wrongPearlCardIds, card.id), reviewPearlCardIds: removeId(current.reviewPearlCardIds, card.id) };
      const field = { known: 'knownPearlCardIds', wrong: 'wrongPearlCardIds', review: 'reviewPearlCardIds' }[decision];
      return { ...cleared, [field]: addId(cleared[field], card.id) };
    });
    move(1);
  }, [card, commit, move]);

  // Sekmeye tıklanınca odak orada kalır; boşluk tuşu kartı çevirebilsin.
  useEffect(() => { document.activeElement?.blur?.(); }, []);
  useEffect(() => {
    const onKey = (event) => {
      if (event.target.closest?.('input, textarea, select, dialog') || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === ' ' || event.key === 'Enter') {
        if (event.target.closest?.('button, a')) return;
        event.preventDefault(); setFlipped((current) => !current);
      } else if (event.key === 'ArrowRight') move(1);
      else if (event.key === 'ArrowLeft') move(-1);
      else if (flipped) { const hit = DECISIONS.find((item) => item[2] === event.key); if (hit) decide(hit[0]); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [decide, flipped, move]);

  const recalled = state.knownPearlCardIds.filter(id => restIds.has(id)).length;
  const counts = {
    featured: pick(state, cards, 'featured', branchId).length,
    bonus:pick(state, cards, 'bonus', branchId).length,
    all: pick(state, cards, 'all', branchId).length, new: pick(state, cards, 'new', branchId).length,
    wrong: pick(state, cards, 'wrong', branchId).length, review: pick(state, cards, 'review', branchId).length,
    known: pick(state, cards, 'known', branchId).length, favorites: pick(state, cards, 'favorites', branchId).length, user: pick(state, cards, 'user', branchId).length,
  };
  const lists = [['featured', 'Seçkin 50'], ...(!demo && system.length===100 ? [['bonus','Yeni 50']] : []), ['all', 'Bütün kartlar'], ['new', 'Görmediklerim'], ['wrong', 'Bilemediklerim'], ['review', 'Zorlandıklarım'], ['known', 'Bildiklerim'], ['favorites', 'Favoriler'], ['user', 'Kendi kartlarım']];
  const activeSet = filter.startsWith('set:') ? state.customCatalogs.find((item) => item.id === filter.slice(4)) : null;

  const saveCard = (next) => { commit((current) => ({ ...current, userPearlCards: upsertUserPearlCard(current.userPearlCards, next) })); setEditing(null); if (!deck.includes(next.id)) { setDeck((current) => [...current.slice(0, index), next.id, ...current.slice(index)]); setFlipped(false); } };
  const removeCard = () => {
    const removed = card; const before = state;
    commit((current) => (removed.source === 'user' ? { ...current, userPearlCards: removeUserPearlCard(current.userPearlCards, removed.id) } : { ...current, hiddenPearlCardIds: addId(current.hiddenPearlCardIds, removed.id) }));
    setDeck((current) => current.filter((id) => id !== removed.id)); setFlipped(false);
    setUndo({ before, id: removed.id, index });
  };
  const undoRemove = () => { setState(savePearlState(undo.before)); setDeck((current) => [...current.slice(0, undo.index), undo.id, ...current.slice(undo.index)]); setIndex(undo.index); setUndo(null); };
  const createSet = (event) => {
    event.preventDefault();
    const name = setName.trim();
    if (!name) return;
    commit((current) => ({ ...current, customCatalogs: [...current.customCatalogs, { id: `catalog-${Date.now()}`, name, cardIds: card ? [card.id] : [] }] }));
    setSetName('');
  };
  const removeSet = () => { const next = savePearlState({ ...state, customCatalogs: state.customCatalogs.filter((item) => item.id !== activeSet.id) }); setState(next); open('all', branchId, next); };

  return (
    <section className="page" data-cards aria-label="Hap kartlar">
      <header className="deck-head"><h1>{filter === 'bonus' ? 'Yeni 50' : filter === 'featured' && branchId === 'all' ? 'Seçkin 50' : 'Hap kartlar'}</h1><span>Önce hatırla, sonra yanıtı aç.</span>{demo && <button type="button" className="btn" onClick={onDemoHome}>Vakalara dön</button>}</header>
      <div className="cards-grid">
        <aside className="cards-lists">
          {card && membership}
          <label className="field"><span>Branş</span><select value={branchId} onChange={(event) => open(filter, event.target.value)}><option value="all">Bütün branşlar</option>{branches.filter(branch => !demo || cards.some(c => c.branchId === branch.id)).map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label>
          <div className="list-nav" role="group" aria-label="Kart listesi">
            {lists.filter(([id]) => !demo || !['all','user'].includes(id)).map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => open(id, branchId)}><span>{label}</span><small>{counts[id]}</small></button>)}
            {!demo && state.customCatalogs.map((item) => <button key={item.id} type="button" aria-pressed={filter === `set:${item.id}`} onClick={() => open(`set:${item.id}`, 'all')}><span>{item.name}</span><small>{item.cardIds.length}</small></button>)}
          </div>
          {!demo && <><button type="button" className="btn wide" onClick={() => setEditing({})}>Yeni kart yaz</button>
          <form className="new-set" onSubmit={createSet}><input value={setName} onChange={(event) => setSetName(event.target.value)} placeholder="Yeni set adı" aria-label="Yeni set adı" maxLength={40} /><button type="submit" className="btn" disabled={!setName.trim()}>Ekle</button></form>
          {activeSet ? <button type="button" className="link danger" onClick={removeSet}>“{activeSet.name}” setini sil</button> : null}</>}
        </aside>

        <div className="cards-stage">
          {card ? (
            <>
              <progress className="deck-progress" max={deck.length} value={index + (flipped ? 1 : 0)} aria-label="Tur ilerlemesi" />
              <p className="cards-count"><span>{index + 1} / {deck.length}</span><span aria-live="polite">{recalled} bildim</span><span>{BRANCH_NAMES[card.branchId]}</span></p>
              <article className="flash sheet" data-flipped={flipped || undefined}>
                <h2><GlossaryText text={card.front} enabled={flipped} revealMode="postAnswer" maxTerms={3} /></h2>
                {flipped ? (
                  <div className="flash-back">
                    <p className="flash-answer">{back.backText}</p>
                    {back.detailText ? <p><GlossaryText text={back.detailText} enabled revealMode="postAnswer" maxTerms={4} /></p> : null}
                    {card.tusTip && !/paternini tamamlayan bulgu/.test(card.tusTip) ? <p className="marker"><b>Sınav notu</b> {card.tusTip}</p> : null}
                    {back.noteText ? <p><b>Karıştırma:</b> {back.noteText}</p> : null}
                  </div>
                ) : null}
              </article>
              {flipped ? (
                <div className="decide">{DECISIONS.map(([id, label]) => <button key={id} type="button" className="btn" data-decision={id} onClick={() => decide(id)}>{label}</button>)}</div>
              ) : <button type="button" className="btn primary wide" onClick={() => setFlipped(true)}>Yanıtı göster</button>}
              <div className="cards-tools">
                <button type="button" className="link" onClick={() => move(-1)} disabled={!index}>Önceki</button>
                <button type="button" className="link" onClick={() => move(1)}>Atla</button>
                <button type="button" className="link" aria-pressed={state.favoritePearlCardIds.includes(card.id)} onClick={() => commit((current) => ({ ...current, favoritePearlCardIds: toggleId(current.favoritePearlCardIds, card.id) }))}>{state.favoritePearlCardIds.includes(card.id) ? 'Favoriden çıkar' : 'Favorile'}</button>
                {!demo && state.customCatalogs.length ? (
                  <select value="" aria-label="Karta set seç" onChange={(event) => { const id = event.target.value; commit((current) => ({ ...current, customCatalogs: current.customCatalogs.map((item) => (item.id === id ? { ...item, cardIds: toggleId(item.cardIds, card.id) } : item)) })); }}>
                    <option value="" disabled>Sete ekle</option>
                    {state.customCatalogs.map((item) => <option key={item.id} value={item.id}>{item.name}{item.cardIds.includes(card.id) ? ' (içinde, çıkar)' : ''}</option>)}
                  </select>
                ) : null}
                {card.source === 'user' ? <button type="button" className="link" onClick={() => setEditing(card)}>Düzenle</button> : null}
                {!demo && filter !== 'featured' && filter !== 'bonus' && <button type="button" className="link danger" onClick={removeCard}>Sil</button>}
              </div>
            </>
          ) : deck.length ? (
            <div className="sheet empty-block"><h2>Bu deste bitti</h2>{membership}<p>{deck.length} kartın sonuna geldin.</p><button type="button" className="btn primary" onClick={() => open(filter, branchId)}>Karıştırıp baştan başla</button>{counts.wrong ? <button type="button" className="btn" onClick={() => open('wrong', branchId)}>Bilemediğim {counts.wrong} karta dön</button> : null}</div>
          ) : (
            <div className="sheet empty-block"><h2>Bu listede kart yok</h2><p>{EMPTY[filter] || 'Kartın altındaki “Sete ekle” ile bu seti doldur.'}</p><button type="button" className="btn primary" onClick={() => open('all', 'all')}>{demo ? '50 karta dön' : 'Bütün kartları aç'}</button></div>
          )}
          {undo ? <p className="undo" role="status">Kart silindi. <button type="button" className="link" onClick={undoRemove}>Geri al</button></p> : null}
        </div>
      </div>
      {editing ? <TusPearlCardEditor card={editing.id ? editing : null} onClose={() => setEditing(null)} onSave={saveCard} /> : null}
    </section>
  );
}

export default TusPearlStudyScreen;
