import React from 'react'
import type { AppCtx } from '../state/types'
import type { ScheduleStatus } from '../../../shared/types'
import { Icon } from '../icons'

const STATUS_META: Record<ScheduleStatus, { label: string; color: string; soft: string }> = {
  pending: { label: 'Scheduled', color: 'var(--orange-ink)', soft: 'var(--orange-soft)' },
  sending: { label: 'Sending now…', color: 'var(--orange-ink)', soft: 'var(--orange-soft)' },
  done: { label: 'Sent', color: '#1f7a3d', soft: 'rgba(31,122,61,.1)' },
  failed: { label: 'Failed', color: '#b42318', soft: 'rgba(180,35,24,.08)' },
  cancelled: { label: 'Cancelled', color: 'var(--muted)', soft: 'var(--bg)' }
}

function formatWhen(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit'
  })
}

export function Scheduled({ app }: { app: AppCtx }): React.JSX.Element {
  const { state, actions } = app
  const acc = state.data[state.account]
  const schedules = [...(acc.schedules ?? [])].sort((a, b) => b.scheduled_at - a.scheduled_at)

  return (
    <section style={{ animation: 'fadeUp .25s ease' }}>
      <div style={{ marginBottom: 22 }}>
        <h1
          style={{
            fontSize: 'clamp(24px,3.4vw,30px)',
            fontWeight: 600,
            letterSpacing: '-.02em',
            margin: '0 0 6px',
            color: 'var(--ink)'
          }}
        >
          Scheduled broadcasts
        </h1>
        <p style={{ margin: 0, fontSize: 14.5, color: 'var(--sub)', lineHeight: 1.55, maxWidth: '62ch' }}>
          Broadcasts queued to send automatically at a set time — {acc.label} account. The app must be
          open and this account linked when the time arrives.
        </p>
      </div>

      {schedules.length === 0 ? (
        <div
          style={{
            border: '1px dashed var(--line-strong)',
            borderRadius: 16,
            padding: '40px 24px',
            textAlign: 'center',
            color: 'var(--sub)'
          }}
        >
          <Icon name="clock" size={30} sw={1.6} color="var(--muted)" style={{ marginBottom: 10 }} />
          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text2)', marginBottom: 4 }}>
            Nothing scheduled yet
          </div>
          <div style={{ fontSize: 13, maxWidth: '40ch', margin: '0 auto', lineHeight: 1.5 }}>
            On the Send screen, compose your message, pick a date and time, and press Schedule.
          </div>
          <button
            onClick={() => actions.go('send')}
            style={{
              marginTop: 16,
              padding: '10px 18px',
              border: '1px solid var(--orange)',
              background: 'var(--orange-soft)',
              color: 'var(--orange-ink)',
              borderRadius: 10,
              fontSize: 13.5,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit'
            }}
          >
            Compose a broadcast
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {schedules.map((s) => {
            const meta = STATUS_META[s.status]
            return (
              <div
                key={s.id}
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--line)',
                  borderRadius: 14,
                  padding: '16px 18px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: meta.soft,
                      color: meta.color,
                      fontSize: 12,
                      fontWeight: 600
                    }}
                  >
                    {meta.label}
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 13.5,
                      fontWeight: 600,
                      color: 'var(--ink)'
                    }}
                  >
                    <Icon name="clock" size={15} sw={1.8} color="var(--muted)" />
                    {formatWhen(s.scheduled_at)}
                  </span>
                  <span style={{ fontSize: 12.5, color: 'var(--sub)' }}>
                    → {s.list_name}
                  </span>

                  {s.status === 'pending' && (
                    <button
                      onClick={() => actions.cancelSchedule(s.id)}
                      style={{
                        marginLeft: 'auto',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '7px 12px',
                        border: '1px solid var(--line-strong)',
                        background: 'var(--surface)',
                        color: 'var(--text2)',
                        borderRadius: 9,
                        fontSize: 12.5,
                        fontWeight: 500,
                        cursor: 'pointer',
                        fontFamily: 'inherit'
                      }}
                    >
                      <Icon name="trash" size={14} sw={1.8} />
                      Cancel
                    </button>
                  )}

                  {s.status === 'sending' && (
                    <button
                      onClick={() => actions.stopSchedule(s.id)}
                      style={{
                        marginLeft: 'auto',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '7px 12px',
                        border: '1px solid var(--red-border)',
                        background: 'var(--red-soft)',
                        color: 'var(--red-ink)',
                        borderRadius: 9,
                        fontSize: 12.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                        fontFamily: 'inherit'
                      }}
                    >
                      <Icon name="x" size={14} sw={2} />
                      Stop now
                    </button>
                  )}
                </div>

                <p
                  style={{
                    margin: '12px 0 0',
                    fontSize: 13.5,
                    color: 'var(--text2)',
                    lineHeight: 1.55,
                    whiteSpace: 'pre-wrap',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}
                >
                  {s.text.trim() || '(no message text)'}
                </p>

                {s.media_type !== 'none' && (
                  <div
                    style={{
                      marginTop: 10,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      fontSize: 12.5,
                      color: 'var(--sub)'
                    }}
                  >
                    <Icon name={s.media_type === 'pdf' ? 'pdf' : 'image'} size={15} sw={1.7} />
                    {s.media_name}
                  </div>
                )}

                {s.status === 'failed' && s.error && (
                  <div style={{ marginTop: 10, fontSize: 12.5, color: '#b42318' }}>{s.error}</div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
