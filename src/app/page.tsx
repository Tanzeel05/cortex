import Link from "next/link";
import { BrainCircuit, Sparkles, Quote, ShieldCheck, FileSearch, ArrowRight, GitBranch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const FEATURES = [
  {
    icon: FileSearch,
    title: "Chat with your documents",
    description:
      "Upload PDFs, Markdown, or text files and ask questions in plain English. Cortex retrieves the exact passages that answer your question.",
  },
  {
    icon: Quote,
    title: "Real citations, not guesses",
    description:
      "Every answer links back to the source document and passage. Click a citation to see the exact excerpt it came from.",
  },
  {
    icon: Sparkles,
    title: "Streaming AI answers",
    description:
      "Responses stream token-by-token using OpenAI, with a deterministic TF-IDF fallback so the app works fully without any API key.",
  },
  {
    icon: ShieldCheck,
    title: "Private by design",
    description:
      "Every retrieval query is scoped to your account at the database layer. One user's documents can never surface in another's answers.",
  },
];

const STACK = [
  "Next.js 16",
  "React 19",
  "TypeScript",
  "Prisma + pgvector",
  "OpenAI",
  "Auth.js",
  "Tailwind CSS",
  "Vitest",
  "Playwright",
  "Docker",
];

export default function LandingPage() {
  return (
    <main className="flex-1 bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2 text-lg font-semibold">
          <BrainCircuit className="h-5 w-5 text-primary" /> Cortex
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" asChild>
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">Get started free</Link>
          </Button>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-6 pb-16 pt-12 text-center sm:pt-20">
        <div className="mx-auto mb-6 flex w-fit items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary" /> AI-native document intelligence
        </div>
        <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
          Your documents, <span className="text-primary">answering back</span>.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-balance text-lg text-muted-foreground">
          Cortex turns a folder of PDFs and notes into something you can actually talk to. Upload, ask a question in
          plain English, and get an answer with the exact source cited, line by line.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button size="lg" asChild>
            <Link href="/signup">
              Start for free <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <a href="https://github.com" target="_blank" rel="noreferrer">
              <GitBranch className="h-4 w-4" /> View source
            </a>
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <Card key={feature.title}>
              <CardContent className="pt-6">
                <feature.icon className="mb-3 h-6 w-6 text-primary" />
                <h3 className="mb-1.5 font-semibold">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-t border-border bg-muted/40 py-14">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <p className="mb-5 text-sm font-medium uppercase tracking-wide text-muted-foreground">Built with a modern, production-grade stack</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {STACK.map((tech) => (
              <span key={tech} className="rounded-full border border-border bg-background px-3 py-1 text-sm">
                {tech}
              </span>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-6 py-8 text-center text-sm text-muted-foreground">
        Built as a demonstration full-stack project — Cortex © 2026
      </footer>
    </main>
  );
}
