import { Card, Link, Typography } from '@heroui/react'
import { isValidElement, useEffect, type ReactNode } from 'react'
import Markdown, { type Components } from 'react-markdown'
import { useLocation, useParams } from 'react-router-dom'
import remarkGfm from 'remark-gfm'
import { SafeLink } from '@/components/SafeLink'
import { buildIndex, resolveDocLink, SECTIONS, slugify, type DocPage } from './docs-index'

/*
 * In-app viewer for the Markdown files in docs/. They are bundled at build time, so this
 * page works offline and with no backend. Remove it (and the route) when you turn the
 * template into your own app.
 *
 * Safety: react-markdown never renders raw HTML from the files and drops unsafe URLs;
 * external links still go through SafeLink.
 */
const PAGES = buildIndex(
  import.meta.glob('/docs/**/*.md', { query: '?raw', import: 'default', eager: true }) as Record<
    string,
    string
  >,
)

function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children)
  return ''
}

function markdownComponents(page: DocPage): Components {
  const heading =
    (Tag: 'h1' | 'h2' | 'h3' | 'h4') =>
    ({ children }: { children?: ReactNode }) => (
      <Tag id={slugify(textOf(children))} className="scroll-mt-4">
        {children}
      </Tag>
    )

  return {
    h1: heading('h1'),
    h2: heading('h2'),
    h3: heading('h3'),
    h4: heading('h4'),
    a({ href, children }) {
      const link = resolveDocLink(href, page.file)
      switch (link.kind) {
        case 'doc':
          return <Link href={link.to}>{children}</Link>
        case 'anchor':
          return <a href={link.to}>{children}</a>
        case 'external':
          return <SafeLink href={link.to}>{children}</SafeLink>
        default:
          return <span>{children}</span>
      }
    },
    table({ children }) {
      return (
        <div className="overflow-x-auto">
          <table>{children}</table>
        </div>
      )
    },
  }
}

function Sidebar({ current }: { current: string }) {
  const item = (p: DocPage) => (
    <li key={p.slug}>
      <Link
        href={p.slug ? `/docs/${p.slug}` : '/docs'}
        aria-current={p.slug === current ? 'page' : undefined}
        className={
          p.slug === current
            ? 'text-sm font-semibold no-underline'
            : 'text-sm text-muted no-underline hover:text-foreground'
        }
      >
        {p.title}
      </Link>
    </li>
  )

  return (
    <nav aria-label="Documentation" className="space-y-5 text-sm">
      <ul>{PAGES.filter((p) => p.slug === '').map(item)}</ul>
      {SECTIONS.map((s) => (
        <div key={s.id} className="space-y-1">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">{s.title}</p>
          <ul className="space-y-1">{PAGES.filter((p) => p.section === s.id).map(item)}</ul>
        </div>
      ))}
    </nav>
  )
}

function SectionList({ sectionId }: { sectionId: string }) {
  const section = SECTIONS.find((s) => s.id === sectionId)!
  return (
    <div className="space-y-4">
      <Typography.Heading level={1}>{section.title}</Typography.Heading>
      <ul className="space-y-2">
        {PAGES.filter((p) => p.section === sectionId).map((p) => (
          <li key={p.slug}>
            <Link href={`/docs/${p.slug}`}>{p.title}</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function DocsPage() {
  const slug = (useParams()['*'] ?? '').replace(/\/+$/, '')
  const { hash } = useLocation()
  const page = PAGES.find((p) => p.slug === slug)
  const isSection = !page && SECTIONS.some((s) => s.id === slug)

  // Jump to the linked heading, or to the top when opening a new page.
  useEffect(() => {
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
    if (target) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [slug, hash])

  return (
    <div className="grid gap-8 md:grid-cols-[220px_1fr]">
      <aside className="md:sticky md:top-4 md:max-h-[calc(100vh-2rem)] md:self-start md:overflow-y-auto">
        <Sidebar current={slug} />
      </aside>
      <article className="min-w-0">
        {page ? (
          <div className="prose max-w-none prose-neutral prose-pre:bg-surface-secondary prose-pre:text-foreground prose-code:before:content-none prose-code:after:content-none">
            <Markdown remarkPlugins={[remarkGfm]} components={markdownComponents(page)}>
              {page.markdown}
            </Markdown>
          </div>
        ) : isSection ? (
          <SectionList sectionId={slug} />
        ) : (
          <Card>
            <Card.Header>
              <Card.Title>Page not found</Card.Title>
              <Card.Description>
                There is no doc at this address. <Link href="/docs">Back to the docs</Link>
              </Card.Description>
            </Card.Header>
          </Card>
        )}
      </article>
    </div>
  )
}
