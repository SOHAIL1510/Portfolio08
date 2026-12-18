// What the AI voice agent says. Each line is played from public/voice/<key>.mp3
// when that clip exists, and read by the browser voice otherwise.
// After changing a line, regenerate its clip: npm run voice:generate -- <key>
export const KNOWLEDGE_BASE = {
  intro: "Hi, this is Sohail Khan. Thanks for calling! You can ask me about my skills, my projects, my background, or how to get in touch. What would you like to know?",
  skills: "I work across UI/UX design and full-stack development. For design I use Figma, and on the front end I build with HTML, Tailwind CSS, React and Next.js. On the back end and DevOps side, I work with Node.js, Express, TypeScript, MongoDB, Docker, CI/CD pipelines and REST APIs. And I use Framer Motion for animation.",
  projects: "Here are a few things I've built. First, this AI voice agent you're talking to right now. Second, SkillShare Hub, a peer-learning platform that connects learners with mentors. Third, a Dockerized Node.js app with a full CI/CD pipeline. And fourth, a learning app I designed in Figma. You'll find all of them, with links, in the Projects section.",
  contact: "The easiest way to reach me is the contact form at the bottom of this page. You can also see my code on GitHub, through the links in the Projects section.",
  about: "I'm a UI/UX designer and full-stack developer. I enjoy taking an idea from a Figma design all the way to a fast, scalable web app, with a solid back end built on Node, Express and Docker. I care a lot about performance and clean, modern design.",
  default: "Sorry, I didn't quite catch that. You can ask me about my skills, my projects, my background, or how to contact me.",
  thanks: "You're welcome! Is there anything else you'd like to know?",
  bye: "Thanks for calling, and have a great day. Bye!"
};
