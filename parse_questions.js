const fs = require('fs');

const content = fs.readFileSync('quiz_content.md', 'utf-8');
const lines = content.split('\n').map(l => l.replace(/\r$/, ''));

const questions = [];
let currentQ = null;
let currentOptions = [];
let currentImage = null;
let questionText = '';

function flush() {
  if (currentQ !== null && currentOptions.length > 0) {
    const correctIndex = currentOptions.findIndex(o => o.correct);
    questions.push({
      id: questions.length + 1,
      question: questionText.trim(),
      image: currentImage,
      options: currentOptions.map(o => ({ text: o.text, correct: o.correct })),
      correctIndex: correctIndex >= 0 ? correctIndex : 0
    });
  }
  currentQ = null;
  currentOptions = [];
  currentImage = null;
  questionText = '';
}

for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line) continue;
  
  // Skip mammoth warnings
  if (line.startsWith('Unrecognised')) continue;
  
  // Check for question start: number followed by . or ) or \. or \)
  const qMatch = line.match(/^(\d+)[\.\)\\]+\s*(.+)/);
  if (qMatch) {
    const num = parseInt(qMatch[1]);
    // Only treat as new question if number is reasonable
    if (num >= 1 && num <= 500) {
      flush();
      currentQ = num;
      // Clean up the question text
      questionText = qMatch[2]
        .replace(/\\\./g, '.')
        .replace(/\\\)/g, ')')
        .replace(/\\\+/g, '+')
        .replace(/\\\-/g, '-')
        .replace(/\\\(/g, '(')
        .replace(/\\\[/g, '[')
        .replace(/\\\]/g, ']')
        .replace(/\\{2,}/g, '');
      continue;
    }
  }
  
  // Check for image
  if (line.startsWith('![](data:image') && currentQ !== null) {
    const imgMatch = line.match(/!\[\]\((data:image[^)]+)\)/);
    if (imgMatch) {
      currentImage = imgMatch[1];
    }
    continue;
  }
  
  // Check for answer option: A) B) C) D) or А) Б) В) Г) etc.
  const optMatch = line.match(/^([A-DА-ГА-Д]|[A-D])\s*[\)\\]+\s*(.+)/i);
  if (optMatch && currentQ !== null) {
    let optText = optMatch[2]
      .replace(/\\\./g, '.')
      .replace(/\\\)/g, ')')
      .replace(/\\\+/g, '+')
      .replace(/\\\-/g, '-')
      .replace(/\\\(/g, '(')
      .replace(/\\\[/g, '[')
      .replace(/\\\]/g, ']')
      .replace(/\\{2,}/g, '');
    
    const isCorrect = optText.includes('\\+') || line.includes('\\+') || optText.endsWith('+') || line.endsWith('\\+');
    // Clean the + marker from text
    optText = optText.replace(/\s*\+\s*$/, '').trim();
    
    currentOptions.push({
      text: optText,
      correct: isCorrect
    });
    continue;
  }
}

flush();

console.log(`Parsed ${questions.length} questions`);
console.log(`Questions with images: ${questions.filter(q => q.image).length}`);

// Verify correct answers
const noCorrect = questions.filter(q => q.correctIndex < 0);
console.log(`Questions without correct answer: ${noCorrect.length}`);

// Write output
fs.writeFileSync('questions.json', JSON.stringify(questions, null, 2));
console.log('Written to questions.json');
