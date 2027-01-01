import { useEffect, useRef, useState } from 'react';
import { branches } from '../data/branches.js';
import { createUserPearlCardId } from '../utils/pearlCardStorage.js';

function TusPearlCardEditor({ card = null, onClose, onSave }) {
  const [form, setForm] = useState({ front: card?.front || '', back: card?.back || card?.answer || '', explanation: card?.explanation || '', branchId: card?.branchId || 'internal-medicine' });
  const ref = useRef(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const bind = (field) => ({ value: form[field], onChange: (event) => setForm((current) => ({ ...current, [field]: event.target.value })) });
  const own = card?.source === 'user';
  const submit = (event) => {
    event.preventDefault();
    if (!form.front.trim() || !form.back.trim()) return;
    onSave({ ...(own ? card : { cardType: 'Kişisel kart' }), ...form, answer: form.back, id: own ? card.id : createUserPearlCardId() });
  };
  return (
    <dialog className="modal" ref={ref} onClose={onClose} aria-label={own ? 'Kartı düzenle' : 'Yeni kart'}>
      <form onSubmit={submit}>
        <h2>{own ? 'Kartı düzenle' : 'Yeni kart'}</h2>
        <label className="field"><span>Ön yüz: soru</span><textarea rows={3} required {...bind('front')} /></label>
        <label className="field"><span>Arka yüz: yanıt</span><textarea rows={2} required {...bind('back')} /></label>
        <label className="field"><span>Açıklama (isteğe bağlı)</span><textarea rows={3} {...bind('explanation')} /></label>
        <label className="field"><span>Branş</span><select {...bind('branchId')}>{branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label>
        <div className="modal-actions"><button type="button" className="btn" onClick={() => ref.current?.close()}>Vazgeç</button><button type="submit" className="btn primary">Kartı kaydet</button></div>
      </form>
    </dialog>
  );
}

export default TusPearlCardEditor;
