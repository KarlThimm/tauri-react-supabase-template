import { Spinner, Typography } from '@heroui/react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { usePublicNotes } from './api'
import { NoteCard } from './NoteCard'

export function PublicNotesPage() {
  const notes = usePublicNotes()

  return (
    <section className="space-y-4">
      <Typography.Heading level={1}>Public notes</Typography.Heading>
      <Typography.Paragraph color="muted">
        Anyone can read these, even when signed out.
      </Typography.Paragraph>
      {notes.isPending && <Spinner aria-label="Loading notes" />}
      {notes.error && <ErrorAlert error={notes.error} />}
      {notes.data?.length === 0 && (
        <Typography.Paragraph>No public notes yet.</Typography.Paragraph>
      )}
      <div className="grid gap-3">
        {notes.data?.map((note) => (
          <NoteCard key={note.id} note={note} />
        ))}
      </div>
    </section>
  )
}
