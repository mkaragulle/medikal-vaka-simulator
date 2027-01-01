import clerkships from './clerkships.js';
import obstetrics from './obstetrics.js';
import pharmacology from './pharmacology.js';
import clerkships2 from './clerkships-2.js';
import obstetrics2 from './obstetrics-2.js';
import pharmacology2 from './pharmacology-2.js';
import { internal, pediatrics, surgery } from './main-branches.js';
import { references } from './references.js';

const SETS = [
  ['obstetrics-gynecology', 'Kadın Hastalıkları ve Doğum', [...obstetrics, ...obstetrics2]],
  ['medical-pharmacology', 'Tıbbi Farmakoloji', [...pharmacology, ...pharmacology2]],
  ['minor-rotations', 'Küçük Stajlar', [...clerkships, ...clerkships2]],
  ['internal-medicine', 'İç Hastalıkları', internal],
  ['pediatrics', 'Çocuk Sağlığı ve Hastalıkları', pediatrics],
  ['general-surgery', 'Genel Cerrahi', surgery],
];

function testType(name, type) {
  if (type !== 'imaging') return { monitor: 'functionalTest', functional: 'functionalTest' }[type] || type;
  if (/ultraso|doppler|biyometri|ikiz/iu.test(name)) return 'ultrasound';
  if (/rezonans/iu.test(name)) return 'mri';
  if (/tomografi/iu.test(name)) return 'ct';
  if (/grafi/iu.test(name)) return 'xray';
  return 'imaging';
}

const toStep = (step) => ({ question: step.ask, update: step.update || '', options: step.o, correct: step.o[0], notes: Object.fromEntries(step.o.map((option, index) => [option, step.n[index]])) });

function toCase(branchId, branchName, item) {
  const [pressure, pulse, breath, oxygen, temperature] = item.vitals.split('|').map((part) => part.trim());
  const steps = item.steps.map(toStep);
  const first = steps[0];
  return {
    id: item.id, branchId, relatedBranch: branchName, caseType: 'standard', staged: true,
    title: item.title, difficulty: item.level, difficultyTag: item.level,
    demographics: item.who, setting: item.where, chiefComplaint: item.complaint,
    patientLead: item.lead, stem: item.story,
    patientIntro: { profile: item.lead, presentation: item.complaint, historySummary: item.story },
    vitals: { TA: `${pressure} mmHg`, Nabız: `${pulse}/dk`, Solunum: `${breath}/dk`, SpO2: `%${oxygen}`, Ateş: `${temperature} °C` },
    exam: item.exam,
    investigations: item.tests.map(([label, type, rows, comment], index) => ({ id: `${item.id}-t${index + 1}`, label, title: label, type: testType(label, type), priority: 'essential', summary: comment, interpretation: comment, postAnswerExplanation: comment, rows, result: { title: label, summary: comment, interpretation: comment, rows, values: rows } })),
    useSyntheticInvestigationBank: false, preserveInvestigationOrder: true, managementSequence: { enabled: false },
    question: first.question, questionType: 'single-best-answer', answerTarget: 'single-best-answer', shuffleOptions: true, hideExamSignal: true,
    diagnosis: { question: first.question, options: first.options, correct: first.correct, explanation: first.notes[first.correct] },
    clinicalFocus: item.complaint, learningTarget: item.pearl, coreKnowledge: item.pearl,
    whyCorrect: first.notes[first.correct], optionNotes: first.notes, evidenceChain: item.clues.map((text) => ({ text })), examPearl: item.pearl,
    steps: steps.slice(1), examTrap: item.trap, whenItChanges: item.change,
    references: (item.refs || []).map((key) => references[key]).filter(Boolean), missingReferences: (item.refs || []).filter((key) => !references[key]),
  };
}

export const stagedCases = SETS.flatMap(([branchId, branchName, items]) => items.map((item) => toCase(branchId, branchName, item)));
