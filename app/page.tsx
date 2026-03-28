'use client'

import { FormEvent, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'

type Note = {
  id: number
  title: string
  content: string
  created_at: string
}

const emptyForm = { title: '', content: '' }

export default function Home() {
  const [notes, setNotes] = useState<Note[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  async function loadNotes() {
    setLoading(true)

    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setMessage('Erro ao carregar as notas.')
      setLoading(false)
      return
    }

    setNotes((data as Note[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    loadNotes()
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!form.title.trim() || !form.content.trim()) {
      setMessage('Preencha título e conteúdo.')
      return
    }

    setSaving(true)
    setMessage('')

    if (editingId) {
      const { error } = await supabase
        .from('notes')
        .update({
          title: form.title.trim(),
          content: form.content.trim()
        })
        .eq('id', editingId)

      if (error) {
        setMessage('Erro ao atualizar a nota.')
        setSaving(false)
        return
      }

      setMessage('Nota atualizada com sucesso.')
    } else {
      const { error } = await supabase
        .from('notes')
        .insert({
          title: form.title.trim(),
          content: form.content.trim()
        })

      if (error) {
        setMessage('Erro ao criar a nota.')
        setSaving(false)
        return
      }

      setMessage('Nota criada com sucesso.')
    }

    setForm(emptyForm)
    setEditingId(null)
    setSaving(false)
    loadNotes()
  }

  function handleEdit(note: Note) {
    setEditingId(note.id)
    setForm({ title: note.title, content: note.content })
    setMessage(`Editando a nota: ${note.title}`)
  }

  function handleCancelEdit() {
    setEditingId(null)
    setForm(emptyForm)
    setMessage('Edição cancelada.')
  }

  async function handleDelete(id: number) {
    const confirmed = window.confirm('Tem certeza que deseja excluir esta nota?')

    if (!confirmed) return

    const { error } = await supabase.from('notes').delete().eq('id', id)

    if (error) {
      setMessage('Erro ao excluir a nota.')
      return
    }

    if (editingId === id) {
      handleCancelEdit()
    }

    setMessage('Nota excluída com sucesso.')
    loadNotes()
  }

  const heading = useMemo(
    () => (editingId ? 'Editar nota' : 'Criar nota'),
    [editingId]
  )

  return (
    <main className="page">
      <section className="hero">
        <div>
          <p className="eyebrow">Atividade prática extra</p>
          <h1>Sistema de Notas</h1>
          <p className="subtitle">
            CRUD completo com Next.js, Supabase e pronto para deploy na Vercel.
          </p>
        </div>
      </section>

      <section className="grid">
        <div className="card formCard">
          <h2>{heading}</h2>
          <form onSubmit={handleSubmit} className="form">
            <label>
              Título
              <input
                type="text"
                placeholder="Ex: Resumo da aula"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>

            <label>
              Conteúdo
              <textarea
                placeholder="Escreva sua nota aqui..."
                rows={8}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
              />
            </label>

            <div className="actions">
              <button type="submit" disabled={saving}>
                {saving ? 'Salvando...' : editingId ? 'Atualizar nota' : 'Criar nota'}
              </button>

              {editingId && (
                <button type="button" className="secondary" onClick={handleCancelEdit}>
                  Cancelar
                </button>
              )}
            </div>
          </form>

          {message && <p className="message">{message}</p>}
        </div>

        <div className="card">
          <div className="notesHeader">
            <h2>Notas cadastradas</h2>
            <span>{notes.length} nota(s)</span>
          </div>

          {loading ? (
            <p>Carregando notas...</p>
          ) : notes.length === 0 ? (
            <p>Nenhuma nota cadastrada ainda.</p>
          ) : (
            <div className="notesList">
              {notes.map((note) => (
                <article key={note.id} className="noteItem">
                  <div className="noteTop">
                    <h3>{note.title}</h3>
                    <small>
                      {new Date(note.created_at).toLocaleString('pt-BR')}
                    </small>
                  </div>
                  <p>{note.content}</p>
                  <div className="noteActions">
                    <button type="button" className="secondary" onClick={() => handleEdit(note)}>
                      Editar
                    </button>
                    <button type="button" className="danger" onClick={() => handleDelete(note.id)}>
                      Excluir
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
