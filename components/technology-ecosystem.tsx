"use client";

type Brand = {
  name: string;
  slug: string;
  href: string;
};

const technologyGroups: { title: string; brands: Brand[] }[] = [
  {
    title: "Code & collaboration",
    brands: [
      { name: "GitHub", slug: "github", href: "https://github.com/" },
      { name: "GitLab", slug: "gitlab", href: "https://about.gitlab.com/" },
      { name: "Bitbucket", slug: "bitbucket", href: "https://bitbucket.org/" },
      { name: "Visual Studio Code", slug: "visualstudiocode", href: "https://code.visualstudio.com/" },
    ],
  },
  {
    title: "Cloud & infrastructure",
    brands: [
      { name: "Vercel", slug: "vercel", href: "https://vercel.com/" },
      { name: "Cloudflare", slug: "cloudflare", href: "https://www.cloudflare.com/" },
      { name: "Docker", slug: "docker", href: "https://www.docker.com/" },
      { name: "Kubernetes", slug: "kubernetes", href: "https://kubernetes.io/" },
      { name: "Terraform", slug: "terraform", href: "https://www.terraform.io/" },
      { name: "Google Cloud", slug: "googlecloud", href: "https://cloud.google.com/" },
      { name: "AWS", slug: "amazonaws", href: "https://aws.amazon.com/" },
    ],
  },
  {
    title: "IA & modèles",
    brands: [
      { name: "Hugging Face", slug: "huggingface", href: "https://huggingface.co/" },
      { name: "OpenAI", slug: "openai", href: "https://openai.com/" },
      { name: "Google Gemini", slug: "googlegemini", href: "https://gemini.google.com/" },
      { name: "Anthropic", slug: "anthropic", href: "https://www.anthropic.com/" },
    ],
  },
  {
    title: "Frameworks & données",
    brands: [
      { name: "Next.js", slug: "nextdotjs", href: "https://nextjs.org/" },
      { name: "React", slug: "react", href: "https://react.dev/" },
      { name: "TypeScript", slug: "typescript", href: "https://www.typescriptlang.org/" },
      { name: "Python", slug: "python", href: "https://www.python.org/" },
      { name: "Rust", slug: "rust", href: "https://www.rust-lang.org/" },
      { name: "Go", slug: "go", href: "https://go.dev/" },
      { name: "Supabase", slug: "supabase", href: "https://supabase.com/" },
      { name: "PostgreSQL", slug: "postgresql", href: "https://www.postgresql.org/" },
      { name: "Redis", slug: "redis", href: "https://redis.io/" },
    ],
  },
];

const guineanEcosystem = [
  {
    name: "Holberton School Guinée",
    category: "Formation en ingénierie logicielle",
    href: "https://guinee.holbertonschool.com/",
    mark: "H",
  },
  {
    name: "DjallaTech",
    category: "Services et ingénierie numérique",
    href: "https://djallatech.com/",
    mark: "D",
  },
  {
    name: "Vala Digitech",
    category: "Technologies et fabrication numérique",
    href: "https://valadigitech.com/",
    mark: "V",
  },
  {
    name: "Dronix Guinée",
    category: "Drones et technologies",
    href: "https://valadigitech.com/",
    mark: "DX",
  },
  {
    name: "Afric Innovation",
    category: "Innovation et ingénierie numérique",
    href: "https://afrinov.tech/",
    mark: "AI",
  },
  {
    name: "Smartcore Guinée",
    category: "Transformation numérique",
    href: "https://smartcoreguinee.com/",
    mark: "S",
  },
];

export default function TechnologyEcosystem() {
  return (
    <section
      id="technology-ecosystem"
      className="cx-container cx-section"
      aria-labelledby="cx-technology-heading"
    >
      <div className="cx-section-head">
        <p className="cx-strip-label">L’écosystème de développement</p>
        <h2 id="cx-technology-heading">Les outils qui font avancer le logiciel.</h2>
        <p className="cx-section-sub">
          Un panorama des technologies, plateformes et communautés qui inspirent
          l’environnement de travail Cortex. La présence d’un logo ne signifie
          pas nécessairement qu’une intégration ou un partenariat est actif.
        </p>
      </div>

      <div className="mt-8 space-y-8">
        {technologyGroups.map((group) => (
          <div key={group.title}>
            <h3 className="mb-3 text-sm font-semibold tracking-wide text-neutral-500">
              {group.title}
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {group.brands.map((brand) => (
                <a
                  key={brand.name}
                  href={brand.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex min-h-20 items-center gap-3 rounded-xl border border-neutral-200/80 bg-white/70 px-4 py-4 transition hover:-translate-y-0.5 hover:border-neutral-400 hover:shadow-sm dark:border-neutral-800 dark:bg-neutral-950/40 dark:hover:border-neutral-600"
                  aria-label={`${brand.name} — site officiel`}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center">
                    <img
                      src={`https://cdn.simpleicons.org/${brand.slug}`}
                      alt=""
                      loading="lazy"
                      className="max-h-8 max-w-8 object-contain opacity-80 transition group-hover:opacity-100 dark:opacity-90"
                    />
                  </span>
                  <span className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                    {brand.name}
                  </span>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-16 border-t border-neutral-200 pt-10 dark:border-neutral-800">
        <div className="mb-6 max-w-2xl">
          <p className="cx-strip-label">Depuis la Guinée</p>
          <h3 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950 dark:text-white">
            Les acteurs de l’écosystème technologique guinéen.
          </h3>
          <p className="mt-3 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
            Écoles, entreprises et structures d’innovation à découvrir. Les
            marques sont présentées à titre informatif, sans suggérer de
            partenariat avec Cortex.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {guineanEcosystem.map((organization) => (
            <a
              key={organization.name}
              href={organization.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-4 rounded-xl border border-neutral-200/80 bg-white/70 p-4 transition hover:-translate-y-0.5 hover:border-neutral-400 hover:shadow-sm dark:border-neutral-800 dark:bg-neutral-950/40 dark:hover:border-neutral-600"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-sm font-bold tracking-tight text-neutral-800 dark:bg-neutral-800 dark:text-neutral-100">
                {organization.mark}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-neutral-900 dark:text-white">
                  {organization.name}
                </span>
                <span className="mt-1 block text-xs text-neutral-500 dark:text-neutral-400">
                  {organization.category}
                </span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
