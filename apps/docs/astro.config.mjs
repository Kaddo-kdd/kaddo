import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'
import mermaid from 'astro-mermaid'

export default defineConfig({
  site: 'https://kaddo.org',
  vite: {
    ssr: {
      // WI-126: postcss (the only nanoid dependent) does
      // `require('nanoid/non-secure')`, whose ESM build exports only named
      // members (no `default`). Left external, the SSR page bundle interops it
      // as a default import, so Node's dynamic import of each route entry throws
      // "does not provide an export named 'default'" and aborts static-route
      // generation. Bundling nanoid into the SSR output resolves its real
      // (named) exports and fixes the build.
      noExternal: ['nanoid'],
    },
  },
  integrations: [
    mermaid({
      theme: 'dark',
      autoTheme: true,
    }),
    starlight({
      title: 'Kaddo',
      description: 'Observable knowledge for evolving software with humans and AI.',
      logo: {
        src: './src/assets/logo-full-white.png',
        alt: 'Kaddo',
        replacesTitle: true,
      },
      favicon: '/favicon.png',
      customCss: ['./src/styles/brand.css', './src/styles/landing.css'],
      head: [
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        },
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: true },
        },
        {
          tag: 'link',
          attrs: {
            rel: 'stylesheet',
            href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@600;700;800&display=swap',
          },
        },
        {
          tag: 'script',
          attrs: { src: '/mermaid-zoom.js', defer: true },
        },
        // Author/creator attribution for SEO + semantic indexing.
        {
          tag: 'meta',
          attrs: { name: 'author', content: 'Julian Dario Luna Patiño' },
        },
        {
          tag: 'meta',
          attrs: { property: 'article:author', content: 'Julian Dario Luna Patiño' },
        },
        {
          tag: 'script',
          attrs: { type: 'application/ld+json' },
          content: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Person',
            name: 'Julian Dario Luna Patiño',
            url: 'https://kaddo.org/about/',
            jobTitle: 'Cloud Solutions Architect Lead',
            worksFor: { '@type': 'Organization', name: 'TryCatch.tv', url: 'https://trycatch.tv' },
            sameAs: [
              'https://github.com/judlup',
              'https://www.linkedin.com/in/judlup/',
              'https://github.com/Kaddo-kdd',
            ],
            knowsAbout: [
              'Knowledge Driven Development',
              'Software Architecture',
              'AI-assisted software development',
            ],
          }),
        },
      ],
      components: {
        // Head adds Google Analytics 4 (website analytics, production-only; WI-028).
        Head: './src/components/Head.astro',
        Footer: './src/components/Footer.astro',
        SocialIcons: './src/components/SocialIcons.astro',
        // The brand direction is warm and light by default. Visitors can still
        // explicitly select the dark theme from Starlight's theme picker.
        ThemeProvider: './src/components/ThemeProvider.astro',
        ThemeSelect: './src/components/ThemeSelect.astro',
      },
      social: {
        github: 'https://github.com/Kaddo-kdd/kaddo',
      },
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
        es: { label: 'Español', lang: 'es' },
      },
      sidebar: [
        {
          label: 'Start here',
          translations: { es: 'Empieza aquí' },
          items: [
            { label: 'Introduction', translations: { es: 'Introducción' }, slug: 'introduction' },
            { label: 'Getting started', translations: { es: 'Primeros pasos' }, slug: 'getting-started' },
            { label: 'Operating Moments', translations: { es: 'Momentos de operación' }, slug: 'operating-moments' },
            { label: 'Workflow', translations: { es: 'Flujo de trabajo' }, slug: 'workflow' },
            { label: 'Explore Kaddo', translations: { es: 'Explora Kaddo' }, slug: 'visual-guide' },
            { label: 'Technical diagrams', translations: { es: 'Diagramas técnicos' }, slug: 'visual-guide/diagrams' },
            { label: 'Project scope', translations: { es: 'Alcance del proyecto' }, slug: 'project-scope' },
            { label: 'Knowledge Levels', translations: { es: 'Niveles de Conocimiento' }, slug: 'knowledge-levels' },
            { label: 'Context efficiency', translations: { es: 'Eficiencia de contexto' }, slug: 'token-efficiency' },
            { label: 'Knowledge Driven Development', translations: { es: 'Knowledge Driven Development' }, slug: 'knowledge-driven-development' },
            { label: 'KDD Manifesto', translations: { es: 'Manifiesto KDD' }, slug: 'manifesto' },
            { label: 'About', translations: { es: 'Acerca de' }, slug: 'about' },
          ],
        },
        {
          label: 'Use Cases',
          translations: { es: 'Casos de uso' },
          items: [
            { label: 'New project', translations: { es: 'Proyecto nuevo' }, slug: 'use-cases/new-project' },
            { label: 'Pre-AI project', translations: { es: 'Proyecto pre-IA' }, slug: 'use-cases/pre-ai-project' },
            { label: 'Legacy project', translations: { es: 'Proyecto legacy' }, slug: 'use-cases/legacy-project' },
            { label: 'Full workflow', translations: { es: 'Flujo completo' }, slug: 'use-cases/full-workflow' },
            { label: 'Examples', translations: { es: 'Ejemplos' }, slug: 'examples' },
          ],
        },
        {
          label: 'Playbook',
          translations: { es: 'Playbook' },
          items: [
            { label: 'Concepts', translations: { es: 'Conceptos' }, slug: 'playbook/concepts' },
            { label: 'Prompt Workflow', slug: 'playbook/prompt-workflow' },
            { label: 'Work Item Traceability', translations: { es: 'Trazabilidad de Work Items' }, slug: 'playbook/work-item-traceability' },
            { label: 'Examples with Other Tools', translations: { es: 'Ejemplos con otras herramientas' }, slug: 'playbook/tool-examples' },
            { label: 'Collaboration Guide', translations: { es: 'Guía de colaboración' }, slug: 'playbook/collaboration' },
          ],
        },
        {
          label: 'Commands',
          translations: { es: 'Comandos' },
          items: [
            { label: 'Overview', translations: { es: 'Resumen' }, slug: 'commands/overview' },
            { label: 'init', slug: 'commands/init' },
            { label: 'scan', slug: 'commands/scan' },
            { label: 'bootstrap', slug: 'commands/bootstrap' },
            { label: 'context', slug: 'commands/context' },
            { label: 'understand', slug: 'commands/understand' },
            { label: 'create', slug: 'commands/create' },
            { label: 'ready', slug: 'commands/ready' },
            { label: 'guard', slug: 'commands/guard' },
            { label: 'explain', slug: 'commands/explain' },
            { label: 'audit', slug: 'commands/audit' },
            { label: 'admin', slug: 'commands/admin' },
          ],
        },
        {
          label: 'Kaddo Desktop',
          translations: { es: 'Kaddo Desktop' },
          items: [
            { label: 'Overview', translations: { es: 'Resumen' }, slug: 'desktop' },
          ],
        },
        {
          label: 'Templates',
          translations: { es: 'Plantillas' },
          items: [
            { label: 'Overview', translations: { es: 'Resumen' }, slug: 'templates/overview' },
            { label: 'Business', translations: { es: 'Negocio' }, slug: 'templates/business' },
            { label: 'Product', translations: { es: 'Producto' }, slug: 'templates/product' },
            { label: 'Tech', translations: { es: 'Tech' }, slug: 'templates/tech' },
            { label: 'Delivery', translations: { es: 'Delivery' }, slug: 'templates/delivery' },
            { label: 'Module', translations: { es: 'Módulo' }, slug: 'templates/module' },
            { label: 'Operations', translations: { es: 'Operaciones' }, slug: 'templates/operations' },
            { label: 'Legacy', translations: { es: 'Legacy' }, slug: 'templates/legacy' },
          ],
        },
        {
          // Modules = installable extensions (`kaddo add <name>`): directories, work-item types and
          // quality gates, tracked in .kaddo/config.yml as module_<name>. Source of truth:
          // packages/cli/src/modules/registry.ts. Only real modules belong here.
          label: 'Modules',
          translations: { es: 'Módulos' },
          items: [
            { label: 'Overview', translations: { es: 'Resumen' }, slug: 'modules/overview' },
            { label: 'Agent Prompt Packs', translations: { es: 'Agentes (Prompt Packs)' }, slug: 'modules/agents' },
            { label: 'Skills', translations: { es: 'Habilidades' }, slug: 'skills' },
            { label: 'Tech Decisions (ADRs)', translations: { es: 'Decisiones técnicas (ADRs)' }, slug: 'tech-decisions' },
            { label: 'Standards, security & stack', translations: { es: 'Estándares, seguridad y stack' }, slug: 'modules/global-docs' },
            { label: 'Git strategy', translations: { es: 'Estrategia de Git' }, slug: 'modules/git-strategy' },
          ],
        },
        {
          // Features and gates used by a developer during the Kaddo lifecycle — not installable modules.
          label: 'Features & gates',
          translations: { es: 'Funcionalidades y gates' },
          items: [
            { label: 'Diagrams in Knowledge (Mermaid)', translations: { es: 'Diagramas en el conocimiento (Mermaid)' }, slug: 'mermaid-knowledge' },
            { label: 'Project Resources', translations: { es: 'Project Resources' }, slug: 'project-resources' },
              { label: 'Controlled Deprecation', translations: { es: 'Deprecación controlada' }, slug: 'deprecation' },
            { label: 'Knowledge Graph Export', translations: { es: 'Exportar el grafo de conocimiento' }, slug: 'knowledge-graph-export' },
            { label: 'Knowledge Capsules', translations: { es: 'Knowledge Capsules' }, slug: 'knowledge-capsules' },
            { label: 'Initiatives', translations: { es: 'Iniciativas' }, slug: 'initiatives' },
            { label: 'Delivery Planning', translations: { es: 'Planificación de Entregas' }, slug: 'delivery-planning' },
            { label: 'Roadmap Quality', translations: { es: 'Calidad del roadmap' }, slug: 'roadmap-quality' },
            { label: 'Open Questions Gate', translations: { es: 'Preguntas abiertas' }, slug: 'open-questions' },
            { label: 'State-Aware Next Step', translations: { es: 'Siguiente paso según el estado' }, slug: 'next-step' },
            { label: 'Project Route', translations: { es: 'Ruta del Proyecto' }, slug: 'project-route' },
            { label: 'Proof of Concept mode', translations: { es: 'Modo Proof of Concept' }, slug: 'poc-mode' },
            { label: 'Installed Assets', translations: { es: 'Assets instalados' }, slug: 'installed-assets' },
            { label: 'Domain Owners', translations: { es: 'Domain Owners' }, slug: 'modules/owners' },
            { label: 'Multirepo modules', translations: { es: 'Módulos multirepo' }, slug: 'modules/multirepo' },
          ],
        },
        {
          label: 'Reports',
          translations: { es: 'Reportes' },
          items: [
            { label: 'Impact Report', translations: { es: 'Reporte de impacto' }, slug: 'impact-report' },
            { label: 'Savings Report', translations: { es: 'Reporte de ahorro' }, slug: 'savings-report' },
            { label: 'Drift Report', translations: { es: 'Reporte de drift' }, slug: 'drift-report' },
            { label: 'Knowledge Consolidation', translations: { es: 'Consolidación de Conocimiento' }, slug: 'knowledge-consolidation' },
          ],
        },
        {
          label: 'Integrations & interfaces',
          translations: { es: 'Integraciones e interfaces' },
          items: [
            { label: 'MCP Server', translations: { es: 'Servidor MCP' }, slug: 'mcp-server' },
            { label: 'Open Knowledge Format (OKF)', translations: { es: 'Open Knowledge Format (OKF)' }, slug: 'okf-integration' },
            { label: 'Integrations', translations: { es: 'Integraciones' }, slug: 'integrations' },
            { label: 'Telemetry', translations: { es: 'Telemetría' }, slug: 'telemetry' },
            { label: 'Kaddo Power for Kiro', translations: { es: 'Kaddo Power para Kiro' }, slug: 'kaddo-power' },
            {
              label: 'Adapters',
              translations: { es: 'Adapters' },
              collapsed: true,
              items: [
                { label: 'Codex (AGENTS.md)', translations: { es: 'Codex (AGENTS.md)' }, slug: 'codex-adapter' },
                { label: 'Claude Code (CLAUDE.md)', translations: { es: 'Claude Code (CLAUDE.md)' }, slug: 'claude-adapter' },
                { label: 'OpenCode (AGENTS.md)', translations: { es: 'OpenCode (AGENTS.md)' }, slug: 'opencode-adapter' },
                { label: 'Antigravity (AGENTS.md)', translations: { es: 'Antigravity (AGENTS.md)' }, slug: 'antigravity-adapter' },
                { label: 'Kiro (AGENTS.md)', translations: { es: 'Kiro (AGENTS.md)' }, slug: 'kiro-adapter' },
                { label: 'Custom Adapters', translations: { es: 'Adapters custom' }, slug: 'custom-adapters' },
              ],
            },
          ],
        },
        {
          label: 'Contributing',
          translations: { es: 'Contribuir' },
          items: [
            { label: 'Contributing', translations: { es: 'Contribuir' }, slug: 'contributing' },
            { label: 'Writing a blog article', translations: { es: 'Escribir un artículo del blog' }, slug: 'blog-authoring' },
          ],
        },
      ],
    }),
  ],
})
