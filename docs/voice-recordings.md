# Recording the AI voice agent's lines

The voice agent plays your recordings from `public/voice/`. Any line without a recording is still spoken by the browser voice, so you can upload them one at a time.

## The 8 lines

Record each line exactly as written, so the text shown in the call window matches what visitors hear. If you want to change a line, change it in `KNOWLEDGE_BASE` in `src/components/VoiceAgent.jsx` too.

### 1. `intro.mp3` — Greeting when the call connects

> Hello there! I am Sohail's AI Voice Assistant. I'm here to give you details about Sohail's portfolio, technical skills, projects, and contact info, or help you schedule a call with him. How can I help you today?

### 2. `skills.mp3` — Visitor asks about skills

> Sohail specializes in both UI/UX design and full-stack development. His core skills include Figma, UI/UX Design, HTML, Tailwind CSS, React, Next.js, and MongoDB, alongside backend and DevOps technologies like Node.js, Express, TypeScript, Docker, CI/CD pipelines, REST APIs, and Framer Motion.

### 3. `projects.mp3` — Visitor asks about projects

> Sohail has worked on several key projects: first, this AI Telecaller & Voice Agent built directly into the portfolio; second, SkillShare Hub, a peer-to-peer mentoring platform; third, a Dockerized application deployment showcasing DevOps and CI/CD pipelines; and fourth, a premium UI/UX learning mobile app. You can click on the Projects section to check them out directly!

### 4. `contact.mp3` — Visitor asks how to contact you

> You can reach Sohail Khan by filling out the Contact form at the bottom of this website. Alternatively, you can drop an email or check his GitHub profile linked in the projects. I can also note down a message for you if you'd like to dictate one!

### 5. `about.mp3` — Visitor asks about you

> Sohail Khan is a UI/UX Designer and Full Stack Developer who creates user-centered, highly interactive, and scalable web applications. He bridges the gap between creative visual designs in Figma and robust backend architectures using Node, Express, and Docker, always focusing on performance and modern aesthetics.

### 6. `default.mp3` — Agent did not understand the question

> I understand. I can help you with details about Sohail's skills, projects, background, or let you know how to contact him. What would you like to discuss next?

### 7. `thanks.mp3` — Visitor says thanks

> You're very welcome! Let me know if there's anything else about Sohail's portfolio you'd like to explore.

### 8. `bye.mp3` — Visitor says bye (the call then hangs up)

> Thank you for calling Sohail's AI Agent. Have an amazing day! Goodbye!

## Recording tips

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
