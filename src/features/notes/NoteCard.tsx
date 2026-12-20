import { Card, Chip, Typography } from '@heroui/react'
import type { ReactNode } from 'react'
import type { Note } from './api'

export function NoteCard({ note, actions }: { note: Note; actions?: ReactNode }) {
  return (
    <Card>
      <Card.Header>
        <div className="flex items-center justify-between gap-2">
          <Card.Title>{note.title}</Card.Title>
          <Chip size="sm">{note.is_public ? 'Public' : 'Private'}</Chip>
        </div>
        <Card.Description>{new Date(note.created_at).toLocaleString()}</Card.Description>
      </Card.Header>
      {note.body && (
        <Card.Content>
          {/* Rendered as text: React escapes it, so user content can never become HTML. */}
          <Typography.Paragraph className="whitespace-pre-wrap">{note.body}</Typography.Paragraph>
        </Card.Content>
      )}
      {actions && <Card.Footer className="flex gap-2">{actions}</Card.Footer>}
    </Card>
  )
}
