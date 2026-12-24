export const profile = {
  name: "Ali Koroglu",
  role: "Full-Stack & Mobile Developer",
  subtitle: "Computer Engineering Graduate",
  location: "Trabzon, Turkey",
  email: "alikorogluts@gmail.com",
  phone: "+90 546 903 6317",
  github: "https://github.com/alikorogluts",
  linkedin: "https://linkedin.com/in/alikorogluts",
  grit: "https://grit.com.tr",
  cv: "/Ali_Koroglu_CV_ATS.pdf",
  summary:
    "Computer engineering graduate building distributed systems with .NET, React, Flutter, and Python ML.",
  stackLine: ".NET • Next.js • React • Flutter • Python ML • RabbitMQ • PostgreSQL",
  availability: "Open to backend and full-stack opportunities",
};

export const strengths = [
  {
    number: "01",
    title: "Full-stack systems",
    description:
      "Builds typed React and Next.js frontends backed by ASP.NET Core, .NET Web API, Entity Framework, and SQL databases.",
    stats: { value: ".NET", label: "backend focus" },
  },
  {
    number: "02",
    title: "Real-time platforms",
    description:
      "Ships messaging, file-sharing, attendance, and alert systems with SignalR, polling, push notifications, and responsive dashboards.",
    stats: { value: "SignalR", label: "real-time delivery" },
  },
  {
    number: "03",
    title: "ML & computer vision",
    description:
      "Works with Python, OpenCV, CNN scoring, ELA, FFT anomaly detection, SwinV2 inference, and risk-analysis pipelines.",
    stats: { value: "Python", label: "ML pipeline" },
  },
  {
    number: "04",
    title: "Mobile development",
    description:
      "Builds Flutter applications connected to Firebase, Supabase, and backend services for cross-platform product workflows.",
    stats: { value: "Flutter", label: "mobile stack" },
  },
];

export const experience = [
  {
    number: "01",
    title: "Ziraat Technology",
    subtitle: "Software Engineering Intern · Jul 2025 - Aug 2025",
    description:
      "Built a real-time messaging and file-sharing web app with React, TypeScript, and a .NET Web API backend.",
  },
  {
    number: "02",
    title: "Halkbank",
    subtitle: "Software Engineering Intern · Aug 2024 - Sep 2024",
    description:
      "Developed an anonymous idea-sharing platform with ASP.NET Core MVC, SignalR, Entity Framework, SQL Server, Bootstrap, and AJAX.",
  },
  {
    number: "03",
    title: "Artvin Coruh University",
    subtitle: "Part-Time IT & Software Support · May 2023 - Jun 2023",
    description:
      "Provided software setup, troubleshooting, maintenance, and computer lab support for students and staff.",
  },
];

export const projects = [
  {
    name: "TruvaLens",
    githubUrl: "https://github.com/alikorogluts/truvalens-web",
    label: "Graduation Project · 2025 - 2026",
    description:
      "Image analysis platform connecting a Next.js interface, an ASP.NET Core API and a Python worker through RabbitMQ. The worker runs SwinV2 inference and image forensics.",
    stack: "Next.js | TypeScript | ASP.NET Core | Python | SwinV2 | RabbitMQ | PostgreSQL",
    metric: "Distributed ML platform",
  },
  {
    name: "Fast Chat",
    githubUrl: "https://github.com/alikorogluts/fast-chat",
    label: "Real-time messaging",
    description: "Messaging and file sharing with a React client and an ASP.NET Core backend.",
    stack: "React | TypeScript | ASP.NET Core | SignalR | SQL Server",
    metric: "Real-time communication",
  },
  {
    name: "Habit Tracker",
    label: "2025 - 2026",
    description:
      "Scalable habit tracking application with .NET backend, RabbitMQ-based async architecture, Supabase PostgreSQL/auth, Next.js SSR, notifications, and analytics.",
    stack: ".NET | Supabase | Next.js | RabbitMQ | PostgreSQL",
    metric: "Async backend architecture",
  },
  {
    name: "Teknofest 2024",
    label: "6th Place in Turkey · 82.60/100",
    description:
      "Rockfall early warning system with autonomous drone patrol, OpenCV image processing for risk analysis, and SignalR real-time alerts.",
    stack: "Autonomous Drone | OpenCV | SignalR | Python",
    metric: "6th place",
  },
  {
    name: "Attendance Tracking System",
    githubUrl: "https://github.com/alikorogluts/attendance-system",
    label: "2024",
    description:
      "Dual-platform attendance system with ASP.NET Core MVC web app, Flutter mobile app, Firebase push notifications, Entity Framework, and SignalR.",
    stack: "ASP.NET Core MVC | Flutter | Firebase | SignalR",
    metric: "Web + mobile",
  },
  {
    name: "GRIT Corporate Website",
    label: "Freelance / Live Production · 2024 - 2025",
    description:
      "Bilingual, SEO-optimized, GDPR/KVKK-compliant corporate website for a disaster-risk analytics company with news/blog and product catalogue modules.",
    stack: "ASP.NET Core MVC | Bootstrap | SQL Server",
    metric: "Live production",
  },
];

export const highlights = [
  { value: "6th", label: "Teknofest 2024", sublabel: "Rockfall Early Warning System" },
  { value: "2", label: "Industry internships", sublabel: "Ziraat Technology and Halkbank" },
  { value: "6", label: "Featured projects", sublabel: "Distributed, real-time, ML, and mobile systems" },
];

export const skillGroups = [
  { name: "Languages", category: "Core", items: ["C#", "Python", "TypeScript", "JavaScript", "SQL", "C", "Java"] },
  { name: "Backend", category: "API", items: [".NET Web API", "ASP.NET Core MVC", "SignalR", "Entity Framework"] },
  { name: "Frontend", category: "UI", items: ["React", "Next.js", "TypeScript", "HTML", "CSS", "Tailwind CSS", "Bootstrap"] },
  { name: "Mobile", category: "App", items: ["Flutter"] },
  { name: "Infrastructure & Data", category: "Ops", items: ["RabbitMQ", "Docker", "Git", "GitHub", "SQL Server", "PostgreSQL", "Supabase", "Firebase"] },
  { name: "ML / Computer Vision", category: "ML", items: ["Python", "OpenCV", "CNN", "ELA", "FFT", "SwinV2"] },
];

export const principles = [
  {
    title: "Clean Architecture",
    description: "Backend layers shaped around maintainability, N-tier boundaries, and testable service responsibilities.",
  },
  {
    title: "Async communication",
    description: "RabbitMQ job queues connect .NET APIs with Python workers for distributed analysis workflows.",
  },
  {
    title: "Real-time feedback",
    description: "SignalR, polling, dashboards, and notification systems keep users close to long-running system events.",
  },
  {
    title: "Production readiness",
    description: "SEO, bilingual content, GDPR/KVKK compliance, and live deployment experience from the GRIT website.",
  },
];

export const awards = [
  {
    quote:
      "Teknofest 2024 rockfall early warning project placed 6th in Turkey with an autonomous drone, OpenCV risk analysis, and real-time alerts.",
    title: "Teknofest 2024",
    role: "6th Place in Turkey",
    metric: { value: "82.60", label: "Final score" },
  },
  {
    quote:
      "Led a 100+ member student community and organized technical workshops, hackathons, and industry meetups.",
    title: "Knowledge & Growth Community",
    role: "President",
    metric: { value: "100+", label: "Members" },
  },
  {
    quote:
      "Built a live bilingual corporate website for GRIT with SEO, GDPR/KVKK compliance, news/blog, and product catalogue modules.",
    title: "GRIT Corporate Website",
    role: "Freelance / Live Production",
    metric: { value: "Live", label: "Production project" },
  },
];
