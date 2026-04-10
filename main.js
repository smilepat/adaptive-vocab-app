// VocabMaster AI - Frontend Logic
const GITHUB_JSON_URL = 'https://raw.githubusercontent.com/smilepat/vocabulary-db/main/export_data/vocab_db_A1.json';

// State
let vocabData = [];
let userTheta = -3.00;
let questionCount = 0;
const MAX_QUESTIONS = 10;
let currentQuestionObj = null;

// DOM
const views = document.querySelectorAll('.view');
const btnStart = document.getElementById('startBtn');
const btnRestart = document.getElementById('restartBtn');

const elThetaScore = document.getElementById('thetaScore');
const elCefrBadge = document.getElementById('cefrBadge');
const elProgressBar = document.getElementById('progressBar');
const elQuestionType = document.getElementById('questionType');
const elQuestionText = document.getElementById('questionText');
const elOptionsContainer = document.getElementById('optionsContainer');
const elCurrentDiff = document.getElementById('currentDiff');

const toast = document.getElementById('feedbackToast');
const toastIcon = document.getElementById('toastIcon');
const toastTitle = document.getElementById('toastTitle');
const toastMessage = document.getElementById('toastMessage');

// Init
async function init() {
  try {
    const res = await fetch(GITHUB_JSON_URL);
    vocabData = await res.json();
    console.log(`Loaded ${vocabData.length} words from DB.`);
  } catch (err) {
    console.error("Failed to load JSON DB. Are you online?", err);
    alert("Database connection failed. Check your internet connection.");
  }
}

function showView(id) {
  views.forEach(v => v.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function startDiagnostic() {
  userTheta = -3.00;
  questionCount = 0;
  updateStats();
  showView('quizScreen');
  nextQuestion();
}

function updateStats() {
  elThetaScore.textContent = userTheta.toFixed(2);
  let cefr = 'Pre-A1';
  if (userTheta > -2.0) cefr = 'A1';
  if (userTheta > -0.5) cefr = 'A2';
  if (userTheta > 1.0) cefr = 'B1';
  if (userTheta > 2.5) cefr = 'B2';
  elCefrBadge.textContent = cefr;
  elProgressBar.style.width = `${(questionCount / MAX_QUESTIONS) * 100}%`;
}

function selectBestWord() {
  // Find word with closest b_value to user's Theta
  let bestWord = null;
  let minDiff = Infinity;
  for (const w of vocabData) {
    // Only words with questions
    if (!w.questions || w.questions.length === 0) continue;
    
    let b = parseFloat(w.irt_parameters?.b_value || 0);
    let diff = Math.abs(b - userTheta);
    
    // Add some randomness to avoid repeating the exact same word
    diff += Math.random() * 0.5; 

    if (diff < minDiff) {
      minDiff = diff;
      bestWord = w;
    }
  }
  return bestWord;
}

function nextQuestion() {
  if (questionCount >= MAX_QUESTIONS) {
    endDiagnostic();
    return;
  }

  const wordObj = selectBestWord();
  if (!wordObj) return;

  const qTypeIdx = Math.floor(Math.random() * wordObj.questions.length);
  const qData = wordObj.questions[qTypeIdx];
  currentQuestionObj = { ...qData, b_value: wordObj.irt_parameters?.b_value || 0 };

  renderQuestion();
}

function renderQuestion() {
  elQuestionType.textContent = currentQuestionObj.type.replace('QuizType_', 'Question Type ');
  elCurrentDiff.textContent = parseFloat(currentQuestionObj.b_value).toFixed(2);
  elQuestionText.textContent = currentQuestionObj.question;
  
  elOptionsContainer.innerHTML = '';
  
  for (const [key, val] of Object.entries(currentQuestionObj.options)) {
    const btn = document.createElement('div');
    btn.className = 'option';
    btn.dataset.key = key;
    btn.textContent = val;
    btn.onclick = () => handleAnswer(key, btn);
    elOptionsContainer.appendChild(btn);
  }
}

function handleAnswer(selectedKey, btnEl) {
  // Disable clicks
  document.querySelectorAll('.option').forEach(el => el.onclick = null);
  
  const isCorrect = (selectedKey === currentQuestionObj.answer);
  let thetaChange = 0;
  
  if (isCorrect) {
    btnEl.classList.add('correct');
    thetaChange = 0.4;
    showToast(true, '+0.40');
  } else {
    btnEl.classList.add('incorrect');
    document.querySelector(`.option[data-key="${currentQuestionObj.answer}"]`).classList.add('correct');
    thetaChange = -0.4;
    showToast(false, '-0.40');
  }

  userTheta += thetaChange;
  questionCount++;
  updateStats();

  setTimeout(() => {
    nextQuestion();
  }, 1800);
}

function showToast(isSuccess, change) {
  toast.className = `toast show ${isSuccess ? 'success' : 'error'}`;
  toastIcon.textContent = isSuccess ? '✓' : '✕';
  toastTitle.textContent = isSuccess ? 'Great Job!' : 'Incorrect';
  toastMessage.textContent = `Skill Updated: ${change}`;
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 1500);
}

function endDiagnostic() {
  showView('resultScreen');
  document.getElementById('finalTheta').textContent = userTheta.toFixed(2);
  document.getElementById('finalCefr').textContent = `Target Level: ${elCefrBadge.textContent}`;
}

// Events
btnStart.addEventListener('click', startDiagnostic);
btnRestart.addEventListener('click', startDiagnostic);

init();
