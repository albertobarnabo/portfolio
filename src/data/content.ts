// What the site shows, and in which order. Raw facts live in site.ts; this file picks, orders and labels them.
import type { FlagCode } from "@/components/Flags";
import { ARTIFACTS, FEATURED, type Artifact, type Link } from "@/data/site";


export type Visual = "cloud" | "agent" | "dumbbell" | "leaderboard" | "receipts" | "tokens" | "terminal";
/** A project's own logo or mascot, from its repo. `contain` pads it inside the tile; `cover` fills it. */
export type Logo = { src: string; fit: "cover" | "contain" };
/** A README image, shown on the project page when the project has no live visual. */
export type Cover = { src: string; alt: string; aspect: string };
export type Lang = "Python" | "Rust" | "TypeScript" | "JavaScript" | "Swift";
export const LANGS_ORDER: Lang[] = ["Python", "Rust", "TypeScript", "JavaScript", "Swift"];

/** What a recruiter filters by: the kind of work, not the language. Every project has exactly one. */
export type Area = "search" | "training" | "agents" | "documents" | "apps";
export const AREAS: { id: Area; label: string; blurb: string }[] = [
  { id: "search", label: "Search & retrieval", blurb: "Embedding models and rerankers, measured on held-out queries." },
  { id: "training", label: "Model training", blurb: "Small models fine-tuned on a laptop, and one network trained by hand." },
  { id: "agents", label: "Agents & LLM tooling", blurb: "Infrastructure and skills around LLM agents: planning, memory, uncertainty, token cost and output quality." },
  { id: "documents", label: "Document AI", blurb: "Reading receipts, invoices and forms, and measuring which models do it best." },
  { id: "apps", label: "Apps & tools", blurb: "Products, a native app, a charting library and simulations, built end to end." },
];
export const areaLabel = (a: Area) => AREAS.find((x) => x.id === a)!.label;

/** Cross-cutting skills a recruiter searches for. They deliberately don't repeat the areas. */
export type SkillTag = "fine-tuning" | "agents" | "evaluation" | "claude" | "teaching" | "local" | "synthetic" | "web" | "dataviz" | "hf";
export const SKILL_TAGS: { id: SkillTag; label: string }[] = [
  { id: "fine-tuning", label: "Fine-tuning" },
  { id: "agents", label: "Agents & tool use" },
  { id: "evaluation", label: "Evaluation & benchmarks" },
  { id: "claude", label: "Claude Code skills" },
  { id: "hf", label: "On Hugging Face" },
  { id: "local", label: "Local & on-device" },
  { id: "synthetic", label: "Synthetic data" },
  { id: "teaching", label: "Explainers & teaching" },
  { id: "web", label: "Full-stack & web" },
  { id: "dataviz", label: "Data visualisation" },
];
export const tagLabel = (t: SkillTag) => SKILL_TAGS.find((x) => x.id === t)!.label;

const PROJECT_TAGS: Record<string, SkillTag[]> = {
  "product-search": ["fine-tuning", "evaluation", "local"],
  "italian-retrieval": ["fine-tuning", "evaluation"],
  fiduciary: ["fine-tuning", "agents", "local"],
  scenesmith: ["fine-tuning", "synthetic", "local", "teaching"],
  "backprop-from-scratch": ["teaching"],
  "lazy-cat": ["claude", "agents", "evaluation"],
  "opal-zero": ["agents"],
  tokentropy: ["evaluation"],
  tare: ["agents"],
  professor: ["claude", "teaching", "evaluation"],
  "manim-craft": ["claude", "teaching", "evaluation"],
  bibliotech: ["claude", "agents"],
  burocrazia: ["evaluation"],
  receipts: ["synthetic"],
  "ocr-sota": [],
  intervous: ["web"],
  menugen: ["web"],
  orbis: ["dataviz"],
  limn: ["dataviz"],
  "italian-bankruptcy-forecast": ["web", "dataviz"],
  plasmodio: ["web", "dataviz"],
};
/** A project's skill tags; "On Hugging Face" follows from its published artifacts. */
export const tagsOf = (p: Project): SkillTag[] => [...(PROJECT_TAGS[p.slug] ?? []), ...(p.hf?.length ? (["hf"] as const) : [])];

/**
 * The search box's vocabulary: the words people use for a skill, mapped to the projects that actually
 * show it. Matched as whole words, case-insensitive, so "research" never hits "search". Words that turn
 * up in any technical text for other reasons ("edge", "production", "API", "communication") are left
 * out on purpose.
 */
type TermDef = { id: string; label: string; words: string[]; slugs?: string[]; when?: (p: Project) => boolean };
const TERM_DEFS: TermDef[] = [
  { id: "llm", label: "LLMs", words: ["llm", "llms", "large language model", "large language models", "language model", "language models", "generative ai", "genai", "gen ai", "gpt", "foundation model", "foundation models"],
    slugs: ["fiduciary", "scenesmith", "lazy-cat", "opal-zero", "tokentropy", "tare", "professor", "manim-craft", "bibliotech", "burocrazia"] },
  { id: "fine-tuning", label: "Fine-tuning", words: ["fine-tuning", "fine tuning", "finetuning", "fine-tune", "fine tune", "finetune", "fine-tuned", "lora", "qlora", "peft", "sft", "instruction tuning", "model training", "post-training"],
    when: (p) => tagsOf(p).includes("fine-tuning") },
  { id: "retrieval", label: "Retrieval & RAG", words: ["rag", "retrieval", "retrieval-augmented", "retrieval augmented", "semantic search", "vector search", "vector database", "vector databases", "vector db", "embeddings", "embedding", "embedding models", "bge", "bge-m3", "flagembedding", "reranker", "rerankers", "reranking", "re-ranking", "information retrieval", "search", "search relevance", "ranking"],
    when: (p) => p.area === "search" },
  { id: "agents", label: "Agents & tool use", words: ["agent", "agents", "agentic", "ai agents", "tool use", "tool calling", "function calling", "multi-agent", "multi agent", "orchestration", "autonomous agents"],
    when: (p) => tagsOf(p).includes("agents") },
  { id: "evaluation", label: "Evaluation & benchmarks", words: ["evaluation", "evaluations", "evals", "eval", "benchmark", "benchmarks", "benchmarking", "mteb", "llm evaluation", "model evaluation", "metrics", "a/b testing", "ab testing"],
    when: (p) => tagsOf(p).includes("evaluation") },
  { id: "documents", label: "Document AI & OCR", words: ["ocr", "document ai", "document understanding", "document processing", "document intelligence", "document extraction", "idp", "invoice", "invoices", "receipts", "information extraction", "key information extraction", "vision-language", "vision language", "vlm", "vlms", "multimodal"],
    when: (p) => p.area === "documents" },
  { id: "hallucination", label: "Hallucination & uncertainty", words: ["hallucination", "hallucinations", "uncertainty", "calibration", "confidence scores", "logprobs", "log-probabilities", "reliability", "trustworthy ai", "guardrails"],
    slugs: ["tokentropy", "burocrazia"] },
  { id: "synthetic", label: "Synthetic data", words: ["synthetic data", "synthetic dataset", "synthetic datasets", "data generation", "data augmentation"],
    when: (p) => tagsOf(p).includes("synthetic") },
  { id: "local", label: "Local & on-device", words: ["on-device", "on device", "local inference", "local models", "local llm", "cpu inference", "inference", "quantization", "quantized", "self-hosted", "self hosted", "edge deployment"],
    when: (p) => tagsOf(p).includes("local") },
  { id: "claude", label: "Claude & agent skills", words: ["claude", "claude code", "anthropic", "agent skills", "prompt engineering", "prompting", "context engineering"],
    when: (p) => tagsOf(p).includes("claude") },
  { id: "cost", label: "Cost & latency", words: ["token cost", "token usage", "token efficiency", "cost optimization", "cost optimisation", "cost reduction", "cost-efficient", "latency", "throughput"],
    slugs: ["lazy-cat", "tare", "product-search", "menugen"] },
  { id: "hf", label: "Hugging Face", words: ["hugging face", "huggingface", "hf hub", "open-source models", "open source models", "open weights", "open-weight"],
    when: (p) => tagsOf(p).includes("hf") },
  { id: "ml", label: "Machine learning", words: ["machine learning", "deep learning", "ml", "neural network", "neural networks", "backpropagation", "nlp", "natural language processing"],
    when: (p) => p.area === "training" || p.area === "search" },
  { id: "python", label: "Python", words: ["python", "numpy", "pandas"], when: (p) => p.lang === "Python" },
  { id: "pytorch", label: "PyTorch", words: ["pytorch", "torch"], slugs: ["product-search", "italian-retrieval"] },
  { id: "st", label: "Sentence Transformers", words: ["sentence-transformers", "sentence transformers", "sbert", "cross-encoder", "cross-encoders", "bi-encoder", "bi-encoders"], slugs: ["product-search", "italian-retrieval"] },
  { id: "mlx", label: "MLX & Apple Silicon", words: ["mlx", "mlx-lm", "apple silicon", "metal"], slugs: ["fiduciary", "scenesmith"] },
  { id: "export", label: "ONNX & GGUF", words: ["onnx", "onnx runtime", "onnxruntime", "gguf", "llama.cpp", "model export", "model2vec"], slugs: ["product-search", "italian-retrieval", "fiduciary"] },
  { id: "qwen", label: "Qwen", words: ["qwen", "qwen3", "qwen2.5", "qwen2.5-vl", "qwen-vl"], slugs: ["fiduciary", "scenesmith", "burocrazia"] },
  { id: "manim", label: "Manim", words: ["manim", "manim ce", "manimce"], slugs: ["scenesmith", "manim-craft"] },
  { id: "streaming", label: "Streaming & SSE", words: ["streaming", "sse", "server-sent events", "server sent events"], slugs: ["opal-zero", "tokentropy"] },
  { id: "rust", label: "Rust", words: ["rust"], when: (p) => p.lang === "Rust" },
  { id: "ts", label: "TypeScript & JavaScript", words: ["typescript", "javascript", "node.js", "nodejs"], when: (p) => p.lang === "TypeScript" || p.lang === "JavaScript" },
  { id: "react", label: "React & Next.js", words: ["react", "next.js", "nextjs", "frontend", "front-end"], when: (p) => p.stack.some((x) => /react|next\.js/i.test(x)) },
  { id: "web", label: "Full-stack & web", words: ["full-stack", "full stack", "fullstack", "web app", "web apps", "webapp", "web application", "web applications", "backend", "back-end", "supabase"],
    when: (p) => tagsOf(p).includes("web") },
  { id: "swift", label: "Swift & iOS", words: ["swift", "swiftui", "scenekit", "ios", "macos", "mobile"], when: (p) => p.lang === "Swift" },
  { id: "docker", label: "Docker", words: ["docker", "containers", "containerised", "containerized"], when: (p) => p.stack.includes("Docker") },
  { id: "openai", label: "OpenAI API", words: ["openai", "gpt-4", "gpt-4o", "chatgpt"], slugs: ["tokentropy", "opal-zero", "menugen"] },
  { id: "dataviz", label: "Data visualisation", words: ["data visualization", "data visualisation", "visualization", "visualisation", "dataviz", "charts", "charting", "dashboards", "d3"],
    when: (p) => tagsOf(p).includes("dataviz") },
  { id: "teaching", label: "Teaching & explainers", words: ["teaching", "education", "explainers", "technical writing", "mentoring"], when: (p) => tagsOf(p).includes("teaching") },
  { id: "images", label: "Image generation", words: ["image generation", "text-to-image", "diffusion", "image models", "flux", "gpt image", "gemini"], slugs: ["menugen"] },
  { id: "simulation", label: "Simulation & GPU", words: ["simulation", "simulations", "webgl", "gpu", "shaders", "glsl"], slugs: ["plasmodio"] },
  { id: "forecasting", label: "Forecasting & open data", words: ["forecasting", "forecast", "demographics", "demographic", "open data"], slugs: ["italian-bankruptcy-forecast"] },
];
export type SearchTerm = { id: string; label: string; words: string[]; slugs: string[] };
/** The vocabulary with each term resolved to project slugs, ready to hand to the browser. */
export const searchTerms = (): SearchTerm[] =>
  TERM_DEFS.map((t) => ({
    id: t.id,
    label: t.label,
    words: t.words,
    slugs: PROJECTS.filter((p) => t.slugs?.includes(p.slug) || t.when?.(p)).map((p) => p.slug),
  })).filter((t) => t.slugs.length > 0);
/** One-click examples under the empty search box. */
export const SEARCH_EXAMPLES = ["RAG", "fine-tuning", "agents", "evaluation", "OCR", "PyTorch", "Rust"];

export type Project = {
  slug: string;
  area: Area;
  /** A finer label under the title on the project page. */
  tag: string;
  title: string;
  /** One sentence: the card text and the project page's lede. */
  kicker: string;
  /** A fixed headline number; when absent and `hf` is set, the project leads with live downloads. */
  metric?: { value: string; label: string };
  proof: string[];
  stack: string[];
  body: string;
  links: Link[];
  lang: Lang;
  visual?: Visual;
  cover?: Cover;
  hf?: string[];
  /** owner/repo, for live stars. */
  github?: string;
  logo?: Logo;
};

const f = (slug: string) => FEATURED.find((p) => p.slug === slug)!;
const pick = (slug: string) => {
  const p = f(slug);
  return { slug: p.slug, title: p.title, kicker: p.kicker, stack: p.stack, body: p.body, links: p.links, hf: p.hf, github: p.github, proof: p.receipt };
};
const metricOf = (slug: string) => f(slug).metric as Project["metric"];
const gh = (repo: string): Link => ({ label: "GitHub", href: `https://github.com/albertobarnabo/${repo}` });

const MTEB_MODEL_PR = "https://github.com/embeddings-benchmark/mteb/pull/5488";

// Grouped by area (in AREAS order), strongest first inside each group. Facts come from site.ts,
// the Hugging Face model cards and the GitHub READMEs (checked 16 Dec 2026).
export const PROJECTS: Project[] = [
  // ── Search & retrieval
  { ...pick("product-search"), area: "search", tag: "Search · retrieval", metric: metricOf("product-search"), lang: "Python", visual: "cloud" },
  {
    slug: "italian-retrieval",
    area: "search",
    tag: "Retrieval · open source",
    title: "Italian retrieval models",
    kicker: "An embedder and a reranker for Italian, fine-tuned from BAAI’s bge-m3 family. Both are drop-in replacements that beat their base models.",
    metric: { value: "+0.055", label: "nDCG@10 over bge-m3 on long Italian documents" },
    proof: ["embedder + reranker", "10,000-sample paired bootstrap", "merged into MTEB", "ONNX fp32 / int8"],
    stack: ["sentence-transformers", "FlagEmbedding", "bge-m3", "ONNX", "MTEB"],
    body:
      "bge-m3-italian keeps bge-m3’s 1024 dimensions, 8192-token context and all three heads (dense, sparse and ColBERT), so it replaces the base model without a code change. In hybrid mode it beats bge-m3 on short passages (mMARCO-it, 0.752 → 0.783 nDCG@10) and on long documents (MLDR-it, 0.693 → 0.748). The reranker’s first version failed: distilled from a weak English teacher, it converged to a worse ranking. The published one uses the strong base reranker as a filter on hard negatives instead, and takes the full pipeline to 0.830. The model, its results on 26 Italian tasks and a new Italian legal-retrieval task are merged into MTEB.",
    links: [
      { label: "Hugging Face", href: "https://huggingface.co/albertobarnabo/bge-m3-italian" },
      { label: "Hugging Face", href: "https://huggingface.co/albertobarnabo/bge-reranker-v2-m3-italian" },
      { label: "GitHub", href: MTEB_MODEL_PR },
    ],
    lang: "Python",
    visual: "dumbbell",
    hf: ["models/albertobarnabo/bge-m3-italian", "models/albertobarnabo/bge-reranker-v2-m3-italian"],
  },

  // ── Model training
  { ...pick("fiduciary"), area: "training", tag: "LLM fine-tuning · agents", lang: "Python", visual: "agent", logo: { src: "/media/logo-fiduciary.png", fit: "cover" } },
  {
    slug: "scenesmith",
    area: "training",
    tag: "LLM fine-tuning · code generation",
    title: "scenesmith",
    kicker: "Qwen3-4B fine-tuned to write Manim animation code that actually renders.",
    metric: { value: "14% → 63%", label: "of generated scenes render, base model vs fine-tuned" },
    proof: ["851 render-verified examples", "LoRA rank 16 · 14.7M parameters", "held-out prompts: 10% → 81%", "house style on 39–43 of 43"],
    stack: ["Qwen3-4B", "LoRA", "mlx-lm", "Manim"],
    body:
      "A concept in plain English goes in; runnable Manim code comes out. The useful property is that the output can be checked mechanically: the code either renders to a video or it doesn’t. One render gate guards the whole pipeline, so the synthetic training data, the examples harvested from the Manim docs and four Hugging Face datasets, and the evaluation outputs all pass the same check. Trained with LoRA in mlx-lm on a 16 GB Apple Silicon laptop. On held-out prompts like the training data, the render rate goes from 10% to 81%. On concepts it has never seen it doesn’t improve (25% → 17%), and the README says so.",
    links: [gh("scenesmith"), { label: "Hugging Face", href: "https://huggingface.co/albertobarnabo/scenesmith-qwen3-4b" }],
    lang: "Python",
    cover: { src: "/work/scenesmith-loss.svg", alt: "scenesmith LoRA training curve: validation loss falls from 1.12 to about 0.22", aspect: "820/420" },
    hf: ["models/albertobarnabo/scenesmith-qwen3-4b"],
    github: "albertobarnabo/scenesmith",
  },
  {
    slug: "backprop-from-scratch",
    area: "training",
    tag: "Deep learning · teaching",
    title: "backprop-from-scratch",
    kicker: "Build a three-layer MLP with nothing but numpy and write every gradient yourself.",
    proof: ["13 methods to write", "a lesson for every step", "a checker that explains failures", "numpy only"],
    stack: ["Python", "numpy", "uv", "pytest"],
    body:
      "It started with an interview question: in a 50-layer MLP, what is the input of the 25th layer during the backward pass? The repo is a guided route to answering it. You implement a three-layer MLP in numpy, thirteen methods in all, and each step starts with the theory, then gives you only the method signatures, the shapes to aim for and a few guiding questions. A checker runs your code and tells you in plain words what is wrong and what to fix.",
    links: [gh("backprop-from-scratch")],
    lang: "Python",
    github: "albertobarnabo/backprop-from-scratch",
  },

  // ── Agents & LLM tooling
  { ...pick("lazy-cat"), area: "agents", tag: "Agent tooling", metric: metricOf("lazy-cat"), lang: "JavaScript", visual: "tokens", logo: { src: "/media/logo-lazycat.png", fit: "cover" } },
  {
    slug: "opal-zero",
    area: "agents",
    tag: "Multi-agent engine",
    title: "OpalZero",
    kicker: "A multi-agent engine in Rust: one plain-English intent in, a typed mission state streamed out over SSE.",
    proof: ["planner, agents and governor", "output in the shape you declare", "OpenAI, Claude or a local model", "one self-hosted container"],
    stack: ["Rust", "SSE", "TypeScript client", "Docker"],
    body:
      "OpalZero does the AI-engineering work for an app that just wants an answer. You send one plain-English intent, and optionally the exact shape of the data you want back. A planner writes the prompts, agents call tools from a built-in registry (web search, code, files, APIs), and a governor scores every result and re-runs the gaps. Switching between OpenAI, Claude and a local model is one environment variable. It ships as a single self-hosted container, and the TypeScript client on npm takes five lines.",
    links: [gh("opal-zero"), { label: "Site", href: "https://albertobarnabo.com/opal-zero/" }],
    lang: "Rust",
    github: "albertobarnabo/opal-zero",
    logo: { src: "/work/opal-zero.svg", fit: "contain" },
  },
  {
    slug: "tokentropy",
    area: "agents",
    tag: "LLM uncertainty",
    title: "tokentropy",
    kicker: "Claim-level uncertainty scores for streaming LLM output, from top-k log-probabilities alone. No second model.",
    proof: ["a score for every sentence, live", "top-k log-probabilities only", "two signals: shape and coverage", "no second model, no extra call"],
    stack: ["Python", "OpenAI API", "logprobs"],
    body:
      "tokentropy wraps a streaming OpenAI call and yields a (claim, score) pair for each sentence while the model is still writing. It needs only the top-k log-probabilities the API already returns: no hidden states, no second model, no extra round trip and no reference text. Each token gives two independent signals. Shape is the entropy of the options the model considered; coverage is the probability mass that fell outside them.",
    links: [gh("tokentropy")],
    lang: "Python",
    cover: { src: "/work/tokentropy-dark.svg", alt: "Box plots of per-claim uncertainty scores for known, obscure, precise and fabricated claims", aspect: "860/460" },
    github: "albertobarnabo/tokentropy",
  },
  {
    slug: "tare",
    area: "agents",
    tag: "Agent tooling · CLI",
    title: "tare",
    kicker: "Wraps a noisy command and returns the lines that matter, so agents stop re-running commands.",
    metric: { value: "5,035 → 18", label: "lines shown for the demo build" },
    proof: ["distill, recall, diff", "the exit code passes through", "zero dependencies", "deterministic and offline"],
    stack: ["Python", "standard library", "CLI"],
    body:
      "An agent running a test suite needs about 20 lines and gets 14,000: progress bars, dependency spam, passing tests. Its harness truncates the output, often cutting exactly the part that mattered, so it runs the command again. tare wraps any command and does three things. It distills failures, folded stack traces and deduplicated log spam into a short report. It keeps the full cleaned log on disk by run id, so more context is a local query rather than a re-run. And it fingerprints every failure, so the next run says what is new, what is fixed and what is still broken.",
    links: [gh("tare")],
    lang: "Python",
    visual: "terminal",
    github: "albertobarnabo/tare",
  },

  // ── Document AI
  {
    slug: "professor",
    area: "agents",
    tag: "Claude skill · explanation design",
    title: "professor",
    kicker: "A Claude skill that designs an explanation before anything gets produced.",
    metric: { value: "11", label: "evidence-tagged gates reject weak scripts" },
    proof: ["base → vary → name, one causal spine", "every rule sourced, with effect sizes", "first on all 3 lenses in a small blind test", "output works for slides, chalk or animation"],
    stack: ["Claude Code", "agent skills", "learning science"],
    body:
      "Most explanations fail in known ways: they show only the correct idea, they leave the learner passive, and they open with the abstraction. professor makes Claude design the explanation first, as one causal chain of small beats: start from the smallest concrete case, vary one thing at a time, and attach the name only at the end. Wrong ideas are staged and shown to fail, and the viewer is asked to commit to an answer at least twice. Eleven gates, each backed by a cited study, reject scripts that break the rules. In a small blind test on teaching gradient descent, the designed explanation ranked first on all three lenses, and the README states the caveats plainly.",
    links: [gh("professor")],
    lang: "Python",
    cover: { src: "/work/professor.jpg", alt: "An old professor in a study full of books", aspect: "1/1" },
    github: "albertobarnabo/professor",
  },
  {
    slug: "manim-craft",
    area: "agents",
    tag: "Claude skill · animation",
    title: "manim-craft",
    kicker: "A Claude skill that makes LLM-generated Manim animations worth watching.",
    metric: { value: "0 → 10", label: "morph transitions, without vs with the skill" },
    proof: ["render, then read your own frames", "14 render-verified failure modes", "exemplars from 3Blue1Brown’s own scenes", "blind A/B: better craft, same teaching"],
    stack: ["Claude Code", "Manim CE", "Python", "ffmpeg"],
    body:
      "LLM-generated Manim renders fine and watches dead: everything fades in and out, the camera never moves, and the model never looks at its own frames. manim-craft gives Claude a loop (storyboard, render stills, read the frames, animate, lint), a set of named camera and transition moves, fourteen render-verified failure modes and Grant Sanderson’s scenes annotated beat by beat. In a blind A/B every mechanical measure moved, with morph transitions going from 0 to 10 and camera moves from 0 to 5, but the judge saw no real gain in teaching. That null result is why professor exists: the bottleneck was deciding what to show.",
    links: [gh("manim-craft")],
    lang: "Python",
    cover: { src: "/work/manim-craft.png", alt: "A Manim keyframe: a 3D surface under a moving camera", aspect: "854/480" },
    github: "albertobarnabo/manim-craft",
  },
  {
    slug: "bibliotech",
    area: "agents",
    tag: "Agent memory",
    title: "bibliotech",
    kicker: "Dated decision records for Claude, so decisions survive across sessions instead of being re-made.",
    proof: ["one shelf per domain", "each record: verdict, evidence and date", "CLI: status, open, traps, stale, lint", "your shelves stay local, never committed"],
    stack: ["Python", "Claude Code", "CLI"],
    body:
      "When an agent doesn’t know what to do, it should not guess and it should not re-derive: it should look up what was decided before. bibliotech is a library of decision records for Claude. Each shelf holds one domain, and every record carries a verdict, the evidence behind it and a date, because verdicts age. A small command-line tool answers what an agent needs before acting: is this settled, what is still open, what would void the work, and what needs re-checking after 90 days. The tool answers in Italian; it is a biblioteca, after all.",
    links: [gh("bibliotech")],
    lang: "Python",
    cover: { src: "/work/bibliotech.jpg", alt: "A grand library hall", aspect: "1400/781" },
    github: "albertobarnabo/bibliotech",
  },
  { ...pick("burocrazia"), area: "documents", tag: "Document AI · evaluation", metric: metricOf("burocrazia"), lang: "Python", visual: "leaderboard" },
  { ...pick("receipts"), area: "documents", tag: "Document AI · synthetic data", metric: metricOf("receipts"), lang: "Python", visual: "receipts" },
  {
    slug: "ocr-sota",
    area: "documents",
    tag: "OCR · survey",
    title: "ocr-sota",
    kicker: "A ranked index of open-source OCR engines, document parsers and vision-language models, refreshed from the GitHub API.",
    proof: ["18 projects in 3 categories", "stars and last commit from the GitHub API", "one YAML file as the source"],
    stack: ["Python", "GitHub API", "YAML"],
    body:
      "New OCR projects ship all the time. ocr-sota tracks them in a single YAML file and generates its tables from the GitHub API, so stars, last-commit dates and licences are never edited by hand. Projects are grouped into engines and toolkits, document and layout parsers, and vision-language OCR, ranked by stars within each group, and the last-commit column shows which ones are still maintained. Adding a project takes one YAML entry and a pull request.",
    links: [gh("ocr-sota")],
    lang: "Python",
    cover: { src: "/work/ocr-sota.jpg", alt: "A desk with books, a manuscript and a magnifying glass", aspect: "1400/781" },
    github: "albertobarnabo/ocr-sota",
  },

  // ── Apps & simulations
  {
    slug: "intervous",
    area: "apps",
    tag: "Full-stack product",
    title: "InterVous",
    kicker: "A job-application tracker that tells you what to do next.",
    proof: ["a ranked “do this now” list", "Wilson intervals on every rate", "⌘K command palette", "API keys never reach the browser"],
    stack: ["TypeScript", "Next.js", "React 19", "Supabase"],
    body:
      "Every application keeps the exact CV and job post it went with, plus a timeline of replies, interviews and silences. The home screen reads the whole pipeline and ranks the few things worth doing today. Paste a posting’s link and it reads the company, role, location, pay and closing date from the page’s structured data, behind an SSRF guard and without an AI model. Response and interview rates come with Wilson confidence intervals and sample-size floors, so three applications never pass for a percentage. Supabase with row-level security; API keys are read only on the server.",
    links: [{ label: "Live", href: "https://albertobarnabo.com/intervous" }, gh("InterVous")],
    lang: "TypeScript",
    github: "albertobarnabo/InterVous",
    logo: { src: "/work/intervous.svg", fit: "contain" },
  },
  {
    slug: "menugen",
    area: "apps",
    tag: "Generative AI · web app",
    title: "MenuGen",
    kicker: "A menu spreadsheet in, a ZIP of AI food photos out, one image per dish.",
    metric: { value: "$0.03", label: "per dish photo with the default model" },
    proof: ["CSV, TSV or Excel in; ZIP and manifest out", "FLUX.2, GPT Image 2 and Gemini, your own keys", "about $3 for a 100-dish menu", "cost shown before you generate"],
    stack: ["TypeScript", "Next.js", "FLUX.2", "GPT Image 2", "Gemini"],
    body:
      "Menus without photos sell worse, and photographing every dish is slow and expensive. MenuGen started as an internal tool that made placeholder photos for newly onboarded restaurants until their real ones arrived. Upload a CSV or Excel menu, pick a model, and download a ZIP of consistently styled, correctly named images with a manifest for traceability. It calls Black Forest Labs, OpenAI and Google directly with your own keys, shows the total before you generate, and lets you review, regenerate with an edited prompt and retry failures. A free mock model lets anyone try the whole flow without a key.",
    links: [gh("MenuGen")],
    lang: "TypeScript",
    cover: { src: "/work/menugen.png", alt: "MenuGen’s compose screen", aspect: "1400/1069" },
    github: "albertobarnabo/MenuGen",
  },
  {
    slug: "orbis",
    area: "apps",
    tag: "Native app · macOS and iPhone",
    title: "orbis",
    kicker: "A native globe for the countries you’ve lived in, visited and passed through.",
    proof: ["one SwiftUI and SceneKit codebase, two apps", "borders from Natural Earth, 197 countries", "39 badges and survey-based comparisons", "free and open source, no subscription"],
    stack: ["Swift", "SwiftUI", "SceneKit", "CoreGraphics", "Natural Earth"],
    body:
      "Apps like this exist on the App Store, but they want a subscription, so I built a free one and open-sourced it. Drag to spin the globe, pinch to zoom, and click a country to mark it as lived in, visited, passed through or on the wishlist. Borders are painted from Natural Earth data into a texture, and when you zoom in only the visible patch is repainted at full resolution, so the globe stays sharp without a giant image. Clicks are tested against the real country shapes. Your count is placed against real survey data, such as Pew’s 24-country travel figures, and 39 badges mark the milestones.",
    links: [gh("orbis")],
    lang: "Swift",
    cover: { src: "/work/orbis.jpg", alt: "orbis: a globe showing visited countries", aspect: "1600/1025" },
    github: "albertobarnabo/orbis",
  },
  {
    slug: "limn",
    area: "apps",
    tag: "Python library · charts",
    title: "limn",
    kicker: "Zero-dependency Python charts that accept the CSV finance actually exported.",
    metric: { value: "0", label: "dependencies: no numpy, no pandas" },
    proof: ["reads $, %, 1.234,56, (1,240), 3.2M and N/A", "ticks from the Extended Wilkinson algorithm", "colour-blind-safe palette and a real dark mode", "measures every label, so nothing clips"],
    stack: ["Python", "SVG", "standard library"],
    body:
      "Every major plotting library expects clean, typed columns. limn starts from the file you actually have: currency symbols, three styles of thousands separator, accounting negatives, percent columns, a dozen spellings of missing and dates in mixed formats, decided per column from the evidence. Values that still don’t parse become gaps and a one-line note, never an exception. The output is publication-grade SVG, with ticks from the Extended Wilkinson algorithm, time axes in real calendar units, a colour-blind-safe palette with a designed dark mode, and labels measured before they are placed.",
    links: [gh("limn")],
    lang: "Python",
    cover: { src: "/work/limn.svg", alt: "A stacked area chart rendered by limn, dark theme", aspect: "680/400" },
    github: "albertobarnabo/limn",
  },
  {
    slug: "italian-bankruptcy-forecast",
    area: "apps",
    tag: "Data visualisation",
    title: "Italian Bankruptcy Forecast",
    kicker: "Italy from 2025 to 2050, one dot per thousand people, animated from Eurostat, Istat and INPS data.",
    proof: ["one dot per 1,000 people", "Eurostat, Istat and INPS data", "runs in the browser, no server", "a stylised model, not a forecast"],
    stack: ["JavaScript", "Hugging Face Spaces", "open data"],
    body:
      "Every dot is a thousand Italians at their real age: workers on the left, pensioners in the middle, everyone else on the right. As the years pass, people who reach pension age move across, the dead fade out at the top and births appear at the bottom. Money is held fixed on purpose: today’s average pension and wage in 2025 euros, with the retirement age rising to 69 by 2050 as the law already provides. Only the head count changes, and the gap that contributions don’t cover grows from €30 billion to €116 billion a year. It is the watchable face of a larger agent-based simulation of Italy’s public finances.",
    links: [{ label: "Demo", href: "https://huggingface.co/spaces/albertobarnabo/italian-bankruptcy-forecast" }],
    lang: "JavaScript",
    cover: { src: "/work/bankruptcy.jpg", alt: "Italy in 2025 as three columns of dots: workers, pensioners and everyone else", aspect: "1600/1143" },
  },
  {
    slug: "plasmodio",
    area: "apps",
    tag: "Agent-based simulation",
    title: "plasmodio",
    kicker: "A million-agent slime mould redraws Italy’s map, in the browser.",
    proof: ["up to 2 million agents on the GPU", "real coastline, towns and railways", "3 textures and 5 shaders", "no dependencies, no server"],
    stack: ["JavaScript", "WebGL", "GLSL", "OpenStreetMap"],
    body:
      "In 2010 a slime mould grown on a map of Japan rebuilt a network as efficient as the Tokyo rail system. plasmodio repeats the experiment for Italy: up to two million single-cell agents use real towns as food and the real coastline as a wall, and grow a transport network as you watch. Then you overlay Italy’s high-speed rail or the Roman roads and compare. The mould finds the Turin–Milan–Venice axis and the Bologna–Florence–Rome–Naples spine on its own. Everything runs on the graphics card.",
    links: [gh("plasmodio"), { label: "Demo", href: "https://huggingface.co/spaces/albertobarnabo/plasmodio" }],
    lang: "JavaScript",
    cover: { src: "/work/plasmodio.png", alt: "plasmodio: a slime-mould network spreading across the map of Italy", aspect: "1600/1099" },
    github: "albertobarnabo/plasmodio",
  },
];

export const projectsIn = (a: Area) => PROJECTS.filter((p) => p.area === a);
/** Shown on the home page: one project from each of the three areas a recruiter asks about first. */
export const SELECTED = ["product-search", "fiduciary", "lazy-cat"];

/**
 * The current role as the home page shows it. Everything here restates the public TIMELINE note
 * in site.ts, split into what a recruiter scans for; nothing comes from inside the job.
 */
export const NOW = {
  when: "2025 — now",
  title: "Applied AI Engineer",
  org: "European Central Bank",
  city: "Frankfurt",
  team: "Internal AI team",
  summary:
    "I take LLM pipelines and agentic applications from proof of concept to production as containerised services on cloud infrastructure, and explain and defend the technical choices to the business teams that use them.",
  caps: [
    { icon: "zap", label: "LLM pipelines, prototype to production" },
    { icon: "branch", label: "Agentic applications" },
    { icon: "file", label: "Document understanding" },
    { icon: "search", label: "Retrieval and search over large collections" },
    { icon: "target", label: "Evaluation sets and benchmarks" },
    { icon: "gauge", label: "Cost, latency, errors and retries" },
  ],
} as const;

/** Where the degrees happened, and where they led. Distances are great-circle, city centre to city centre. */
export const ROUTE: {
  city: string;
  country: string;
  flag: FlagCode;
  when: string;
  km?: number;
  now?: boolean;
  items: { kind: "degree" | "job"; title: string; org: string; when: string; tag?: string }[];
}[] = [
  {
    city: "Milano",
    country: "Italy",
    flag: "it",
    when: "2017 – 2022",
    items: [
      { kind: "degree", title: "B.Sc. Computer Science & Engineering", org: "Politecnico di Milano", when: "2017 – 2021" },
      { kind: "degree", title: "M.Sc. Computer Science & Engineering", org: "Politecnico di Milano", when: "2021 – 2022", tag: "Double degree · year 1" },
    ],
  },
  {
    city: "Xi’an",
    country: "China",
    flag: "cn",
    when: "2022 – 2024",
    km: 8039,
    items: [
      { kind: "degree", title: "M.Sc. Computer Science & Engineering", org: "Xi’an Jiaotong University", when: "2022 – 2024", tag: "Double degree · years 2–3" },
    ],
  },
  {
    city: "Frankfurt",
    country: "Germany",
    flag: "de",
    when: "2025 — now",
    km: 7807,
    now: true,
    items: [{ kind: "job", title: "Applied AI Engineer", org: "European Central Bank", when: "2025 —", tag: "Current role" }],
  },
];

/** Link text for the Italian card, which has two Hugging Face links and one MTEB link. */
export const LINK_TEXT: Record<string, string> = {
  "https://huggingface.co/albertobarnabo/bge-m3-italian": "Embedder",
  "https://huggingface.co/albertobarnabo/bge-reranker-v2-m3-italian": "Reranker",
  [MTEB_MODEL_PR]: "MTEB",
};

// Numbers for the project visuals, copied from the model cards.
export const ITALIAN_RESULTS = [
  { label: "Short passages", sub: "mMARCO-it · hybrid", base: 0.752, ours: 0.783 },
  { label: "Long documents", sub: "MLDR-it · hybrid", base: 0.693, ours: 0.748 },
  { label: "Search + rerank", sub: "2,000 queries", base: 0.821, ours: 0.83 },
];
export const LAZY_CAT_TOKENS = { without: 88655, with: 4762 };

/**
 * Merged upstream into embeddings-benchmark/mteb and embeddings-benchmark/results, in merge order.
 * Dates, added lines and files from the GitHub API on 16 Dec 2026; merged PRs don't change.
 */
export type Upstream = { repo: "mteb" | "results"; n: number; what: string; merged: string; add: number; files: number };
export const UPSTREAM: Upstream[] = [
  { repo: "mteb", n: 5464, what: "Added JuriFindIT: Italian law, 895 questions by legal professionals", merged: "2026-09-16", add: 189, files: 4 },
  { repo: "results", n: 719, what: "JuriFindIT results for 9 models", merged: "2026-09-16", add: 1735, files: 18 },
  { repo: "results", n: 720, what: "Reference-model results for the Italian tasks", merged: "2026-09-18", add: 4779, files: 26 },
  { repo: "mteb", n: 5488, what: "Registered bge-m3-italian as an MTEB model", merged: "2026-09-20", add: 29, files: 1 },
  { repo: "results", n: 722, what: "Results for bge-m3-italian on 26 Italian tasks", merged: "2026-09-21", add: 5853, files: 28 },
];
export const upstreamHref = (u: Upstream) => `https://github.com/embeddings-benchmark/${u.repo}/pull/${u.n}`;
/** MTEB's GitHub stars on 16 Dec 2026, used when the API is unavailable. */
export const MTEB_STARS = 3545;

/** Hub artifacts that no project lists in its own `hf`, and where they came from. */
export const HUB_FROM: Record<string, string> = {
  "datasets/albertobarnabo/esci-product-search-pairs": "product-search",
  "datasets/albertobarnabo/prompted_tabfact": "thesis",
};

/** Everything on the Hub, including the reranker published after the site.ts snapshot. */
export const HUB: Artifact[] = [
  ...ARTIFACTS,
  { id: "models/albertobarnabo/bge-reranker-v2-m3-italian", name: "bge-reranker-v2-m3-italian", kind: "model", task: "Italian reranking · cross-encoder", base: "bge-reranker-v2-m3, 568M", downloads: 640 },
];

/** Stars as of 15 Dec 2026, used when the GitHub API is unavailable. */
export const STARS_SNAPSHOT: Record<string, number> = {
  "albertobarnabo/lazy-cat": 50,
  "albertobarnabo/opal-zero": 7,
  "albertobarnabo/product-search-embeddings": 3,
  "albertobarnabo/ocr-sota": 3,
  "albertobarnabo/fiduciary": 2,
  "albertobarnabo/tokentropy": 2,
  "albertobarnabo/backprop-from-scratch": 2,
  "albertobarnabo/bibliotech": 2,
  "albertobarnabo/professor": 1,
};

/** One request for every public repo's stars; ISR caches it for a day. */
export async function getAllStars(): Promise<Record<string, number>> {
  try {
    const r = await fetch("https://api.github.com/users/albertobarnabo/repos?per_page=100", {
      next: { revalidate: 86400 },
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!r.ok) throw new Error(String(r.status));
    const rows = (await r.json()) as { full_name: string; stargazers_count: number }[];
    return Object.fromEntries(rows.map((x) => [x.full_name, x.stargazers_count]));
  } catch {
    return STARS_SNAPSHOT;
  }
}
