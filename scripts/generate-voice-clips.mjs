// Generates the AI voice agent's clips (public/voice/<key>.mp3) with Google
// Cloud Text-to-Speech, in an Indian English male voice.
//
// Usage:
//   GOOGLE_TTS_API_KEY=your-key npm run voice:generate            # all lines
//   GOOGLE_TTS_API_KEY=your-key npm run voice:generate -- intro   # some lines
//   GOOGLE_TTS_API_KEY=your-key npm run voice:generate -- --list  # list en-IN voices
//
// Options (environment variables):
//   TTS_VOICE  Voice name to use instead of the defaults below.
//   TTS_RATE   Speaking rate, 0.25-4.0 (default 0.95).
//
// The API key needs the "Cloud Text-to-Speech API" enabled in its project.

import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { KNOWLEDGE_BASE } from "../src/data/voiceLines.js";

const API = "https://texttospeech.googleapis.com/v1";
const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "voice");

// Indian English male voices, most natural first. The first one this API key's
// project can use is picked.
const DEFAULT_VOICES = [
  "en-IN-Chirp3-HD-Charon",
  "en-IN-Chirp3-HD-Orus",
  "en-IN-Neural2-B",
  "en-IN-Neural2-C",
  "en-IN-Wavenet-B",
  "en-IN-Wavenet-C",
];

const apiKey = process.env.GOOGLE_TTS_API_KEY;
const rate = Number(process.env.TTS_RATE || 0.95);
const voices = process.env.TTS_VOICE ? [process.env.TTS_VOICE] : DEFAULT_VOICES;

// In Claude Code cloud sessions the key is added by the network proxy, so the
// script also runs without GOOGLE_TTS_API_KEY there.
const headers = { "Content-Type": "application/json", "X-Goog-Api-Key": apiKey || "proxy-injected" };

async function call(path, body) {
  const res = await fetch(`${API}/${path}`, {
    method: body ? "POST" : "GET",
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error?.message || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

async function listVoices() {
  const { voices: all = [] } = await call("voices?languageCode=en-IN");
  for (const v of all) console.log(`${v.name.padEnd(28)} ${v.ssmlGender}`);
}

async function synthesize(text, voiceName) {
  const audioConfig = { audioEncoding: "MP3", speakingRate: rate };
  const { audioContent } = await call("text:synthesize", {
    input: { text },
    voice: { languageCode: "en-IN", name: voiceName },
    audioConfig,
  });
  return Buffer.from(audioContent, "base64");
}

// Find the first default voice that works, using the shortest line as a probe.
async function pickVoice() {
  const probe = KNOWLEDGE_BASE.bye;
  for (const name of voices) {
    try {
      await synthesize(probe, name);
      return name;
    } catch (err) {
      const voiceProblem = /voice|does not exist|not supported/i.test(err.message);
      if ((err.status === 400 || err.status === 404) && voiceProblem) {
        console.warn(`  ${name} not available: ${err.message}`);
        continue;
      }
      throw err;
    }
  }
  throw new Error("None of the voices are available. Run with --list to see which ones are.");
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--list")) return listVoices();

  const keys = args.length ? args : Object.keys(KNOWLEDGE_BASE);
  const unknown = keys.filter((k) => !(k in KNOWLEDGE_BASE));
  if (unknown.length) throw new Error(`Unknown line(s): ${unknown.join(", ")}. Known: ${Object.keys(KNOWLEDGE_BASE).join(", ")}`);

  const voice = await pickVoice();
  console.log(`Voice: ${voice}, rate ${rate}`);
  await mkdir(OUT_DIR, { recursive: true });

  for (const key of keys) {
    const audio = await synthesize(KNOWLEDGE_BASE[key], voice);
    const file = join(OUT_DIR, `${key}.mp3`);
    await writeFile(file, audio);
    console.log(`  ${key}.mp3  ${(audio.length / 1024).toFixed(0)} KB`);
  }
  console.log(`Done. Clips are in public/voice/. Commit them to publish.`);
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  if (err.status === 401 || err.status === 403 || /api key/i.test(err.message)) {
    console.error("Check the API key, and that the Cloud Text-to-Speech API is enabled for its project.");
  }
  process.exit(1);
});
