# The AI voice agent's voice clips

The voice agent plays your recordings from `public/voice/`. Any line without a recording is still spoken by the browser voice, so you can upload them one at a time.

## Generating the clips (Indian English male voice)

Instead of recording them yourself, you can generate all 8 clips with Gemini text-to-speech. It's free and needs no billing:

1. Go to [Google AI Studio](https://aistudio.google.com), sign in, and click **Get API key → Create API key**.
2. Run `GEMINI_API_KEY=your-key npm run voice:generate`. It writes `public/voice/*.mp3` (or `.wav` if ffmpeg isn't installed).
3. Listen to the clips, then commit them to `main`. Vercel redeploys automatically.

To redo one line after changing it: `GEMINI_API_KEY=your-key npm run voice:generate -- intro`. To try another male voice, add `TTS_VOICE=Orus` (others: Puck, Fenrir, Iapetus, Algieba, Achird, Umbriel). To change how it speaks, set `TTS_STYLE`. The free tier is rate limited; the script waits and retries automatically.

## The 8 lines

Record each line exactly as written, so the text shown in the call window matches what visitors hear. If you want to change a line, change it in `src/data/voiceLines.js` too.

### 1. `intro.mp3` — Greeting when the call connects

> Hi, this is Sohail Khan. Thanks for calling! You can ask me about my skills, my projects, my background, or how to get in touch. What would you like to know?

### 2. `skills.mp3` — Visitor asks about skills

> I work across UI/UX design and full-stack development. For design I use Figma, and on the front end I build with HTML, Tailwind CSS, React and Next.js. On the back end and DevOps side, I work with Node.js, Express, TypeScript, MongoDB, Docker, CI/CD pipelines and REST APIs. And I use Framer Motion for animation.

### 3. `projects.mp3` — Visitor asks about projects

> Here are a few things I've built. First, this AI voice agent you're talking to right now. Second, SkillShare Hub, a peer-learning platform that connects learners with mentors. Third, a Dockerized Node.js app with a full CI/CD pipeline. And fourth, a learning app I designed in Figma. You'll find all of them, with links, in the Projects section.

### 4. `contact.mp3` — Visitor asks how to contact you

> The easiest way to reach me is the contact form at the bottom of this page. You can also see my code on GitHub, through the links in the Projects section.

### 5. `about.mp3` — Visitor asks about you

> I'm a UI/UX designer and full-stack developer. I enjoy taking an idea from a Figma design all the way to a fast, scalable web app, with a solid back end built on Node, Express and Docker. I care a lot about performance and clean, modern design.

### 6. `default.mp3` — Agent did not understand the question

> Sorry, I didn't quite catch that. You can ask me about my skills, my projects, my background, or how to contact me.

### 7. `thanks.mp3` — Visitor says thanks

> You're welcome! Is there anything else you'd like to know?

### 8. `bye.mp3` — Visitor says bye (the call then hangs up)

> Thanks for calling, and have a great day. Bye!

## Recording tips

- The lines are written in first person, so record them as yourself, as if you were picking up a call.
- Record somewhere quiet, about 15–20 cm from the phone or mic. Soft furnishings help; a bare room echoes.
- Speak a little slower than normal, as if you were on a phone call, and smile while you talk.
- Leave half a second of silence at the start and end, then trim anything longer.
- Keep each clip under about 1 MB. Voice memo apps are fine.

## File names and formats

- Name each file after its line: `intro`, `skills`, `projects`, `contact`, `about`, `default`, `thanks`, `bye`. Names are lowercase.
- Use `.mp3` if you can (plays everywhere). `.m4a` (iPhone Voice Memos) and `.wav` also work.
- Example: `public/voice/intro.mp3`.

## Uploading

1. On GitHub, open the `public/voice` folder of this repo.
2. Click **Add file → Upload files**, drop in your clips, and commit to `main`.
3. Vercel redeploys automatically. Make a test call on the site to hear them.
