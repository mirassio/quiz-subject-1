const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

// Load the structured questions
const structured = require('./quiz_subject_1_structured_v2.json');
console.log(`Loaded ${structured.length} questions from structured JSON`);

// Extract images from the DOCX
const docxPath = path.join(__dirname, 'quiz subject 1.docx');
const zip = new AdmZip(docxPath);

// Get relationships to map rIds to media files
const relsXml = zip.readAsText('word/_rels/document.xml.rels', 'utf-8');
const imageEntries = {};

// Get all media files from the ZIP
const entries = zip.getEntries();
const mediaFiles = entries.filter(e => e.entryName.startsWith('word/media/'));
console.log(`Found ${mediaFiles.length} media files in DOCX`);

// Build a map of media files by index (image1, image2, etc.)
const mediaByName = {};
mediaFiles.forEach(entry => {
  const name = path.basename(entry.entryName);
  mediaByName[name] = entry;
});

// Also extract images in order from the document.xml
const docXml = zip.readAsText('word/document.xml', 'utf-8');

// Find all image references in document order
const imgRefs = [];
const embedRegex = /r:embed="(rId\d+)"/g;
let match;
while ((match = embedRegex.exec(docXml)) !== null) {
  imgRefs.push(match[1]);
}

// Map rIds to media files
const relRegex = /Id="(rId\d+)"[^>]*Target="([^"]+)"/g;
const rIdToTarget = {};
while ((match = relRegex.exec(relsXml)) !== null) {
  rIdToTarget[match[1]] = match[2];
}

// Build ordered list of images as they appear in the document
const orderedImages = [];
for (const rId of imgRefs) {
  const target = rIdToTarget[rId];
  if (target && target.startsWith('media/')) {
    const fullPath = 'word/' + target;
    const entry = zip.getEntry(fullPath);
    if (entry) {
      const ext = path.extname(target).toLowerCase();
      const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 
                   ext === '.png' ? 'image/png' : 
                   ext === '.gif' ? 'image/gif' : 'image/png';
      const b64 = entry.getData().toString('base64');
      orderedImages.push(`data:${mime};base64,${b64}`);
    } else {
      orderedImages.push(null);
    }
  }
}
console.log(`Extracted ${orderedImages.length} images in document order`);

// Map structured image_files references to extracted images
// The structured JSON uses img_001.jpg, img_002.jpg etc.
// These likely correspond to the ordered images from the DOCX
const imageMap = {};
const questionsWithImages = structured.filter(q => q.image_files && q.image_files.trim());
console.log(`Questions referencing images: ${questionsWithImages.length}`);

// Build mapping: img_001.jpg -> index 0, img_002.jpg -> index 1, etc.
const allImageRefs = [];
questionsWithImages.forEach(q => {
  const files = q.image_files.split(';').map(f => f.trim()).filter(Boolean);
  files.forEach(f => {
    if (!allImageRefs.includes(f)) allImageRefs.push(f);
  });
});
allImageRefs.sort();
console.log(`Unique image references: ${allImageRefs.length}`);
console.log(`First few: ${allImageRefs.slice(0, 5).join(', ')}`);

// Map by sorted order
allImageRefs.forEach((ref, i) => {
  if (i < orderedImages.length) {
    imageMap[ref] = orderedImages[i];
  }
});

// Convert to app format
const questions = [];
let skipped = 0;

for (const q of structured) {
  // Build options
  let options = [];
  
  // Check if option_a contains multiple options (malformed data)
  const optA = (q.option_a || '').trim();
  const optB = (q.option_b || '').trim();
  const optC = (q.option_c || '').trim();
  const optD = (q.option_d || '').trim();
  
  if (optA && !optB && !optC && !optD) {
    // All options might be crammed into option_a with В)/С) markers
    const parts = optA.split(/\n/).map(s => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      parts.forEach((part, i) => {
        // Remove leading letter markers like "В)", "С)"
        const cleaned = part.replace(/^[АВСГДабвсгдABCDabcd]\)\s*/, '').trim();
        const label = ['A', 'B', 'C', 'D'][i];
        if (cleaned && label) options.push({ text: cleaned, label });
      });
    } else {
      options.push({ text: optA, label: 'A' });
    }
  } else {
    if (optA) options.push({ text: optA, label: 'A' });
    if (optB) options.push({ text: optB, label: 'B' });
    if (optC) options.push({ text: optC, label: 'C' });
    if (optD) options.push({ text: optD, label: 'D' });
  }
  
  // Include all questions as they are, even with single options
  // Determine correct answer index
  const correctLetter = (q.correct_options || '').split(';')[0].trim().toUpperCase();
  const correctIndex = options.length > 0 ? Math.max(0, options.findIndex(o => o.label === correctLetter)) : 0;
  
  // Get image
  let image = null;
  if (q.image_files && q.image_files.trim()) {
    const firstImg = q.image_files.split(';')[0].trim();
    image = imageMap[firstImg] || null;
  }
  
  questions.push({
    id: questions.length + 1,
    question: q.question,
    image: image,
    options: options.map(o => ({ text: o.text, correct: o.label === correctLetter })),
    correctIndex: correctIndex
  });
}

console.log(`\nConverted: ${questions.length} questions`);
console.log(`With images: ${questions.filter(q => q.image).length}`);
console.log(`3 options: ${questions.filter(q => q.options.length === 3).length}`);
console.log(`4 options: ${questions.filter(q => q.options.length === 4).length}`);

// Verify correct answers
const noCorrect = questions.filter(q => q.correctIndex < 0);
console.log(`Missing correct answer: ${noCorrect.length}`);

// Write output
const outputPath = path.join(__dirname, 'quiz-app', 'src', 'data', 'questions.json');
fs.writeFileSync(outputPath, JSON.stringify(questions, null, 2), 'utf-8');
console.log(`\nWritten ${questions.length} questions to ${outputPath}`);
