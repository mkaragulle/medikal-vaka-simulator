import { useEffect, useState } from 'react';
import { localBackend } from '../services/localBackend.js';

function CaseToolsPanel({ clinicalCase, highlightCount = 0, onClearHighlights }) {
  const [notes, setNotes] = useState(() => localBackend.readNote(clinicalCase.id) ?? '');

  useEffect(() => { setNotes(localBackend.readNote(clinicalCase.id) ?? ''); }, [clinicalCase.id]);

  // İpucu, ilk işaretlemeden sonra bir daha gösterilmez.
  const [seenHint] = useState(() => Boolean(localBackend.read('klinikiq-highlight-hint-seen', false)));
  useEffect(() => { if (highlightCount) localBackend.write('klinikiq-highlight-hint-seen', true); }, [highlightCount]);

  const update = (value) => {
    setNotes(value);
    localBackend.writeNote(clinicalCase.id, value);
  };

  return (
    <div className="kq-case-tools">
      <details>
        <summary>{notes.trim() ? 'Notun' : 'Not ekle'}</summary>
        <textarea value={notes} onChange={(event) => update(event.target.value)} rows={3} aria-label="Vaka notun" placeholder="Ön tanı, ayırıcı tanı, aklına takılanlar" />
      </details>
      {highlightCount ? <button type="button" onClick={onClearHighlights}>İşaretleri kaldır</button> : seenHint ? null : <p>Bir cümleye dokunursan işaretlenir.</p>}
    </div>
  );
}

export default CaseToolsPanel;
