import { Fragment, useState } from 'react'
import { RefreshCw, X, Trash2 } from 'lucide-react'
import Button from '@/components/admin/Button'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import { Field, Select, TextInput } from '@/components/admin/FormControls'
import Modal from '@/components/admin/Modal'
import Notice from '@/components/admin/Notice'
import PageHeader from '@/components/admin/PageHeader'
import TableSkeleton from '@/components/admin/TableSkeleton'
import { isSupabaseConfigured } from '@/config/env'
import { useAuth } from '@/context/AuthContext'
import { useAsync } from '@/hooks/useAsync'
import { MIN_PASSWORD, ROLES } from '@/services/authService'
import { createAccount, deleteAccount, generatePassword, getTeam, setPassword, updateMember } from '@/services/teamService'

const emptyForm = { full_name: '', username: '', password: '', role: 'staff' }

function RoleSelect({ id, value, onChange, disabled, className = '' }) {
  return (
    <Select id={id} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} className={className} aria-label="Role">
      {Object.entries(ROLES).map(([role, { label }]) => (
        <option key={role} value={role}>
          {label}
        </option>
      ))}
    </Select>
  )
}

// Password box with a "generate" button, used when creating and resetting.
function PasswordInput({ id, value, onChange, autoFocus }) {
  return (
    <div className="flex gap-2">
      <TextInput
        id={id}
        autoFocus={autoFocus}
        autoComplete="new-password"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`At least ${MIN_PASSWORD} characters`}
        className="font-mono"
      />
      <Button variant="secondary" icon={RefreshCw} onClick={() => onChange(generatePassword())} title="Generate a password" aria-label="Generate a password" />
    </div>
  )
}

// Shown once after creating an account or resetting a password, so the admin can pass it on.
function Credentials({ details, onClose }) {
  const [copied, setCopied] = useState(false)
  const text = `Moku Grits admin: ${window.location.origin}/admin/login\nUsername: ${details.username}\nPassword: ${details.password}`

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="mb-3 rounded-xl border border-brand/30 bg-brand-soft p-4 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-brand">{details.title}</p>
          <p className="mt-1 text-ink-muted">Give these to {details.name}. The password won’t be shown again.</p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-ink">
            <dt className="text-ink-muted">Username</dt>
            <dd>{details.username}</dd>
            <dt className="text-ink-muted">Password</dt>
            <dd className="break-all">{details.password}</dd>
          </dl>
        </div>
        <button type="button" onClick={onClose} aria-label="Dismiss" className="flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-white/60">
          <X className="size-4" />
        </button>
      </div>
      <Button variant="secondary" size="sm" onClick={copy} className="mt-3">
        {copied ? 'Copied' : 'Copy login details'}
      </Button>
    </div>
  )
}

export default function AdminUsersPage() {
  const { user } = useAuth()
  const team = useAsync(getTeam, [])
  const [form, setForm] = useState(emptyForm)
  const [resetting, setResetting] = useState(null) // { id, password }
  const [pendingDelete, setPendingDelete] = useState(null)
  const [credentials, setCredentials] = useState(null)
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)

  async function run(key, action) {
    setBusy(key)
    setError('')
    try {
      await action()
      team.reload()
      return true
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      setBusy(null)
    }
  }

  function closeForm() {
    setAdding(false)
    setError('')
    setForm(emptyForm)
  }

  async function handleCreate(e) {
    e.preventDefault()
    const details = { ...form }
    if (await run('create', () => createAccount(details))) {
      closeForm()
      setCredentials({ title: 'Account created', name: details.full_name || details.username, username: details.username.trim().toLowerCase(), password: details.password })
    }
  }

  async function handleReset(e, member) {
    e.preventDefault()
    const password = resetting.password
    if (await run(`reset:${member.id}`, () => setPassword(member.id, password))) {
      setResetting(null)
      setCredentials({ title: 'Password changed', name: member.full_name || member.username, username: member.username, password })
    }
  }

  async function confirmDelete() {
    if (await run(`delete:${pendingDelete.id}`, () => deleteAccount(pendingDelete.id))) setPendingDelete(null)
  }

  const members = team.data ?? []

  return (
    <>
      <PageHeader
        title="Team"
        actions={
          <Button
            onClick={() => {
              setError('')
              setCredentials(null)
              setAdding(true)
            }}
          >
            Add account
          </Button>
        }
      />

      {adding && (
        <Modal title="Add account" onClose={closeForm} busy={busy === 'create'} wide>
          <form onSubmit={handleCreate}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" htmlFor="new-name">
                <TextInput id="new-name" data-autofocus value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="e.g. Jane Wanjiku" />
              </Field>
              <Field label="Username" htmlFor="new-username" hint="Letters, numbers, . - _">
                <TextInput
                  id="new-username"
                  required
                  autoCapitalize="none"
                  spellCheck={false}
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase().replace(/\s/g, '') })}
                  placeholder="e.g. jane"
                />
              </Field>
              <Field label="Password" htmlFor="new-password">
                <PasswordInput id="new-password" value={form.password} onChange={(password) => setForm({ ...form, password })} />
              </Field>
              <Field label="Role" htmlFor="new-role" hint={ROLES[form.role].description}>
                <RoleSelect id="new-role" value={form.role} onChange={(role) => setForm({ ...form, role })} />
              </Field>
            </div>
            <Notice className="mt-4">{error}</Notice>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={closeForm} disabled={busy === 'create'}>
                Cancel
              </Button>
              <Button type="submit" loading={busy === 'create'}>
                Create account
              </Button>
            </div>
            {!isSupabaseConfigured && <p className="mt-2 text-xs text-ink-subtle">Demo mode: accounts are saved in this browser only.</p>}
          </form>
        </Modal>
      )}

      {credentials && <Credentials details={credentials} onClose={() => setCredentials(null)} />}

      {!adding && <Notice className="mb-3">{error}</Notice>}

      <section aria-label="Accounts">
        {team.loading && !members.length ? (
          <TableSkeleton columns={4} rows={3} />
        ) : (
          // A table on computers; on smaller screens each row stacks, as it holds too much to fit across.
          <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
            <table className="data-table block max-xl:[&_td]:border-0 max-xl:[&_td]:p-0 xl:table">
              <thead className="hidden xl:table-header-group">
                <tr>
                  <th>Name</th>
                  <th>Username</th>
                  <th className="w-36">Role</th>
                  <th className="w-24">Sign-in</th>
                  <th className="w-72 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="block xl:table-row-group">
                {members.map((m) => {
                  const isSelf = m.id === user?.id
                  const isResetting = resetting?.id === m.id
                  const cell = m.is_active ? '' : 'opacity-60'
                  return (
                    <Fragment key={m.id}>
                      <tr className="flex flex-wrap items-center gap-3 px-4 py-3 xl:table-row">
                        <td className={`min-w-0 flex-1 ${cell}`}>
                          <span className="flex items-center gap-3">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white">
                              {(m.full_name || m.username)[0].toUpperCase()}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate font-semibold">
                                {m.full_name || m.username}
                                {isSelf && <span className="ml-1.5 font-normal text-ink-subtle">(you)</span>}
                              </span>
                              <span className="block truncate text-xs text-ink-subtle xl:hidden">
                                @{m.username}
                                {!m.is_active && ' · Switched off'}
                              </span>
                            </span>
                          </span>
                        </td>
                        <td className={`hidden truncate text-ink-muted xl:table-cell ${cell}`}>@{m.username}</td>
                        {/* You can't change your own role or switch yourself off, so there's always an admin. */}
                        <td className={`w-28 shrink-0 xl:w-auto ${cell}`}>
                          <RoleSelect
                            value={m.role}
                            disabled={isSelf || busy === `role:${m.id}`}
                            onChange={(role) => run(`role:${m.id}`, () => updateMember(m.id, { role }))}
                            className="h-9"
                          />
                        </td>
                        <td className={`hidden xl:table-cell ${m.is_active ? '' : 'text-ink-subtle'}`}>{m.is_active ? 'On' : 'Off'}</td>
                        <td className="w-full sm:w-auto">
                          <div className="flex items-center gap-1 xl:justify-end">
                            <Button variant="ghost" size="sm" onClick={() => setResetting(isResetting ? null : { id: m.id, password: generatePassword() })}>
                              Password
                            </Button>
                            {!isSelf && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  loading={busy === `active:${m.id}`}
                                  onClick={() => run(`active:${m.id}`, () => updateMember(m.id, { is_active: !m.is_active }))}
                                  title={m.is_active ? 'Stop this account signing in' : 'Allow this account to sign in'}
                                >
                                  {m.is_active ? 'Turn off' : 'Turn on'}
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => setPendingDelete(m)} aria-label={`Delete ${m.username}`} title="Delete" className="hover:text-danger">
                                  <Trash2 className="size-4" aria-hidden="true" />
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>

                      {isResetting && (
                        <tr className="block xl:table-row">
                          <td colSpan={5} className="block xl:table-cell">
                            <form onSubmit={(e) => handleReset(e, m)} className="flex flex-col gap-2 bg-surface-muted p-3 sm:flex-row sm:items-end xl:my-1 xl:rounded-lg">
                              <Field label={`New password for @${m.username}`} htmlFor={`reset-${m.id}`} className="flex-1">
                                <PasswordInput id={`reset-${m.id}`} autoFocus value={resetting.password} onChange={(password) => setResetting({ ...resetting, password })} />
                              </Field>
                              <div className="flex gap-2">
                                <Button variant="secondary" onClick={() => setResetting(null)}>
                                  Cancel
                                </Button>
                                <Button type="submit" loading={busy === `reset:${m.id}`}>
                                  Save password
                                </Button>
                              </div>
                            </form>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete account?"
        message={pendingDelete && `@${pendingDelete.username} won’t be able to sign in again. Products they added are kept. This can’t be undone — use “Turn off” if you might need the account later.`}
        loading={busy === `delete:${pendingDelete?.id}`}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  )
}
