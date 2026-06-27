import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Database,
  Download,
  FlaskConical,
  Leaf,
  Network,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import vietnameseGinsengHero from '../assets/vietnamese-ginseng-hero.png';

const stats = [
  { value: '11,400+', label: 'Documented compounds', accent: 'text-electric-blue' },
  { value: '1,850+', label: 'Regional species records', accent: 'text-ginseng-leaf-dark' },
  { value: '2,100+', label: 'Scientific publications', accent: 'text-primary' },
  { value: 'Open', label: 'Research-first access', accent: 'text-ginseng-gold' },
];

const researchPaths = [
  {
    title: 'Explore compounds',
    description: 'Search structures, identifiers, molecular properties, and linked evidence.',
    to: '/browse',
    icon: Search,
    meta: 'Database',
    color: 'bg-sky-50 text-electric-blue',
  },
  {
    title: 'Predict ADMET',
    description: 'Review physicochemical, absorption, toxicity, and drug-likeness signals.',
    to: '/admet',
    icon: Brain,
    meta: 'Prediction',
    color: 'bg-emerald-50 text-ginseng-leaf-dark',
  },
  {
    title: 'Map target networks',
    description: 'Connect compounds, genes, proteins, and enriched biological pathways.',
    to: '/network-pharmacology',
    icon: Network,
    meta: 'Systems view',
    color: 'bg-amber-50 text-ginseng-gold',
  },
];

export default function Home() {
  return (
    <div className="page-shell pb-8">
      <section className="relative overflow-hidden rounded-[1.75rem] border border-primary/10 bg-deep-forest px-5 py-8 text-white shadow-[0_28px_80px_rgba(11,45,38,0.18)] sm:px-8 sm:py-11 lg:px-12 lg:py-14">
        <div className="absolute inset-0 opacity-45 [background-image:radial-gradient(circle_at_15%_20%,rgba(63,155,101,.34),transparent_26rem),radial-gradient(circle_at_90%_10%,rgba(25,118,168,.28),transparent_24rem)]" />
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
        <div className="absolute -right-8 -top-8 h-52 w-52 rounded-full border border-white/10" />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-[11px] font-semibold text-emerald-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-ginseng-leaf" />
              Vietnamese ginseng, organized for modern discovery
            </div>

            <h1 className="max-w-3xl text-4xl font-black leading-[1.02] tracking-[-0.045em] text-white sm:text-5xl lg:text-[4rem]">
              From an endemic root to a{' '}
              <span className="text-ginseng-leaf">connected research platform.</span>
            </h1>

            <p className="mt-6 max-w-2xl text-sm leading-7 text-white/72 sm:text-base">
              VGN brings together ethnobotanical knowledge, molecular structures, predictive
              pharmacology, and target networks for <em>Panax vietnamensis</em>.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/browse"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-primary shadow-lg transition-all hover:-translate-y-0.5 hover:bg-mist"
              >
                Explore the database
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/background"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/6 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-white/12"
              >
                <BookOpen className="h-4 w-4" />
                Read the project story
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-medium text-white/60">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-ginseng-leaf" />
                Curated scientific records
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-sky-300" />
                Open research access
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute inset-8 rounded-full bg-ginseng-leaf/20 blur-3xl" />
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/8 p-3 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between px-2 pb-3">
                <div>
                  <p className="mt-1 text-sm font-bold text-white">Panax vietnamensis in habitat</p>
                </div>
              </div>

              <img
                src={vietnameseGinsengHero}
                alt="Vietnamese ginseng plant growing in its natural forest habitat"
                className="aspect-[512/342] w-full rounded-xl border border-white/8 object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Database statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="surface-panel px-4 py-5 sm:px-5">
            <p className={`text-2xl font-black tracking-tight sm:text-3xl ${stat.accent}`}>{stat.value}</p>
            <p className="mt-1 text-xs font-semibold leading-5 text-muted-data sm:text-sm">{stat.label}</p>
          </div>
        ))}
      </section>

      <section>
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="eyebrow">
              <FlaskConical className="h-3.5 w-3.5" />
              Start with a research question
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">
              One platform, three ways into the evidence
            </h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-muted-data">
            Move from discovery to prediction and systems-level interpretation without losing context.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {researchPaths.map(({ title, description, to, icon: Icon, meta, color }) => (
            <Link
              key={title}
              to={to}
              className="surface-panel interactive-panel group flex min-h-64 flex-col p-6"
            >
              <div className="flex items-start justify-between">
                <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-data">
                  {meta}
                </span>
              </div>
              <h3 className="mt-8 text-xl font-extrabold tracking-tight text-primary">{title}</h3>
              <p className="mt-3 flex-1 text-sm leading-6 text-muted-data">{description}</p>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-secondary">
                Open workspace
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="surface-panel overflow-hidden">
        <div className="grid lg:grid-cols-[0.82fr_1.18fr]">
          <div className="relative min-h-72 overflow-hidden bg-mist p-7 sm:p-9">
            <div className="absolute -bottom-24 -right-20 h-64 w-64 rounded-full border-[42px] border-ginseng-leaf/10" />
            <span className="eyebrow">
              <Leaf className="h-3.5 w-3.5" />
              Panax vietnamensis
            </span>
            <h2 className="mt-4 max-w-md text-3xl font-black leading-tight tracking-[-0.04em] text-primary">
              A rare phytochemical profile, made easier to investigate.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-7 text-slate-text/70">
              Vietnamese ginseng is distinguished by its abundance of ocotillol-type saponins,
              particularly Majonoside R2—a useful biomarker and a compelling subject for
              neuroprotective and stress-response research.
            </p>
          </div>

          <div className="grid gap-px bg-primary/8 sm:grid-cols-2">
            {[
              [Database, 'Curated records', 'Standardized identifiers and linked molecular evidence.'],
              [Brain, 'Predictive context', 'ADMET signals presented alongside source and model status.'],
              [Network, 'Biological networks', 'Gene, protein, pathway, and enrichment relationships.'],
              [Download, 'Reusable datasets', 'Research-ready exports with a clear citation path.'],
            ].map(([Icon, title, description]) => (
              <div key={title} className="bg-white p-6 sm:p-7">
                <Icon className="h-5 w-5 text-ginseng-leaf-dark" />
                <h3 className="mt-4 text-sm font-extrabold text-primary">{title}</h3>
                <p className="mt-2 text-xs leading-6 text-muted-data">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
