// Generates the AI voice agent's clips (public/voice/<key>.mp3) with Gemini
// text-to-speech, in an Indian English male voice. Needs a free API key from
// Google AI Studio (aistudio.google.com -> Get API key); no billing needed.
//
// Usage:
//   GEMINI_API_KEY=your-key npm run voice:generate            # all lines
//   GEMINI_API_KEY=your-key npm run voice:generate -- intro   # some lines
//   GEMINI_API_KEY=your-key npm run voice:generate -- --check # check existing clips
//
// Every new clip is transcribed with a Gemini text model and regenerated if it
// doesn't say exactly its line (the voice model sometimes reads its directions
// aloud, repeats the line or improvises).
//
// Options (environment variables):
//   TTS_VOICE  Gemini voice name (default Charon). Other male voices: Orus,
//              Puck, Fenrir, Iapetus, Algieba, Achird, Umbriel.
//   TTS_STYLE  How to speak (default below).
//   TTS_MODEL  Model to use (default: the newest Flash TTS model available).
//
// Gemini returns raw audio. With ffmpeg installed the clips are saved as MP3;
// without it they are saved as WAV, which the site also plays.

import { mkdir, writeFile, rm, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { KNOWLEDGE_BASE } from "../src/data/voiceLines.js";

// Node's fetch ignores HTTPS_PROXY unless NODE_USE_ENV_PROXY is set. Behind a
// proxy (such as in Claude Code cloud sessions), re-run this script with it on.
if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const { status } = spawnSync(process.execPath, process.argv.slice(1), {
    stdio: "inherit",
    env: { ...process.env, NODE_USE_ENV_PROXY: "1", NODE_NO_WARNINGS: "1" },
  });
  process.exit(status ?? 1);
}

const API = "https://generativelanguage.googleapis.com/v1beta";
const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "voice");

const VOICE = process.env.TTS_VOICE || "Charon";
const STYLE =
  process.env.TTS_STYLE ||
  "Young Indian man, natural Indian English accent. Warm, friendly and conversational, at a relaxed pace.";

// In Claude Code cloud sessions the key is added by the network proxy, so the
// script also runs without GEMINI_API_KEY there.
const headers = {
  "Content-Type": "application/json",
  "x-goog-api-key": process.env.GEMINI_API_KEY || "proxy-injected",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(path, body, attempt = 1) {
  const res = await fetch(`${API}/${path}`, {
    method: body ? "POST" : "GET",
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 429 && attempt <= 6) {
    // Free tier rate limit: wait as long as the API asks, then retry
    const retry = data.error?.details?.find((d) => d.retryDelay)?.retryDelay;
    const waitS = Math.min(Math.ceil(parseFloat(retry) || 30) + 2, 120);
    console.log(`  rate limited, waiting ${waitS}s...`);
    await sleep(waitS * 1000);
    return call(path, body, attempt + 1);
  }
  if (!res.ok) {
    const err = new Error(data.error?.message || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// Prefer Flash TTS models (they have a free tier), newest first
async function pickModel() {
  if (process.env.TTS_MODEL) return process.env.TTS_MODEL;
  const names = [];
  let pageToken = "";
  do {
    const data = await call(`models?pageSize=200${pageToken ? `&pageToken=${pageToken}` : ""}`);
    for (const m of data.models || []) {
      if (/tts/i.test(m.name) && (m.supportedGenerationMethods || []).includes("generateContent")) {
        names.push(m.name.replace(/^models\//, ""));
      }
    }
    pageToken = data.nextPageToken || "";
  } while (pageToken);
  if (!names.length) throw new Error("This API key has no text-to-speech models available.");
  const version = (n) => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
  names.sort(
    (a, b) =>
      Number(/pro/i.test(a)) - Number(/pro/i.test(b)) || // flash before pro
      version(b) - version(a) || // newer first
      Number(/preview/i.test(a)) - Number(/preview/i.test(b)) // stable before preview
  );
  return names[0];
}

// Directions and words to speak go in separate sections, so the model does
// not read the directions aloud.
const prompt = (text) =>
  `### DIRECTOR'S NOTES\n${STYLE}\nSpeak only the transcript below. Do not read these notes aloud.\n\n### TRANSCRIPT\n${text}`;

// ---- Checking a clip says exactly its line ----------------------------------
const TRANSCRIBE_MODELS = ["gemini-3.5-flash", "gemini-flash-latest", "gemini-3.8-flash"];
const words = (t) =>
  t
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

function wordDistance(a, b) {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const up = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = up;
    }
  }
  return prev[b.length];
}

// Allow small transcription differences ("Sohil", "UI UX", "Next JS")
function matchesLine(transcript, line) {
  const expected = words(line);
  const heard = words(transcript);
  return wordDistance(heard, expected) <= Math.max(2, Math.round(expected.length * 0.15));
}

async function transcribe(audio, mimeType) {
  let lastErr;
  for (const model of TRANSCRIBE_MODELS) {
    try {
      const data = await call(`models/${model}:generateContent`, {
        contents: [
          {
            parts: [
              { inline_data: { mime_type: mimeType, data: audio.toString("base64") } },
              { text: "Transcribe this audio exactly, word for word, including any repeated or extra words. Output only the transcript." },
            ],
          },
        ],
      });
      const text = data.candidates?.[0]?.content?.parts?.filter((p) => !p.thought && p.text).map((p) => p.text).join(" ");
      if (text) return text.trim().replace(/^thought\s+/i, "");
    } catch (err) {
      lastErr = err; // busy or no quota: try the next model
    }
  }
  throw new Error(`Could not transcribe the clip to check it: ${lastErr?.message || "no transcript"}`);
}

// Natural speech is about 2.5 words a second; much longer means extra speech.
const maxSeconds = (text) => text.split(/\s+/).length / 1.8 + 2.5;

// Long lines are more likely to have the notes read aloud, so they are
// generated a few sentences at a time and joined with a short pause.
const MAX_WORDS_PER_PART = 40;
function splitIntoParts(text) {
  const parts = [];
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    const last = parts[parts.length - 1];
    if (last && (last + " " + sentence).split(/\s+/).length <= MAX_WORDS_PER_PART) {
      parts[parts.length - 1] = last + " " + sentence;
    } else {
      parts.push(sentence);
    }
  }
  return parts;
}

async function synthesize(model, text) {
  const data = await call(`models/${model}:generateContent`, {
    contents: [{ parts: [{ text: prompt(text) }] }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } },
    },
  });
  const part = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
  if (!part) throw new Error("The API returned no audio.");
  const rate = Number((part.inlineData.mimeType.match(/rate=(\d+)/) || [])[1] || 24000);
  return { pcm: Buffer.from(part.inlineData.data, "base64"), rate };
}

// 16-bit mono PCM -> WAV file bytes
function toWav(pcm, rate) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); // PCM
  h.writeUInt16LE(1, 22); // mono
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

function hasFfmpeg() {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

async function checkExisting(only) {
  const keys = only.length ? only : Object.keys(KNOWLEDGE_BASE);
  let bad = 0;
  for (const key of keys) {
    let audio, mime;
    for (const [ext, type] of [["mp3", "audio/mp3"], ["wav", "audio/wav"]]) {
      try {
        audio = await readFile(join(OUT_DIR, `${key}.${ext}`));
        mime = type;
        break;
      } catch {
        // try next format
      }
    }
    if (!audio) {
      console.log(`  ${key}: no clip (browser voice is used)`);
      continue;
    }
    const line = KNOWLEDGE_BASE[key];
    let secs = null;
    try {
      const file = join(OUT_DIR, `${key}.${mime === "audio/mp3" ? "mp3" : "wav"}`);
      secs = parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString());
    } catch {
      // no ffprobe: skip the length check
    }
    // Long lines are made of parts, each allowed its own margin
    const limit = splitIntoParts(line).reduce((sum, part) => sum + maxSeconds(part) + 0.35, 0);
    if (secs !== null && secs > limit) {
      bad++;
      console.log(`  ${key}: WRONG, ${secs.toFixed(1)}s is too long for its line (max ${limit.toFixed(1)}s)`);
      continue;
    }
    const heard = await transcribe(audio, mime);
    const ok = matchesLine(heard, line);
    if (!ok) bad++;
    console.log(`  ${key}: ${ok ? "OK" : `WRONG, says "${heard}"`}`);
  }
  if (bad) process.exitCode = 1;
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--check") return checkExisting(args.slice(1));
  const keys = args.length ? args : Object.keys(KNOWLEDGE_BASE);
  const unknown = keys.filter((k) => !(k in KNOWLEDGE_BASE));
  if (unknown.length) {
    throw new Error(`Unknown line(s): ${unknown.join(", ")}. Known: ${Object.keys(KNOWLEDGE_BASE).join(", ")}`);
  }

  const model = await pickModel();
  const mp3 = hasFfmpeg();
  console.log(`Model: ${model}, voice: ${VOICE}, format: ${mp3 ? "mp3" : "wav (install ffmpeg for mp3)"}`);
  await mkdir(OUT_DIR, { recursive: true });

  const failed = [];
  for (const key of keys) {
    const pieces = [];
    let rate = 24000;
    for (const text of splitIntoParts(KNOWLEDGE_BASE[key])) {
      let part, ok = false;
      for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
        ({ pcm: part, rate } = await synthesize(model, text));
        const secs = part.length / 2 / rate;
        if (secs > maxSeconds(text)) {
          console.log(`  ${key}: ${secs.toFixed(1)}s is too long for its text, retrying...`);
          continue;
        }
        const heard = await transcribe(toWav(part, rate), "audio/wav");
        ok = matchesLine(heard, text);
        if (!ok) console.log(`  ${key}: said "${heard.slice(0, 80)}...", retrying...`);
      }
      if (!ok) {
        failed.push(key);
        break;
      }
      if (pieces.length) pieces.push(Buffer.alloc(Math.round(rate * 0.35) * 2)); // pause between parts
      pieces.push(part);
    }
    if (failed.includes(key)) {
      console.log(`  ${key}: skipped, it did not say its line after 3 tries`);
      continue;
    }
    const pcm = Buffer.concat(pieces);
    const secs = pcm.length / 2 / rate;
    const wavFile = join(OUT_DIR, `${key}.wav`);
    await writeFile(wavFile, toWav(pcm, rate));
    let file = wavFile;
    if (mp3) {
      file = join(OUT_DIR, `${key}.mp3`);
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wavFile, "-codec:a", "libmp3lame", "-b:a", "64k", file]);
      await rm(wavFile);
    }
    console.log(`  ${key}.${mp3 ? "mp3" : "wav"}  ${secs.toFixed(1)}s`);
  }
  if (failed.length) {
    console.log(`Not generated: ${failed.join(", ")}. Run again for these lines later.`);
  }
  console.log("Done. Clips are in public/voice/. Commit them to publish.");
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  if (err.status === 401 || err.status === 403 || /api key/i.test(err.message)) {
    console.error("Check the API key from Google AI Studio (aistudio.google.com -> Get API key).");
  }
  process.exit(1);
});
