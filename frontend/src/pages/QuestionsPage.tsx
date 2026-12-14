import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createQuestion, deleteQuestion, getQuestionCatalog, getQuestionThemes, updateQuestion, type QuestionInput } from '../services/questionService';
import type { Question } from '../types/game';
import styles from './QuestionsPage.module.css';

type ThemeFilter = 'all' | string;
type ThemeMode = 'existing' | 'new';

interface QuestionFormData {
  theme: string;
  points: number;
  body: string;
  answer: string;
  mediaType: Question['mediaType'];
  mediaUrl: string;
}

const initialFormData: QuestionFormData = {
  theme: '',
  points: 100,
  body: '',
  answer: '',
  mediaType: null,
  mediaUrl: '',
};

const POINT_VALUES = [100, 200, 300, 400, 500];

export function QuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [themes, setThemes] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTheme, setSelectedTheme] = useState<ThemeFilter>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<QuestionFormData>(initialFormData);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [themeMode, setThemeMode] = useState<ThemeMode>('existing');
  const toastTimeoutRef = useRef<number | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    Promise.all([getQuestionCatalog(), getQuestionThemes()])
      .then(([q, t]) => {
        if (!cancelled) { setQuestions(q); setThemes(t); }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Erro ao carregar dados.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [q, t] = await Promise.all([getQuestionCatalog(), getQuestionThemes()]);
      setQuestions(q);
      setThemes(t);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const showToast = (message: string, type: 'success' | 'error') => {
    if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
    setToast({ message, type });
    toastTimeoutRef.current = window.setTimeout(() => setToast(null), 3500);
  };

  const filteredQuestions = questions.filter(q =>
    selectedTheme === 'all' || q.theme === selectedTheme
  );

  const handleThemeChange = (theme: ThemeFilter) => {
    setSelectedTheme(theme);
    setEditingId(null);
    setFormData(initialFormData);
    setFormError(null);
  };

  const handleInputChange = (field: keyof QuestionFormData, value: string | number | null) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setFormError(null);
  };

  const handleThemeModeChange = (mode: ThemeMode) => {
    setThemeMode(mode);
    if (mode === 'existing') {
      setFormData(prev => ({ ...prev, theme: '' }));
    } else {
      setFormData(prev => ({ ...prev, theme: '' }));
    }
  };

  const validateForm = (): boolean => {
    const themeValue = themeMode === 'existing' ? formData.theme : formData.theme;
    if (!themeValue.trim()) { setFormError('Tema é obrigatório.'); return false; }
    if (!POINT_VALUES.includes(formData.points)) { setFormError('Pontuação deve ser 100, 200, 300, 400 ou 500.'); return false; }
    if (!formData.body.trim()) { setFormError('Enunciado é obrigatório.'); return false; }
    if (!formData.answer.trim()) { setFormError('Resposta é obrigatória.'); return false; }
    if (formData.mediaType && !formData.mediaUrl.trim()) { setFormError('URL de mídia é obrigatória quando tipo selecionado.'); return false; }
    if (formData.mediaUrl.trim()) {
      try { new URL(formData.mediaUrl); }
      catch { setFormError('URL de mídia inválida.'); return false; }
    }
    return true;
  };

  const resetForm = () => {
    setFormData(initialFormData);
    setEditingId(null);
    setFormError(null);
  };

  const startEdit = (question: Question) => {
    setEditingId(question.id);
    setFormData({
      theme: question.theme,
      points: question.points,
      body: question.body,
      answer: question.answer,
      mediaType: question.mediaType,
      mediaUrl: question.mediaUrl ?? '',
    });
    setFormError(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload: QuestionInput = {
      theme: formData.theme.trim(),
      points: formData.points,
      body: formData.body.trim(),
      answer: formData.answer.trim(),
      mediaType: formData.mediaType,
      mediaUrl: formData.mediaUrl.trim() || null,
    };

    setIsSubmitting(true);
    try {
      if (editingId) {
        await updateQuestion(editingId, payload);
        showToast('Pergunta atualizada com sucesso.', 'success');
      } else {
        await createQuestion(payload);
        showToast('Pergunta criada com sucesso.', 'success');
      }
      resetForm();
      loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao salvar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deleteConfirmId !== id) { setDeleteConfirmId(id); return; }
    try {
      await deleteQuestion(id);
      showToast('Pergunta excluída.', 'success');
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao excluir.', 'error');
    } finally {
      setDeleteConfirmId(null);
    }
  };

  const cancelDelete = () => setDeleteConfirmId(null);

  const themeCounts = themes.map(theme => ({
    name: theme,
    count: questions.filter(q => q.theme === theme).length,
  })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'));

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <Link to="/" className={styles.brand} aria-label="Voltar ao lobby">
            <span className={styles.brandMain}>Jeopardy</span>
            <span className={styles.brandSub}>Club</span>
          </Link>
          <span className={styles.divider} aria-hidden="true">/</span>
          <h1 className={styles.title}>Gerenciar Perguntas</h1>
        </div>
      </header>

      {toast && (
        <div className={`${styles.toast} ${styles[toast.type]}`} role="alert" aria-live="polite">
          {toast.message}
        </div>
      )}

      {error && (
        <div className={styles.error} role="alert">
          <span className={styles.errorIcon} aria-hidden="true">!</span>
          {error}
        </div>
      )}

      <section className={styles.filters} aria-label="Filtros">
        <div className={styles.filterGroup}>
          <span className={styles.filterLabel}>Filtrar por tema:</span>
          <div className={styles.themePills}>
            <button
              className={`${styles.themePill} ${selectedTheme === 'all' ? styles.active : ''}`}
              onClick={() => handleThemeChange('all')}
              type="button"
            >
              Todos <span className={styles.pillCount}>{questions.length}</span>
            </button>
            {themeCounts.map(({ name, count }) => (
              <button
                key={name}
                className={`${styles.themePill} ${selectedTheme === name ? styles.active : ''}`}
                onClick={() => handleThemeChange(name)}
                type="button"
              >
                {name} <span className={styles.pillCount}>{count}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className={styles.layout}>
        <section className={styles.formSection} aria-labelledby="form-heading">
          <h2 id="form-heading" className={styles.sectionTitle}>
            {editingId ? 'Editar Pergunta' : 'Nova Pergunta'}
          </h2>

          <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
            {formError && <div className={styles.formError} role="alert">{formError}</div>}

            <div className={styles.field}>
              <label className={styles.label}>Tema</label>
              <div className={styles.themeModeToggle}>
                <label className={`${styles.themeModeLabel} ${themeMode === 'existing' ? styles.active : ''}`}>
                  <input
                    type="radio"
                    name="themeMode"
                    value="existing"
                    checked={themeMode === 'existing'}
                    onChange={() => handleThemeModeChange('existing')}
                  />
                  <span>Tema existente</span>
                </label>
                <label className={`${styles.themeModeLabel} ${themeMode === 'new' ? styles.active : ''}`}>
                  <input
                    type="radio"
                    name="themeMode"
                    value="new"
                    checked={themeMode === 'new'}
                    onChange={() => handleThemeModeChange('new')}
                  />
                  <span>Novo tema</span>
                </label>
              </div>
              {themeMode === 'existing' && (
                <select
                  id="q-theme-existing"
                  className={styles.select}
                  value={formData.theme}
                  onChange={e => handleInputChange('theme', e.target.value)}
                  required
                >
                  <option value="">Selecione um tema</option>
                  {themes.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              )}
              {themeMode === 'new' && (
                <input
                  id="q-theme-new"
                  type="text"
                  className={styles.input}
                  value={formData.theme}
                  onChange={e => handleInputChange('theme', e.target.value)}
                  required
                  placeholder="Digite o nome do novo tema"
                  autoComplete="off"
                />
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="q-points" className={styles.label}>Pontuação</label>
              <select
                id="q-points"
                className={styles.select}
                value={formData.points}
                onChange={e => handleInputChange('points', Number(e.target.value))}
                required
              >
                {POINT_VALUES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="q-body" className={styles.label}>Enunciado</label>
              <textarea
                id="q-body"
                className={styles.textarea}
                value={formData.body}
                onChange={e => handleInputChange('body', e.target.value)}
                rows={4}
                required
                placeholder="Ex.: Este país tem a capital mais alta do mundo."
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="q-answer" className={styles.label}>Resposta</label>
              <input
                id="q-answer"
                type="text"
                className={styles.input}
                value={formData.answer}
                onChange={e => handleInputChange('answer', e.target.value)}
                required
                placeholder="Ex.: Bolívia"
              />
            </div>

            <fieldset className={styles.fieldset}>
              <legend className={styles.legend}>Mídia (opcional)</legend>
              <div className={styles.mediaTypeRow}>
                <label className={styles.mediaTypeLabel}>
                  <input
                    type="radio"
                    name="mediaType"
                    value="IMAGE"
                    checked={formData.mediaType === 'IMAGE'}
                    onChange={() => handleInputChange('mediaType', 'IMAGE')}
                  />
                  <span>Imagem</span>
                </label>
                <label className={styles.mediaTypeLabel}>
                  <input
                    type="radio"
                    name="mediaType"
                    value="AUDIO"
                    checked={formData.mediaType === 'AUDIO'}
                    onChange={() => handleInputChange('mediaType', 'AUDIO')}
                  />
                  <span>Áudio direto</span>
                </label>
                <label className={styles.mediaTypeLabel}>
                  <input
                    type="radio"
                    name="mediaType"
                    value="YOUTUBE"
                    checked={formData.mediaType === 'YOUTUBE'}
                    onChange={() => handleInputChange('mediaType', 'YOUTUBE')}
                  />
                  <span>YouTube</span>
                </label>
                <label className={styles.mediaTypeLabel}>
                  <input
                    type="radio"
                    name="mediaType"
                    value=""
                    checked={formData.mediaType === null}
                    onChange={() => handleInputChange('mediaType', null)}
                  />
                  <span>Nenhuma</span>
                </label>
              </div>
              {(formData.mediaType) && (
                <div className={styles.field}>
                  <label htmlFor="q-mediaUrl" className={styles.label}>URL da mídia</label>
                  <input
                    id="q-mediaUrl"
                    type="url"
                    className={styles.input}
                    value={formData.mediaUrl}
                    onChange={e => handleInputChange('mediaUrl', e.target.value)}
                    placeholder="https://..."
                  />
                </div>
              )}
            </fieldset>

            <div className={styles.formActions}>
              <button type="button" className={styles.btnCancel} onClick={resetForm}>Cancelar</button>
              <button type="submit" className={styles.btnSubmit} disabled={isSubmitting}>
                {isSubmitting ? 'Salvando…' : (editingId ? 'Atualizar' : 'Criar')}
              </button>
            </div>
          </form>
        </section>

        <section className={styles.listSection} aria-labelledby="list-heading">
          <h2 id="list-heading" className={styles.sectionTitle}>
            Perguntas Cadastradas
            <span className={styles.listCount}>{filteredQuestions.length}</span>
          </h2>

          {isLoading && !questions.length ? (
            <div className={styles.loading}>Carregando…</div>
          ) : filteredQuestions.length === 0 ? (
            <div className={styles.empty}>
              <span className={styles.emptyIcon} aria-hidden="true">?</span>
              <p>{selectedTheme === 'all' ? 'Nenhuma pergunta cadastrada.' : `Nenhuma pergunta no tema "${selectedTheme}".`}</p>
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Tema</th>
                    <th scope="col">Pts</th>
                    <th scope="col">Enunciado</th>
                    <th scope="col">Mídia</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQuestions.map(q => (
                    <tr key={q.id} className={editingId === q.id ? styles.editingRow : ''}>
                      <td className={styles.cellTheme}><span className={styles.themeTag}>{q.theme}</span></td>
                      <td className={styles.cellPoints}><span className={styles.pointsTag}>{q.points}</span></td>
                      <td className={styles.cellBody}>{q.body}</td>
                      <td className={styles.cellMedia}>
                        {q.mediaType && (
                          <span className={`${styles.mediaBadge} ${styles[q.mediaType.toLowerCase()]}`}>
                            {q.mediaType === 'IMAGE' && '🖼'}
                            {q.mediaType === 'AUDIO' && '🔊'}
                            {q.mediaType === 'YOUTUBE' && '▶'}
                          </span>
                        )}
                      </td>
                      <td className={styles.cellActions}>
                        <div className={styles.actionGroup}>
                          {deleteConfirmId === q.id ? (
                            <>
                              <button className={styles.btnConfirm} onClick={() => handleDelete(q.id)} type="button">Confirmar</button>
                              <button className={styles.btnCancelSmall} onClick={cancelDelete} type="button">Cancelar</button>
                            </>
                          ) : (
                            <>
                              <button className={styles.btnEdit} onClick={() => startEdit(q)} type="button" aria-label={`Editar ${q.body.slice(0, 30)}…`}>Editar</button>
                              <button className={styles.btnDelete} onClick={() => handleDelete(q.id)} type="button" aria-label={`Excluir ${q.body.slice(0, 30)}…`}>Excluir</button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}