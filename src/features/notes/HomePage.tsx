import { Spinner } from '@heroui/react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { usePublicNotes } from './api'
import { NoteCard } from './NoteCard'

export function HomePage() {
  const notes = usePublicNotes()

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Public notes</h1>
      <p className="text-muted">Anyone can read these, even when signed out.</p>
      {notes.isPending && <Spinner aria-label="Loading notes" />}
      {notes.error && <ErrorAlert error={notes.error} />}
      {notes.data?.length === 0 && <p>No public notes yet.</p>}
      <div className="grid gap-3">
        {notes.data?.map((note) => (
          <NoteCard key={note.id} note={note} />
        ))}
      </div>
    </section>
  )
}
