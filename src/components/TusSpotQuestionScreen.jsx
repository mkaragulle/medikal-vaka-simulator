import DiagnosisQuiz from './DiagnosisQuiz.jsx';
import GlossaryText from './GlossaryTooltip.jsx';

const clean = (value) => String(value || '').replace(/\s+/g, ' ').trim();
const TUS_SPOT_BRANCH = { id: 'tus-spot-olgular', name: 'TUS soru', shortName: 'TUS soru' };

// Üretilen ve kayıtlı TUS soruları: üstte olgu metni, altında soru ve şıklar.
function TusSpotQuestionScreen({ question, onGenerateQuestion, onSubmitAnswer, tutorMode, hardMode = false, randomActionLabel = 'Yeni soru üret' }) {
  const story = [question.narrativeStem, question.stem, question.questionStem, question.patientIntro?.historySummary, question.chiefComplaint].map(clean).find(Boolean) || '';
  const prompt = clean(question.question || question.prompt || question.clinicalFocus) || 'En doğru seçenek hangisidir?';
  return (
    <article className="kq-case kq-case-spot">
      <div className="sheet">
        {story && story !== prompt ? <p className="kq-history"><GlossaryText text={story} enabled={!hardMode} revealMode="preAnswer" maxTerms={3} /></p> : null}
        <DiagnosisQuiz
          clinicalCase={question}
          branch={TUS_SPOT_BRANCH}
          mode="study"
          onRandomCase={onGenerateQuestion}
          onSubmitAnswer={onSubmitAnswer}
          tutorMode={tutorMode}
          hardMode={hardMode}
          randomActionLabel={randomActionLabel}
          questionStemOverride={prompt}
          hideQuestionScoreChip
          hideQuestionHeader
        />
      </div>
    </article>
  );
}

export default TusSpotQuestionScreen;
