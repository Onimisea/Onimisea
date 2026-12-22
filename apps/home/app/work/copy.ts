import {
  BrainCircuit,
  Boxes,
  Cloud,
  CodeXml,
  Cpu,
  Database,
  Layers,
  LockKeyhole,
  Monitor,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Target,
} from "lucide-react"

export const workDescription =
  "I’m a full-stack software and AI engineer with over seven years of experience. My work and interests span AI-powered systems, fintech and payment infrastructure, including cross-border payments, SaaS and enterprise software, B2B technology, e-commerce, edtech, agritech and agricultural supply chains, healthtech and fashion technology. I build secure, scalable systems and take ownership of delivery from architecture and implementation through deployment and maintenance."

export const pastEmployers: readonly {
  name: string
  href: string
  linkLabel?: string
  role?: string
  description: string
}[] = [
  {
    name: "PCXPAY",
    href: "https://www.pcxpay.com/",
    role: "Full-Stack Engineer",
    description:
      "I integrated OpenFX into cross-border payment workflows, covering foreign exchange conversion, treasury operations and beneficiary management.",
  },
  {
    name: "Rollpay",
    href: "https://ng.linkedin.com/company/rollpay-africa",
    linkLabel: "View on LinkedIn",
    role: "Senior Frontend Engineer",
    description:
      "I built payout, reconciliation and transaction workflows across the Business, Talent and Admin dashboards. I standardised reusable frontend components and mentored junior engineers working on the platform.",
  },
  {
    name: "Accessivo",
    href: "https://accessivo.io/",
    role: "CTO and Full-Stack Engineer",
    description:
      "I designed and built the fintech platform as its sole engineer, from the database and APIs to the financial dashboard and production deployment. I built support for wallet funding, transfers, utility payments and customer verification.",
  },
  {
    name: "Trackiose",
    href: "https://www.trackiose.com/",
    role: "Full-Stack Engineer",
    description:
      "I built role-specific dashboards for agents, customers and administrators on a Django and React platform. I also built backend APIs and access controls for agent workflows, and added AI-assisted sentiment analysis and reporting.",
  },
  {
    name: "Eweko Integrated Services",
    href: "https://ewekoaggregate.com/",
    role: "Full-Stack Developer",
    description:
      "EwekoAggregate connects Nigerian farmers with businesses that buy fresh produce and coordinates delivery from aggregation centres. I built procurement interfaces and APIs for orders and inventory, with role-based access, order tracking and audit logs so teams could manage orders and trace changes.",
  },
  {
    name: "Q2Win",
    href: "https://q2win.com.ng/",
    role: "Frontend Engineer",
    description:
      "I optimised frontend rendering for a real-time engagement platform and improved interface responsiveness and stability during peak traffic.",
  },
  {
    name: "Centiiv",
    href: "https://www.centiiv.io/",
    description:
      "Centiiv provides payment and settlement infrastructure for businesses trading across borders. I built dashboards that let merchants manage payments and see live transaction activity. I also developed payment APIs and webhooks, and added audit logging so transaction events could be traced.",
  },
  {
    name: "WISP Talk Africa",
    href: "https://ng.linkedin.com/company/wisp-talk-africa",
    linkLabel: "View on LinkedIn",
    description:
      "I built features for e-learning, jobs and community platforms, including learning dashboards, quizzes, progress tracking and certification workflows.",
  },
]

export const capabilities = [
  {
    title: "Full-stack and product engineering",
    description:
      "I translate business and user requirements into complete software systems. I design architectures, data models, services and interfaces, and take ownership of the product through deployment and maintenance.",
    icon: Layers,
  },
  {
    title: "Backend and financial infrastructure",
    description:
      "I build scalable APIs, asynchronous services and real-time systems. My financial software experience includes banking integrations, digital wallets, payment processing, escrow, foreign exchange, treasury operations and cross-border payments.",
    icon: Database,
  },
  {
    title: "AI engineering and intelligent systems",
    description:
      "I build AI-powered products using large language models, retrieval-augmented generation, semantic search and agentic workflows. My ongoing work explores multimodal AI, model orchestration, AI evaluation and efficient production inference.",
    icon: Cpu,
  },
  {
    title: "Frontend and mobile engineering",
    description:
      "I build accessible, responsive and high-performance web applications with React and Next.js, including financial dashboards, analytics interfaces and transaction workflows. My broader experience includes React Native mobile applications.",
    icon: Smartphone,
  },
  {
    title: "Security, reliability and DevOps",
    description:
      "I engineer secure, dependable software through robust authentication and access controls, testing, performance optimisation, observability, containerisation and automated delivery. I prioritise reliability and maintainability throughout the product lifecycle.",
    icon: ShieldCheck,
  },
  {
    title: "Technical leadership and solutions architecture",
    description:
      "Drawing on my experience as a CTO and product engineer, I turn business goals into technical roadmaps, make architectural decisions, establish engineering standards and guide the execution of software products.",
    icon: Boxes,
  },
] as const

export const deliverySteps = [
  {
    title: "Understand the problem",
    icon: Search,
    description:
      "I establish the user needs, business objectives and operating constraints, then define what success looks like before choosing the technology.",
  },
  {
    title: "Architect for scale and resilience",
    icon: Layers,
    description:
      "I make deliberate trade-offs in system architecture, data models and user experience. I prioritise scalability, reliability, maintainability, performance, security and accessibility, applying AI where it creates meaningful value.",
  },
  {
    title: "Build and validate",
    icon: CodeXml,
    description:
      "I build in verifiable increments, review code and test for correctness, performance and reliability. I use automated delivery to move changes safely into production.",
  },
  {
    title: "Own the outcome",
    icon: Target,
    description:
      "I monitor the systems I ship, respond to operational issues, gather user feedback and use real-world data to improve the product as business needs evolve.",
  },
] as const

export const technologyGroups = [
  {
    title: "Backend and APIs",
    icon: Settings,
    description:
      "I build Python APIs with Django, Django REST Framework and FastAPI, and JavaScript and TypeScript services with Node.js and NestJS. I use REST APIs, webhooks and WebSockets for integrations, backend-for-frontend architecture for client-specific APIs, and Celery for background jobs.",
  },
  {
    title: "AI engineering",
    icon: BrainCircuit,
    description:
      "I use LangGraph and LangChain to orchestrate LLMs, agents and multimodal workflows. I build retrieval-augmented generation (RAG) with embeddings and semantic search in vector stores such as PostgreSQL with pgvector. I benchmark model quality and track inference costs for automation workloads.",
  },
  {
    title: "Frontend and mobile",
    icon: Monitor,
    description:
      "I build web interfaces with React, Next.js, TypeScript, Tailwind CSS and shadcn/ui, and mobile apps with React Native. I use TanStack Query for server data, Redux or Zustand for client state, React Hook Form for forms and Framer Motion for animation.",
  },
  {
    title: "Databases and data access",
    icon: Database,
    description:
      "I work with PostgreSQL, MySQL and MongoDB for application data, Redis for caching and Cloudflare R2 for object storage. I use Django ORM or SQLAlchemy for data access and Alembic for migrations in SQLAlchemy projects.",
  },
  {
    title: "Infrastructure and DevOps",
    icon: Cloud,
    description:
      "I deploy Docker workloads on AWS, Azure and DigitalOcean, using Kubernetes for container orchestration. I also deploy to Cloudflare Workers and Vercel, run Nginx on Linux systems such as Ubuntu and automate CI/CD with GitHub Actions.",
  },
  {
    title: "Security and authentication",
    icon: LockKeyhole,
    description:
      "I implement authentication with OAuth2 and JWT, role-based access control, and session management with HttpOnly cookies and Redis. I also use input validation, device fingerprinting, KYC and BVN verification, and audit logging to protect and trace sensitive workflows.",
  },
] as const
