/*
 * Index of the Markdown files in the repository's docs/ folder, bundled at build time.
 * The same files are the source of truth on GitHub; this only displays them in the app.
 */

export interface DocPage {
  /** URL part after /docs/, e.g. "how-to/go-live". The docs/README.md index is "". */
  slug: string
  /** Path of the source file, e.g. "/docs/how-to/go-live.md". */
  file: string
  /** Text of the first "# " heading. */
  title: string
  /** First folder ("tutorials", "how-to", ...), or "" for top-level files. */
  section: string
  markdown: string
}

export const SECTIONS: { id: string; title: string }[] = [
  { id: 'tutorials', title: 'Tutorials' },
  { id: 'how-to', title: 'How-to guides' },
  { id: 'reference', title: 'Reference' },
  { id: 'explanation', title: 'Explanation' },
  { id: 'adr', title: 'Decisions (ADRs)' },
]

export function fileToSlug(file: string): string {
  const path = file.replace(/^\/docs\//, '').replace(/\.md$/, '')
  if (path === 'README') return ''
  return path.replace(/\/README$/, '')
}

export function buildIndex(files: Record<string, string>): DocPage[] {
  return Object.entries(files)
    .filter(([file]) => !file.endsWith('/adr/template.md'))
    .map(([file, markdown]) => {
      const slug = fileToSlug(file)
      const title = /^# (.+)$/m.exec(markdown)?.[1]?.trim() ?? slug
      const section =
        slug.includes('/') || SECTIONS.some((s) => s.id === slug) ? slug.split('/')[0] : ''
      return { slug, file, title, section, markdown }
    })
    .sort((a, b) => {
      // Index pages (README.md) first, then by file name (ADRs are numbered).
      const rank = (p: DocPage) => (p.file.endsWith('/README.md') ? 0 : 1)
      return rank(a) - rank(b) || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0)
    })
}

export type ResolvedLink =
  | { kind: 'doc'; to: string }
  | { kind: 'anchor'; to: string }
  | { kind: 'external'; to: string }
  | { kind: 'none' }

/**
 * Turns a link written in a Markdown file into somewhere the app can go:
 * other docs pages become /docs/... routes, anchors stay anchors, web links open
 * externally, and links to repository files outside docs/ are not clickable.
 */
export function resolveDocLink(href: string | undefined, currentFile: string): ResolvedLink {
  if (!href) return { kind: 'none' }
  if (href.startsWith('#')) return { kind: 'anchor', to: href }
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return { kind: 'external', to: href }

  const url = new URL(href, `https://docs.invalid${currentFile}`)
  const path = decodeURIComponent(url.pathname)
  if (!path.startsWith('/docs/')) return { kind: 'none' }
  if (path.endsWith('.md')) return { kind: 'doc', to: `/docs/${fileToSlug(path)}${url.hash}` }
  if (path.endsWith('/')) return { kind: 'doc', to: path.replace(/\/$/, '') + url.hash }
  return { kind: 'none' }
}

/** GitHub-style heading anchors, so "#first-admin-on-a-hosted-project" links keep working. */
export function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-')
}
