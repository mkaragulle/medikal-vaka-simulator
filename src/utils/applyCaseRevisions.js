// Yenilenen şık metnini vakanın her yerinde (açıklama anahtarları dahil) eskisinin yerine koyar.
function renameDeep(value, names) {
  if (typeof value === 'string') return names.get(value) ?? value;
  if (Array.isArray(value)) return value.map((item) => renameDeep(item, names));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [names.get(key) ?? key, renameDeep(item, names)]));
  return value;
}

export function applyCaseRevisions(cases, revisions) {
  return cases.map((clinicalCase) => {
    const revision = revisions[clinicalCase.id];
    if (!revision) return clinicalCase;
    const before = clinicalCase.diagnosis.options;
    const names = new Map(Object.entries(revision.options || {}).map(([index, text]) => [before[index], text]));
    const diagnosis = renameDeep(clinicalCase.diagnosis, names);
    diagnosis.options = before.map((option) => names.get(option) ?? option);
    diagnosis.correct = names.get(clinicalCase.diagnosis.correct) ?? clinicalCase.diagnosis.correct;
    if (revision.question) diagnosis.question = revision.question;
    return {
      ...clinicalCase,
      ...(revision.question && clinicalCase.question ? { question: revision.question } : {}),
      ...(revision.lead ? { patientLead: revision.lead } : {}),
      ...(revision.story ? { stem: revision.story, patientIntro: { ...clinicalCase.patientIntro, historySummary: revision.story } } : {}),
      ...(clinicalCase.answerFeedback ? { answerFeedback: renameDeep(clinicalCase.answerFeedback, names) } : {}),
      diagnosis,
      optionNotes: Object.fromEntries(Object.entries(revision.notes || {}).map(([index, note]) => [diagnosis.options[index], note])),
    };
  });
}
