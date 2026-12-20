import {
  Button,
  Card,
  Form,
  Input,
  Label,
  Spinner,
  TextArea,
  TextField,
  FieldError,
  Typography,
} from '@heroui/react'
import { useState, type FormEvent } from 'react'
import { useAuth } from '@/auth/auth-context'
import { ErrorAlert } from '@/components/ErrorAlert'
import { useCreateNote, useDeleteNote, useMyNotes, useUpdateNote } from './api'
import { NoteCard } from './NoteCard'

export function MyNotesPage() {
  const { user } = useAuth()
  const notes = useMyNotes(user?.id)
  const createNote = useCreateNote()
  const updateNote = useUpdateNote()
  const deleteNote = useDeleteNote()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    createNote.mutate(
      { title: title.trim(), body, is_public: false },
      {
        onSuccess: () => {
          setTitle('')
          setBody('')
        },
      },
    )
  }

  const mutationError = createNote.error ?? updateNote.error ?? deleteNote.error

  return (
    <section className="space-y-6">
      <Typography.Heading level={1}>My notes</Typography.Heading>

      <Card>
        <Card.Content>
          <Form className="flex flex-col gap-3" onSubmit={submit}>
            <TextField isRequired value={title} onChange={setTitle} maxLength={200}>
              <Label>Title</Label>
              <Input />
              <FieldError />
            </TextField>
            <TextField value={body} onChange={setBody} maxLength={20000}>
              <Label>Body</Label>
              <TextArea rows={3} />
            </TextField>
            <Button type="submit" isDisabled={!title.trim() || createNote.isPending}>
              Add note
            </Button>
          </Form>
        </Card.Content>
      </Card>

      {mutationError && <ErrorAlert error={mutationError} />}
      {notes.isPending && <Spinner aria-label="Loading notes" />}
      {notes.error && <ErrorAlert error={notes.error} />}

      <div className="grid gap-3">
        {notes.data?.map((note) => (
          <NoteCard
            key={note.id}
            note={note}
            actions={
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  onPress={() => updateNote.mutate({ id: note.id, is_public: !note.is_public })}
                >
                  Make {note.is_public ? 'private' : 'public'}
                </Button>
                <Button size="sm" variant="danger-soft" onPress={() => deleteNote.mutate(note.id)}>
                  Delete
                </Button>
              </>
            }
          />
        ))}
      </div>
    </section>
  )
}
