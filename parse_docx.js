const fs = require('fs');
const path = require('path');

// docx is a ZIP file - we need to extract document.xml
// Using Node.js built-in zlib + manual ZIP parsing, or simpler: use adm-zip

async function main() {
  // Use dynamic import for adm-zip
  const AdmZip = require('adm-zip');
  
  const docxPath = path.join(__dirname, 'quiz subject 1.docx');
  const zip = new AdmZip(docxPath);
  
  // Get document.xml
  const docXml = zip.readAsText('word/document.xml', 'utf-8');
  
  // Also get relationships to find images
  let relsXml = '';
  try {
    relsXml = zip.readAsText('word/_rels/document.xml.rels', 'utf-8');
  } catch(e) {}
  
  // Parse image relationships
  const imageMap = {};
  const relMatches = relsXml.matchAll(/Id="(rId\d+)"[^>]*Target="(media\/[^"]+)"/g);
  for (const m of relMatches) {
    imageMap[m[1]] = m[2];
  }
  
  // Extract text from XML
  // Remove XML namespaces for easier parsing
  let text = docXml;
  
  // Extract paragraph contents
  const paragraphs = [];
  const pRegex = /<w:p[ >][\s\S]*?<\/w:p>/g;
  let pMatch;
  
  while ((pMatch = pRegex.exec(text)) !== null) {
    const pXml = pMatch[0];
    
    // Check for images
    let imageRef = null;
    const imgMatch = pXml.match(/r:embed="(rId\d+)"/);
    if (imgMatch && imageMap[imgMatch[1]]) {
      const imgPath = 'word/' + imageMap[imgMatch[1]];
      try {
        const imgEntry = zip.getEntry(imgPath);
        if (imgEntry) {
          const imgData = imgEntry.getData();
          const ext = imgPath.match(/\.(jpg|jpeg|png|gif|bmp)/i);
          const mimeType = ext ? (ext[1].toLowerCase() === 'jpg' || ext[1].toLowerCase() === 'jpeg' ? 'image/jpeg' : 'image/' + ext[1].toLowerCase()) : 'image/png';
          imageRef = `data:${mimeType};base64,${imgData.toString('base64')}`;
        }
      } catch(e) {}
    }
    
    // Extract text runs
    let paraText = '';
    const runRegex = /<w:t[^>]*>([\s\S]*?)<\/w:t>/g;
    let runMatch;
    while ((runMatch = runRegex.exec(pXml)) !== null) {
      paraText += runMatch[1];
    }
    
    if (paraText.trim() || imageRef) {
      paragraphs.push({ text: paraText.trim(), image: imageRef });
    }
  }
  
  // Now parse questions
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
  
  for (const para of paragraphs) {
    const line = para.text;
    
    // Check for question start: number followed by . or )
    const qMatch = line.match(/^(\d+)[\.\)]\s*(.+)/);
    if (qMatch) {
      const num = parseInt(qMatch[1]);
      if (num >= 1 && num <= 500 && qMatch[2].length > 5) {
        flush();
        currentQ = num;
        questionText = qMatch[2].trim();
        if (para.image) currentImage = para.image;
        continue;
      }
    }
    
    // Check for image associated with current question
    if (para.image && currentQ !== null && !currentImage) {
      currentImage = para.image;
      continue;
    }
    
    // Check for answer option: single letter then optional ) followed by text
    // Kazakh uses А, В, С (Cyrillic) and English uses A, B, C
    // С (U+0421) is NOT in the А-Г range, so list explicitly
    const optMatch = line.match(/^([АВСГДаБвсгдABCDabcd])\)?\s+(.+)/);
    if (optMatch && currentQ !== null) {
      let optText = optMatch[2].trim();
      // Check if this is the correct answer (marked with +)
      const isCorrect = optText.endsWith('+') || optText.endsWith(' +') || /\+\s*$/.test(optText);
      // Clean the + marker
      optText = optText.replace(/\s*\+\s*$/, '').trim();
      
      currentOptions.push({
        text: optText,
        correct: isCorrect
      });
      continue;
    }
    
    // If we have a current question and this line doesn't match anything,
    // it might be continuation of the question text
    if (currentQ !== null && currentOptions.length === 0 && line.length > 0) {
      questionText += ' ' + line;
    }
  }
  
  flush();
  
  console.log(`Raw parsed: ${questions.length} questions`);
  console.log(`Questions with images: ${questions.filter(q => q.image).length}`);
  
  // Filter to only keep questions with exactly 3 options (as per source file format)
  const filtered = questions.filter(q => q.options.length >= 3);
  // Trim to exactly 3 options if more
  filtered.forEach(q => {
    if (q.options.length > 3) {
      // Keep the correct answer and first 2 others
      const correctIdx = q.correctIndex;
      const correctOpt = q.options[correctIdx];
      const others = q.options.filter((_, i) => i !== correctIdx).slice(0, 2);
      // Rebuild options: put correct in random position
      q.options = [...others];
      const insertAt = Math.floor(Math.random() * 3);
      q.options.splice(insertAt, 0, correctOpt);
      q.correctIndex = insertAt;
    }
  });
  
  // Re-number
  filtered.forEach((q, i) => q.id = i + 1);
  
  console.log(`After filtering (3 options): ${filtered.length} questions`);
  
  // Check for questions without correct answer
  const noCorrect = filtered.filter(q => q.correctIndex < 0 || q.correctIndex === undefined);
  console.log(`Questions without correct answer: ${noCorrect.length}`);
  
  // Print first question to verify encoding
  if (filtered.length > 0) {
    console.log('\nFirst question preview:');
    console.log('Q:', filtered[0].question.substring(0, 100));
    console.log('Options:', filtered[0].options.map(o => o.text.substring(0, 50)));
    console.log('Correct:', filtered[0].correctIndex);
  }
  
  // Write output
  const outputPath = path.join(__dirname, 'quiz-app', 'src', 'data', 'questions.json');
  fs.writeFileSync(outputPath, JSON.stringify(filtered, null, 2), 'utf-8');
  console.log(`\nWritten ${filtered.length} questions to ${outputPath}`);
}

main().catch(console.error);
