// ---- Voice selection ------------------------------------------------------
// Browsers ship very different voices. The neural / online ones sound close to
// a real person; the old offline ones (eSpeak, Microsoft David/Zira, macOS
// novelty voices) sound robotic. Score every English voice and use the best.
const NATURAL_HINTS = [
  [/natural/i, 100], // Edge: "Microsoft Aria Online (Natural)"
  [/neural/i, 90],
  [/premium/i, 80], // Apple downloadable voices
  [/enhanced/i, 70],
  [/^google/i, 60], // Chrome: "Google US English", "Google UK English Female"
  [/\b(ava|samantha|allison|susan|zoe|evan|nathan|joelle|noelle|serena|daniel|karen|moira|tessa|rishi|veena)\b/i, 40], // good Apple voices
];
const ROBOTIC_HINTS = [
  /espeak/i,
  /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox)\b/i,
];
const PREFERRED_LANGS = ["en-US", "en-GB", "en-IN", "en-AU", "en-CA"];

export function scoreVoice(voice) {
  if (!voice || !/^en/i.test(voice.lang)) return -Infinity;
  if (ROBOTIC_HINTS.some((re) => re.test(voice.name))) return -1000;
  let score = 0;
  for (const [re, points] of NATURAL_HINTS) {
    if (re.test(voice.name)) score += points;
  }
  if (/microsoft (david|zira|mark|hazel|george)\b/i.test(voice.name) && !/natural|online/i.test(voice.name)) {
    score -= 30; // old Windows desktop voices
  }
  if (voice.localService === false) score += 10; // online voices are usually neural
  const langIndex = PREFERRED_LANGS.findIndex((l) => voice.lang.replace("_", "-").toLowerCase() === l.toLowerCase());
  score += langIndex === -1 ? 0 : 10 - langIndex * 2;
  return score;
}

export function pickBestVoice(voices) {
  let best = null;
  let bestScore = -Infinity;
  for (const v of voices || []) {
    const sc = scoreVoice(v);
    if (sc > bestScore) {
      best = v;
      bestScore = sc;
    }
  }
  return bestScore === -Infinity ? null : best;
}

// Speak sentence by sentence: shorter utterances sound more natural (pauses
// between sentences) and avoid Chrome's online voices cutting out after ~15s.
export function splitIntoChunks(text, maxLen = 180) {
  // Only split where punctuation is followed by a space, so "Next.js" stays whole
  const sentences = text.split(/(?<=[.!?;])\s+/);
  const chunks = [];
  for (const raw of sentences) {
    const sentence = raw.trim();
    if (!sentence) continue;
    if (sentence.length <= maxLen) {
      chunks.push(sentence);
      continue;
    }
    // very long sentence: break at commas
    let current = "";
    for (const part of sentence.split(/(?<=,)\s+/)) {
      if (current && (current + " " + part).length > maxLen) {
        chunks.push(current);
        current = part;
      } else {
        current = current ? current + " " + part : part;
      }
    }
    if (current) chunks.push(current);
  }
  return chunks;
}
