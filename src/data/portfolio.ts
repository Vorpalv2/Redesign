import { resolveMediaUrl } from "@/lib/media";

export interface ProcessStage {
  index: string;
  titleSans: string;
  titleItalic: string;
  description: string;
  italicHighlight?: string;
}

export interface ProjectItem {
  id: string;
  index: string;
  name: string;
  tags: string[];
  summary: string;
  architectureNote: string;
  image: string;
  imageFit?: "cover" | "contain-dark";
  liveUrl?: string;
  githubUrl: string;
  contactAction?: boolean;
  year: string;
}

export interface CapabilityTicket {
  id: string;
  code: string;
  shortTag: string;
  title: string;
  description: string;
  italicPhrase: string;
  bullets: string[];
  stackLabel: string;
  stackHeadline: string;
  stamp: string;
  barcodeSeed: number[];
}

export interface RepoArchiveItem {
  name: string;
  category: string;
  description: string;
  stack: string;
  githubUrl: string;
  liveUrl?: string;
}

export const PROFILE = {
  name: "Aakash",
  handle: "@Vorpalv2",
  roleLine: "Full-Stack, AI & Embedded Engineer",
  email: "vorpalv2@yahoo.com",
  location: "New Delhi, India",
  timezone: "Asia/Kolkata",
  timezoneLabel: "IST (UTC+5:30)",
  availability: "OPEN FOR WORK",
  portraitUrl: resolveMediaUrl("portrait"),
  links: {
    github: "https://github.com/Vorpalv2",
    linkedin: "https://www.linkedin.com/in/vorpalv2/",
    email: "mailto:vorpalv2@yahoo.com?subject=Hello%20Aakash",
    legacyPortfolio: "https://custom-portfolio-drab.vercel.app/",
  },
  heroEquation: ["FULL-STACK", "AI AGENTS", "EMBEDDED", "END-TO-END"],
  bioShort:
    "I build web apps, agentic AI systems, and custom embedded hardware — squash bugs, and occasionally touch grass.",
  aboutHighlights: [
    "Grew up in New Delhi, India",
    "Engineered & deployed technical training equipment and physical simulators for driving schools & educational institutes nationwide",
    "Obsesses over the small UX details that make interfaces feel effortless — and just as comfortable refactoring a gnarly backend service",
    "Outside of code: running, listening to music, watching movies, and 3D modeling in Blender & Unreal",
  ],
};

export const PROCESS_STAGES: ProcessStage[] = [
  {
    index: "01",
    titleSans: "Architecture",
    titleItalic: "& Discovery",
    description:
      "I map the constraints before writing a line of code — data models, latency budgets, edge cases, and the cleanest system boundary between product and infrastructure.",
  },
  {
    index: "02",
    titleSans: "Full-Stack",
    titleItalic: "& UI Craft",
    description:
      "Next.js App Router, TypeScript, Tailwind CSS, GSAP, and Motion — crafted with the precision of a design engineer and backed by Neon Postgres, Redis, and Sanity CMS.",
  },
  {
    index: "03",
    titleSans: "AI & Agent",
    titleItalic: "Pipelines",
    description:
      "Custom RAG systems, vector search (Pinecone, pgvector), durable workflows (Inngest, Eve), and hybrid local Ollama + hosted Gemini/Claude models wired for real reliability.",
  },
  {
    index: "04",
    titleSans: "Embedded",
    titleItalic: "& Shipping",
    description:
      "From headless scrapers and cloud deployments to custom ESP32/Arduino firmware and Raspberry Pi hardware simulators — built to hold up in the real world.",
  },
];

export const SELECTED_PROJECTS: ProjectItem[] = [
  {
    id: "embedded-simulators",
    index: "01.",
    name: "Driving Training Simulator",
    tags: ["ESP32", "RASPBERRY PI", "3D"],
    summary:
      "Custom microprocessor hardware, embedded firmware, and interactive 3D simulation systems engineered and deployed nationwide for driving schools and technical institutes.",
    architectureNote:
      "Custom sensor-to-firmware telemetry on Arduino/ESP32 & Raspberry Pi paired with Blender/Unreal simulation pipelines.",
    image: resolveMediaUrl("projectHardware"),
    githubUrl: "https://github.com/Vorpalv2",
    contactAction: true,
    year: "2025",
  },
  {
    id: "styleout-expo",
    index: "02.",
    name: "StyleOut",
    tags: ["EXPO", "REACT NATIVE", "AI"],
    summary:
      "Cross-platform mobile wardrobe curator and AI-assisted outfit generator designed for quick visual browsing, garment cataloging, and daily style recommendations.",
    architectureNote:
      "Built with React Native, Expo Router, TypeScript, and multimodal AI pairing endpoints.",
    image: resolveMediaUrl("projectStyleout"),
    liveUrl: "https://styleout.expo.app/",
    githubUrl: "https://github.com/Vorpalv2/styleout_expo_app",
    year: "2026",
  },
  {
    id: "repday",
    index: "03.",
    name: "RepDay",
    tags: ["EXPO 57", "FIREBASE", "AI SDK"],
    summary:
      "Cross-platform workout tracker and streaming AI coaching app for iOS, Android, and web — featuring custom splits, rest-timer push notifications, AI form-coach camera, live cross-device sync, and Razorpay subscriptions.",
    architectureNote:
      "Expo 57, React Native, Firebase Auth/Firestore, Vercel AI Gateway, Upstash Redis/QStash/Ratelimit, and Razorpay billing.",
    image: resolveMediaUrl("projectRepday"),
    liveUrl: "https://repday.expo.app/",
    githubUrl:
      "https://github.com/Vorpalv2/repday_expo_aisdk_convex/tree/codex/backend-isolation",
    year: "2026",
  },
  {
    id: "eve-linkedin-agent",
    index: "04.",
    name: "Eve LinkedIn Agent",
    tags: ["VERCEL EVE", "TYPESCRIPT", "AGENTS"],
    summary:
      "Autonomous agent built on Vercel's Eve framework that clones any GitHub repo into a sandbox, inspects its codebase and schema, updates README stack badges, and drafts ready-to-publish LinkedIn posts.",
    architectureNote:
      "Durable Eve agent runtime with sandboxed repo analysis, skill loading, automated README updates, and LinkedIn publishing.",
    image: resolveMediaUrl("projectAgent"),
    imageFit: "contain-dark",
    liveUrl: "https://linkedin-agent-ivory.vercel.app/",
    githubUrl: "https://github.com/Vorpalv2/Linkedin-Agent",
    year: "2026",
  },
  {
    id: "rag-chatbot",
    index: "05.",
    name: "RAG Chatbot",
    tags: ["NEXT.JS", "NEON DB", "AI SDK"],
    summary:
      "AI-powered case interview simulator and knowledge-retrieval assistant delivering grounded feedback, vector citations, and realistic consulting case drills.",
    architectureNote:
      "Built on Next.js App Router, Neon PostgreSQL with vector embeddings, and streaming Vercel AI SDK synthesis.",
    image: resolveMediaUrl("projectRag"),
    githubUrl: "https://github.com/Vorpalv2/AI-SDK-RAG",
    year: "2026",
  },
];

export const CAPABILITY_TICKETS: CapabilityTicket[] = [
  {
    id: "fullstack",
    code: "AAK/SYS.01-FS",
    shortTag: "WEB",
    title: "Full-Stack Systems",
    description:
      "I architect responsive, high-throughput web apps built to launch cleanly and scale without friction.",
    italicPhrase: "scale without friction",
    bullets: [
      "Next.js, React, TypeScript & Tailwind CSS",
      "Neon Postgres, Prisma, Redis/Upstash & Sanity",
      "Event queues (Inngest) & crisp GSAP/Motion UI",
    ],
    stackLabel: "PRIMARY STACK:",
    stackHeadline: "NEXT · NEON",
    stamp: "ZERO TEMPLATES · CLEAN ARCHITECTURE",
    barcodeSeed: [3, 1, 2, 1, 4, 2, 1, 3, 1, 2, 2, 1, 3, 2, 1, 4, 1, 2, 3, 1, 2, 1, 3, 1, 2],
  },
  {
    id: "ai-agents",
    code: "AAK/SYS.02-AI",
    shortTag: "LLM",
    title: "AI & Autonomous Agents",
    description:
      "Production RAG pipelines, durable agentic workflows, and resilient data scrapers that actually work past the demo.",
    italicPhrase: "actually work past the demo",
    bullets: [
      "Vercel AI SDK, Eve, LangChain & Gemini/Claude",
      "Hybrid local Ollama + Pinecone / pgvector RAG",
      "Puppeteer-core & Browserless real-time scraping",
    ],
    stackLabel: "PRIMARY STACK:",
    stackHeadline: "AI SDK · RAG",
    stamp: "100% ENGINEERED · BUILT FOR PRODUCTION",
    barcodeSeed: [2, 2, 1, 4, 1, 2, 3, 1, 1, 3, 2, 1, 4, 1, 2, 2, 3, 1, 2, 1, 3, 2, 1, 2, 3],
  },
  {
    id: "hardware",
    code: "AAK/SYS.03-HW",
    shortTag: "IOT",
    title: "Hardware & Embedded",
    description:
      "Custom physical computing, microprocessor firmware, and 3D pipelines — bridging physical sensors to cloud software.",
    italicPhrase: "physical sensors to cloud",
    bullets: [
      "ESP32, Arduino firmware & Raspberry Pi systems",
      "Driving & technical training simulator hardware",
      "Blender & Unreal Engine 3D spatial asset pipelines",
    ],
    stackLabel: "PRIMARY STACK:",
    stackHeadline: "ESP32 · RPI",
    stamp: "SILICON TO CLOUD · DEPLOYED NATIONWIDE",
    barcodeSeed: [4, 1, 2, 1, 3, 1, 2, 4, 1, 1, 2, 3, 1, 2, 3, 1, 2, 1, 4, 2, 1, 3, 1, 2, 1],
  },
];

export const FAQ_LINES: string[] = [
  "# Who is Aakash (@Vorpalv2)?",
  "",
  "I'm a Full-Stack Developer, Software",
  "Architect, and Embedded Systems",
  "Engineer based in New Delhi, India.",
  "I build high-throughput web apps,",
  "agentic AI pipelines, and custom",
  "physical computing hardware.",
  "",
  "---",
  "",
  "# What makes your background different?",
  "",
  "Most engineers stay purely in the",
  "browser or purely in firmware.",
  "I work across the entire stack — from",
  "Next.js, Neon, and Sanity CMS down to",
  "custom ESP32/Raspberry Pi simulators",
  "deployed nationwide.",
  "",
  "---",
  "",
  "# What AI systems have you shipped?",
  "",
  "Custom RAG assistants on Neon &",
  "Pinecone, autonomous agents using",
  "Vercel's Eve framework, multimodal",
  "Expo apps, and hybrid Ollama + Gemini",
  "/ Claude tool-calling workflows.",
  "",
  "---",
  "",
  "# Are you open for roles or freelance?",
  "",
  "Yes — open for Forward Deployed",
  "Engineer, Full-Stack / AI Engineer",
  "roles, and select high-impact",
  "freelance or IoT/web collaborations.",
  "",
  "---",
  "",
  "# What timezone do you work in?",
  "",
  "IST (UTC+5:30, New Delhi). Comfortable",
  "working async-first with US, EU, and",
  "APAC teams with clear overlap windows.",
  "",
  "---",
  "",
  "# How do I reach you fastest?",
  "",
  "Email: vorpalv2@yahoo.com",
  "GitHub: github.com/Vorpalv2",
  "LinkedIn: linkedin.com/in/vorpalv2",
];

export const REPO_ARCHIVE: RepoArchiveItem[] = [
  {
    name: "nextjs_template_vorpalv2",
    category: "CLI / Tooling",
    description:
      "Interactive CLI for scaffolding production Next.js apps with optional auth, database, AI, email, themes, and routes.",
    stack: "TypeScript · Next.js · CLI",
    githubUrl: "https://github.com/Vorpalv2/nextjs_template_vorpalv2",
  },
  {
    name: "Editorial_Intelligence",
    category: "AI Web App",
    description:
      "AI-powered editorial summarization and structured content intelligence web application.",
    stack: "TypeScript · Next.js · AI",
    githubUrl: "https://github.com/Vorpalv2/Editorial_Intelligence",
    liveUrl: "https://editorial-intelligence-eight.vercel.app",
  },
  {
    name: "Stock_Market_scrapper-for-NSE-and-BSE",
    category: "Data Extraction",
    description:
      "Real-time equity market scraper and analyzer built specifically for India's NSE & BSE exchanges.",
    stack: "JavaScript · Scraping · Analytics",
    githubUrl: "https://github.com/Vorpalv2/Stock_Market_scrapper-for-NSE-and-BSE",
    liveUrl: "https://stock-market-scrapper-for-nse-and-bse.vercel.app",
  },
  {
    name: "nextjs-ui-boundary-helper",
    category: "DevTools",
    description:
      "UI boundary visualization helper for Next.js App Router inspired by NextConf 2025.",
    stack: "TypeScript · Next.js · RSC",
    githubUrl: "https://github.com/Vorpalv2/nextjs-ui-boundary-helper",
  },
  {
    name: "EVE_RAG_Agent",
    category: "Agentic AI",
    description:
      "Retrieval-augmented autonomous agent built on top of durable execution workflows.",
    stack: "TypeScript · Eve · RAG",
    githubUrl: "https://github.com/Vorpalv2/EVE_RAG_Agent",
  },
  {
    name: "Noted_Expo_AISDK",
    category: "Mobile AI",
    description:
      "Cross-platform Expo note-taking application with integrated Vercel AI SDK capabilities.",
    stack: "TypeScript · Expo · AI SDK",
    githubUrl: "https://github.com/Vorpalv2/Noted_Expo_AISDK",
    liveUrl: "https://noted--ulh4ivc0ic.expo.app/",
  },
];

export const STACK_JSON = {
  engineer: "Aakash (@Vorpalv2)",
  location: "New Delhi, India",
  frontend: [
    "Next.js",
    "React",
    "TypeScript",
    "Tailwind CSS",
    "GSAP",
    "Framer Motion",
    "shadcn/ui",
  ],
  ai_and_agents: [
    "Vercel AI SDK",
    "Eve Agent Framework",
    "Google Gemini",
    "OpenAI / Claude",
    "Ollama (Local LLMs)",
    "LangChain",
    "Pinecone & pgvector",
  ],
  backend_and_data: [
    "Node.js",
    "Bun",
    "Python / FastAPI",
    "Hono",
    "PostgreSQL / Neon",
    "Redis / Upstash",
    "Sanity CMS",
    "Prisma",
    "Inngest",
  ],
  hardware_and_3d: [
    "Arduino",
    "ESP32",
    "Raspberry Pi",
    "Blender",
    "Unreal Engine",
    "Docker",
    "Vercel",
  ],
};
