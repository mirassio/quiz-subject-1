import { useState, useCallback, useMemo } from 'react';
import allQuestions from './data/questions.json';
import { translations } from './translations';
import './index.css';

const MAX_QUESTIONS = allQuestions.length;
const DEFAULT_QUESTION_COUNT = 50;
const QUESTION_PRESETS = [10, 20, 30, 50, 100];

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ─── Language Toggle ───
function LanguageToggle({ lang, setLang }) {
  return (
    <div className="flex items-center gap-1 bg-slate-800 rounded-full p-1 border border-slate-700">
      <button
        onClick={() => setLang('kz')}
        className={`px-3 py-1 rounded-full text-sm font-semibold transition-all duration-200 cursor-pointer ${
          lang === 'kz'
            ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        KZ
      </button>
      <button
        onClick={() => setLang('ru')}
        className={`px-3 py-1 rounded-full text-sm font-semibold transition-all duration-200 cursor-pointer ${
          lang === 'ru'
            ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        RU
      </button>
    </div>
  );
}

// ─── Progress Bar ───
function ProgressBar({ current, total, answered }) {
  const pct = (answered / total) * 100;
  return (
    <div className="w-full">
      <div className="flex justify-between text-xs text-slate-400 mb-1.5">
        <span>{answered}/{total}</span>
        <span>{Math.round(pct)}%</span>
      </div>
      <div className="w-full h-2 bg-slate-700/50 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{
            width: `${pct}%`,
            background: 'linear-gradient(90deg, #6366f1, #8b5cf6, #a78bfa)',
          }}
        />
      </div>
    </div>
  );
}

// ─── Question Navigator (mini map) ───
function QuestionNavigator({ questions, answers, currentIndex, onGoTo }) {
  return (
    <div className="flex flex-wrap gap-1.5 justify-center">
      {questions.map((_, i) => {
        const isAnswered = answers[i] !== undefined;
        const isCurrent = i === currentIndex;
        return (
          <button
            key={i}
            onClick={() => onGoTo(i)}
            className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer
              ${isCurrent ? 'ring-2 ring-indigo-400 ring-offset-1 ring-offset-slate-900' : ''}
              ${isAnswered
                ? 'bg-indigo-500/80 text-white hover:bg-indigo-400'
                : 'bg-slate-700/50 text-slate-400 hover:bg-slate-600 hover:text-white'
              }
            `}
          >
            {i + 1}
          </button>
        );
      })}
    </div>
  );
}

// ─── Start Screen ───
function StartScreen({ t, onStart, lang, setLang, questionCount, setQuestionCount }) {
  const clampedMax = Math.min(questionCount, MAX_QUESTIONS);

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-lg w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 mb-6 shadow-2xl shadow-indigo-500/30">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent mb-3">
            {t.appTitle}
          </h1>
        </div>

        <div className="bg-slate-800/50 backdrop-blur rounded-2xl border border-slate-700/50 p-6 mb-6">
          {/* Language */}
          <div className="flex items-center justify-between mb-5">
            <span className="text-slate-300 font-medium">{t.language}</span>
            <LanguageToggle lang={lang} setLang={setLang} />
          </div>

          {/* Question Count Selector */}
          <div className="mb-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-slate-300 font-medium">{t.questionCount}</span>
              <span className="text-2xl font-bold text-indigo-400">{clampedMax}</span>
            </div>
            <div className="flex gap-2 mb-3">
              {QUESTION_PRESETS.filter(p => p <= MAX_QUESTIONS).map(preset => (
                <button
                  key={preset}
                  onClick={() => setQuestionCount(preset)}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-200 cursor-pointer
                    ${questionCount === preset
                      ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
                      : 'bg-slate-700/50 text-slate-400 hover:bg-slate-600 hover:text-white'
                    }
                  `}
                >
                  {preset}
                </button>
              ))}
              {MAX_QUESTIONS > 100 && (
                <button
                  onClick={() => setQuestionCount(MAX_QUESTIONS)}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-200 cursor-pointer
                    ${questionCount === MAX_QUESTIONS
                      ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
                      : 'bg-slate-700/50 text-slate-400 hover:bg-slate-600 hover:text-white'
                    }
                  `}
                >
                  {lang === 'kz' ? 'Барлығы' : 'Все'} ({MAX_QUESTIONS})
                </button>
              )}
            </div>
            <input
              type="range"
              min="5"
              max={MAX_QUESTIONS}
              step="5"
              value={clampedMax}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full h-2 rounded-full appearance-none cursor-pointer
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5
                [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-indigo-500
                [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:shadow-indigo-500/40
                [&::-webkit-slider-thumb]:cursor-pointer
                bg-slate-700"
            />
            <div className="flex justify-between text-xs text-slate-500 mt-1">
              <span>5</span>
              <span>{MAX_QUESTIONS}</span>
            </div>
          </div>

          {/* Info */}
          <div className="space-y-3 text-sm text-slate-400">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <span className="text-emerald-400">🖼️</span>
              </div>
              <span>{lang === 'kz' ? 'Суреттер бар сұрақтар қосылған' : 'Включены вопросы с изображениями'}</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <span className="text-amber-400">🔀</span>
              </div>
              <span>{lang === 'kz' ? 'Сұрақтар кездейсоқ таңдалады' : 'Вопросы выбираются случайно'}</span>
            </div>
          </div>
        </div>

        <button
          onClick={() => onStart(clampedMax)}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold text-lg
          hover:from-indigo-400 hover:to-purple-500 transition-all duration-300 
          shadow-xl shadow-indigo-500/25 hover:shadow-indigo-500/40
          active:scale-[0.98] cursor-pointer"
        >
          {t.startQuiz} ({clampedMax} {lang === 'kz' ? 'сұрақ' : 'вопросов'})
        </button>
      </div>
    </div>
  );
}

// ─── Quiz Screen ───
function QuizScreen({ questions, t, onFinish, onCancel, lang, setLang }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showNav, setShowNav] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  const q = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;

  const handleSelect = useCallback((optionIndex) => {
    setAnswers(prev => ({ ...prev, [currentIndex]: optionIndex }));
  }, [currentIndex]);

  const handleNext = () => {
    if (currentIndex < questions.length - 1) setCurrentIndex(currentIndex + 1);
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
  };

  const handleFinish = () => {
    const unanswered = questions.length - answeredCount;
    if (unanswered > 0) {
      setShowConfirm(true);
    } else {
      onFinish(answers);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-slate-900/80 backdrop-blur-xl border-b border-slate-700/50">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowCancelConfirm(true)}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-700/50 text-slate-400 hover:text-white hover:bg-red-500/20 hover:text-red-300 transition-all cursor-pointer"
                title={lang === 'kz' ? 'Басты бетке' : 'На главную'}
              >
                ⌂
              </button>
              <h2 className="text-sm font-semibold text-slate-300">
                {t.questionsOf} {currentIndex + 1}{t.of}{questions.length}
              </h2>
              <button
                onClick={() => setShowNav(!showNav)}
                className="text-xs px-2.5 py-1 rounded-lg bg-slate-700/50 text-slate-400 hover:text-white hover:bg-slate-600 transition-all cursor-pointer"
              >
                {showNav ? '✕' : '☰'}
              </button>
            </div>
            <LanguageToggle lang={lang} setLang={setLang} />
          </div>
          <ProgressBar current={currentIndex + 1} total={questions.length} answered={answeredCount} />
        </div>
      </header>

      {/* Navigator dropdown */}
      {showNav && (
        <div className="sticky top-[88px] z-10 bg-slate-800/95 backdrop-blur-xl border-b border-slate-700/50 px-4 py-4">
          <div className="max-w-3xl mx-auto">
            <QuestionNavigator
              questions={questions}
              answers={answers}
              currentIndex={currentIndex}
              onGoTo={(i) => { setCurrentIndex(i); setShowNav(false); }}
            />
          </div>
        </div>
      )}

      {/* Question */}
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-6">
        <div className="bg-slate-800/40 backdrop-blur rounded-2xl border border-slate-700/30 p-6 mb-6">
          <h3 className="text-lg font-semibold text-white leading-relaxed mb-4">
            <span className="text-indigo-400 mr-2">{currentIndex + 1}.</span>
            {q.question}
          </h3>
          {q.image && (
            <div className="mb-4 rounded-xl overflow-hidden border border-slate-700/50 bg-slate-900/50 p-2">
              <img
                src={q.image}
                alt={`${t.question} ${currentIndex + 1}`}
                className="max-w-full h-auto mx-auto rounded-lg"
                style={{ maxHeight: '400px', objectFit: 'contain' }}
              />
            </div>
          )}
        </div>

        {/* Options */}
        <div className="space-y-3">
          {q.options.map((opt, i) => {
            const isSelected = answers[currentIndex] === i;
            const letter = String.fromCharCode(65 + i);
            return (
              <button
                key={i}
                onClick={() => handleSelect(i)}
                className={`w-full text-left p-4 rounded-xl border transition-all duration-200 cursor-pointer group
                  ${isSelected
                    ? 'bg-indigo-500/15 border-indigo-500/50 shadow-lg shadow-indigo-500/10'
                    : 'bg-slate-800/30 border-slate-700/30 hover:bg-slate-700/40 hover:border-slate-600'
                  }
                `}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold transition-all
                      ${isSelected
                        ? 'bg-indigo-500 text-white'
                        : 'bg-slate-700/50 text-slate-400 group-hover:bg-slate-600 group-hover:text-white'
                      }
                    `}
                  >
                    {letter}
                  </span>
                  <span className={`text-base leading-relaxed pt-0.5 ${isSelected ? 'text-white' : 'text-slate-300'}`}>
                    {opt.text}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {/* Footer navigation */}
      <footer className="sticky bottom-0 bg-slate-900/80 backdrop-blur-xl border-t border-slate-700/50">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button
            onClick={handlePrev}
            disabled={currentIndex === 0}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer
              disabled:opacity-30 disabled:cursor-not-allowed
              bg-slate-700/50 text-slate-300 hover:bg-slate-600 hover:text-white"
          >
            ← {t.previous}
          </button>

          <div className="flex gap-2">
            {currentIndex === questions.length - 1 ? (
              <button
                onClick={handleFinish}
                className="px-6 py-2.5 rounded-xl text-sm font-bold cursor-pointer
                  bg-gradient-to-r from-emerald-500 to-teal-500 text-white
                  hover:from-emerald-400 hover:to-teal-400 shadow-lg shadow-emerald-500/25
                  transition-all active:scale-[0.98]"
              >
                {t.finish} ✓
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer
                  bg-indigo-500 text-white hover:bg-indigo-400
                  shadow-lg shadow-indigo-500/25 transition-all active:scale-[0.98]"
              >
                {t.next} →
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Confirm dialog */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2">{t.confirmFinish}</h3>
            <p className="text-slate-400 text-sm mb-5">
              {questions.length - answeredCount} {t.unansweredWarning}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-700 text-slate-300 font-semibold hover:bg-slate-600 transition-all cursor-pointer"
              >
                {t.no}
              </button>
              <button
                onClick={() => onFinish(answers)}
                className="flex-1 py-2.5 rounded-xl bg-indigo-500 text-white font-semibold hover:bg-indigo-400 transition-all cursor-pointer"
              >
                {t.yes}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel/Home confirm dialog */}
      {showCancelConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2">
              {lang === 'kz' ? 'Тестті тоқтату' : 'Прервать тест'}
            </h3>
            <p className="text-slate-400 text-sm mb-5">
              {lang === 'kz'
                ? 'Басты бетке оралғыңыз келе ме? Ағымдағы нәтижелер жоғалады.'
                : 'Вернуться на главную? Текущие результаты будут потеряны.'}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowCancelConfirm(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-700 text-slate-300 font-semibold hover:bg-slate-600 transition-all cursor-pointer"
              >
                {t.no}
              </button>
              <button
                onClick={onCancel}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-semibold hover:bg-red-400 transition-all cursor-pointer"
              >
                {t.yes}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Results Screen ───
function ResultsScreen({ questions, answers, t, onRestart }) {
  const [showReview, setShowReview] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);

  const { correctCount, incorrectCount, score } = useMemo(() => {
    let correct = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.correctIndex) correct++;
    });
    return {
      correctCount: correct,
      incorrectCount: questions.length - correct,
      score: Math.round((correct / questions.length) * 100),
    };
  }, [questions, answers]);

  const getGrade = () => {
    if (score >= 80) return { text: t.excellent, color: 'from-emerald-400 to-teal-400' };
    if (score >= 50) return { text: t.good, color: 'from-amber-400 to-orange-400' };
    return { text: t.needsWork, color: 'from-red-400 to-rose-400' };
  };

  const grade = getGrade();

  if (showReview) {
    const q = questions[reviewIndex];
    const userAnswer = answers[reviewIndex];
    const isCorrect = userAnswer === q.correctIndex;

    return (
      <div className="min-h-screen flex flex-col">
        <header className="sticky top-0 z-20 bg-slate-900/80 backdrop-blur-xl border-b border-slate-700/50">
          <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-300">
              {t.question} {reviewIndex + 1}{t.of}{questions.length}
            </h2>
            <button
              onClick={() => setShowReview(false)}
              className="text-sm px-4 py-1.5 rounded-lg bg-slate-700/50 text-slate-400 hover:text-white transition-all cursor-pointer"
            >
              {t.backToResults}
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-6">
          <div className={`rounded-2xl border p-6 mb-6 ${
            isCorrect
              ? 'bg-emerald-500/5 border-emerald-500/20'
              : 'bg-red-500/5 border-red-500/20'
          }`}>
            <div className="flex items-center gap-2 mb-3">
              <span className={`text-sm font-semibold px-3 py-1 rounded-full ${
                isCorrect ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
              }`}>
                {isCorrect ? `✓ ${t.correct}` : `✕ ${t.incorrect}`}
              </span>
            </div>
            <h3 className="text-lg font-semibold text-white leading-relaxed">
              <span className="text-indigo-400 mr-2">{reviewIndex + 1}.</span>
              {q.question}
            </h3>
            {q.image && (
              <div className="mt-4 rounded-xl overflow-hidden border border-slate-700/50 bg-slate-900/50 p-2">
                <img
                  src={q.image}
                  alt={`${t.question} ${reviewIndex + 1}`}
                  className="max-w-full h-auto mx-auto rounded-lg"
                  style={{ maxHeight: '350px', objectFit: 'contain' }}
                />
              </div>
            )}
          </div>

          <div className="space-y-3">
            {q.options.map((opt, i) => {
              const isUserAnswer = userAnswer === i;
              const isCorrectAnswer = q.correctIndex === i;
              let borderClass = 'border-slate-700/30 bg-slate-800/30';
              let textClass = 'text-slate-400';
              let badgeClass = 'bg-slate-700/50 text-slate-400';

              if (isCorrectAnswer) {
                borderClass = 'border-emerald-500/50 bg-emerald-500/10';
                textClass = 'text-emerald-300';
                badgeClass = 'bg-emerald-500 text-white';
              } else if (isUserAnswer && !isCorrectAnswer) {
                borderClass = 'border-red-500/50 bg-red-500/10';
                textClass = 'text-red-300';
                badgeClass = 'bg-red-500 text-white';
              }

              const letter = String.fromCharCode(65 + i);
              return (
                <div
                  key={i}
                  className={`p-4 rounded-xl border ${borderClass} transition-all`}
                >
                  <div className="flex items-start gap-3">
                    <span className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${badgeClass}`}>
                      {letter}
                    </span>
                    <div className="flex-1">
                      <span className={`text-base leading-relaxed ${textClass}`}>{opt.text}</span>
                      <div className="flex gap-2 mt-1.5">
                        {isCorrectAnswer && (
                          <span className="text-xs text-emerald-400 font-medium">✓ {t.correctAnswer}</span>
                        )}
                        {isUserAnswer && !isCorrectAnswer && (
                          <span className="text-xs text-red-400 font-medium">✕ {t.yourAnswer}</span>
                        )}
                        {isUserAnswer && isCorrectAnswer && (
                          <span className="text-xs text-emerald-400 font-medium">✓ {t.yourAnswer}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </main>

        <footer className="sticky bottom-0 bg-slate-900/80 backdrop-blur-xl border-t border-slate-700/50">
          <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
            <button
              onClick={() => setReviewIndex(Math.max(0, reviewIndex - 1))}
              disabled={reviewIndex === 0}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer
                disabled:opacity-30 disabled:cursor-not-allowed
                bg-slate-700/50 text-slate-300 hover:bg-slate-600 hover:text-white transition-all"
            >
              ← {t.previous}
            </button>
            <button
              onClick={() => setReviewIndex(Math.min(questions.length - 1, reviewIndex + 1))}
              disabled={reviewIndex === questions.length - 1}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer
                disabled:opacity-30 disabled:cursor-not-allowed
                bg-indigo-500 text-white hover:bg-indigo-400 shadow-lg shadow-indigo-500/25 transition-all"
            >
              {t.next} →
            </button>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-lg w-full">
        {/* Score circle */}
        <div className="text-center mb-8">
          <div className="relative inline-flex items-center justify-center w-36 h-36 mb-4">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
              <circle cx="70" cy="70" r="60" fill="none" stroke="#1e293b" strokeWidth="10" />
              <circle
                cx="70" cy="70" r="60" fill="none"
                stroke="url(#scoreGrad)" strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${(score / 100) * 377} 377`}
                className="transition-all duration-1000 ease-out"
              />
              <defs>
                <linearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#a78bfa" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-bold text-white">{score}%</span>
            </div>
          </div>
          <h2 className={`text-2xl font-bold bg-gradient-to-r ${grade.color} bg-clip-text text-transparent mb-1`}>
            {grade.text}
          </h2>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-center">
            <div className="text-3xl font-bold text-emerald-400 mb-1">{correctCount}</div>
            <div className="text-sm text-emerald-300/70">{t.correct}</div>
          </div>
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-center">
            <div className="text-3xl font-bold text-red-400 mb-1">{incorrectCount}</div>
            <div className="text-sm text-red-300/70">{t.incorrect}</div>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={() => setShowReview(true)}
            className="w-full py-3.5 rounded-xl bg-slate-800/50 border border-slate-700/50 text-slate-300 font-semibold
              hover:bg-slate-700/50 hover:border-slate-600 transition-all cursor-pointer"
          >
            📋 {t.reviewAnswers}
          </button>
          <button
            onClick={onRestart}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold
              hover:from-indigo-400 hover:to-purple-500 shadow-xl shadow-indigo-500/25
              transition-all active:scale-[0.98] cursor-pointer"
          >
            🔄 {t.restartQuiz}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── App ───
export default function App() {
  const [lang, setLang] = useState('kz');
  const [screen, setScreen] = useState('start'); // 'start' | 'quiz' | 'results'
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [userAnswers, setUserAnswers] = useState({});
  const [questionCount, setQuestionCount] = useState(DEFAULT_QUESTION_COUNT);

  const t = translations[lang];

  const handleStart = (count) => {
    const shuffled = shuffleArray(allQuestions).slice(0, count);
    setQuizQuestions(shuffled);
    setUserAnswers({});
    setScreen('quiz');
  };

  const handleFinish = (answers) => {
    setUserAnswers(answers);
    setScreen('results');
  };

  const handleRestart = () => {
    setScreen('start');
    setQuizQuestions([]);
    setUserAnswers({});
  };

  const handleCancel = () => {
    setScreen('start');
    setQuizQuestions([]);
    setUserAnswers({});
  };

  return (
    <>
      {screen === 'start' && (
        <StartScreen
          t={t}
          onStart={handleStart}
          lang={lang}
          setLang={setLang}
          questionCount={questionCount}
          setQuestionCount={setQuestionCount}
        />
      )}
      {screen === 'quiz' && (
        <QuizScreen
          questions={quizQuestions}
          t={t}
          onFinish={handleFinish}
          onCancel={handleCancel}
          lang={lang}
          setLang={setLang}
        />
      )}
      {screen === 'results' && (
        <ResultsScreen
          questions={quizQuestions}
          answers={userAnswers}
          t={t}
          onRestart={handleRestart}
        />
      )}
    </>
  );
}
