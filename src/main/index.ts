import { app, shell, BrowserWindow, ipcMain, dialog, session } from 'electron'
import { join, extname } from 'path'
import { copyFileSync, existsSync, mkdirSync, rmSync } from 'fs'
import { Store, uid } from './store'
import { WhatsAppManager } from './whatsapp'
import { IPC } from '../shared/ipc'
import type {
  AccountId,
  AllData,
  Broadcast,
  Group,
  List,
  MediaType,
  ScheduledBroadcast,
  ScheduleRequest,
  SendRequest,
  SendResult,
  SessionStatus
} from '../shared/types'

let mainWindow: BrowserWindow | null = null
const store = new Store()

function send(channel: string, payload: unknown): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload)
  }
}

/**
 * Wipe an account's saved data — used on logout so a new WhatsApp login starts clean
 * (no leftover groups / lists / history from the previously-linked account).
 */
function clearAccountData(account: AccountId): void {
  store.update(account, (a) => {
    a.groups = []
    const allGroupsId = uid('l')
    a.lists = [{ id: allGroupsId, name: 'All Groups', group_ids: [] }]
    a.defaultListId = allGroupsId
    a.history = []
    a.status = 'not_linked'
    a.linkedWhen = 'Not linked yet'
  })
  send(IPC.onStatus, { account, status: 'not_linked', linkedWhen: 'Not linked yet' })
  send(IPC.onDataReset, { account, data: store.account(account) })
}

const wa = new WhatsAppManager({
  qr: (account, dataUrl) => send(IPC.onQr, { account, dataUrl }),
  status: (account, status, linkedWhen) => {
    store.update(account, (a) => {
      a.status = status
      if (linkedWhen) a.linkedWhen = linkedWhen
    })
    send(IPC.onStatus, { account, status, linkedWhen })
  },
  loggedOut: (account) => clearAccountData(account)
})

/**
 * Run a broadcast: send to every group in the list, record it in history, and return
 * the history entry. Shared by the immediate "Send now" path and the scheduler.
 * `streamToModal` drives the live progress modal (only for an interactive send).
 */
async function runBroadcast(
  req: SendRequest,
  opts: { streamToModal: boolean }
): Promise<{ broadcast: Broadcast; stopped: boolean }> {
  const acc = store.account(req.account)
  if (acc.status !== 'active') throw new Error('Account session is not active')

  const list = acc.lists.find((l) => l.id === req.listId)
  if (!list) throw new Error('List not found')

  const targets: Group[] = list.group_ids
    .map((id) => acc.groups.find((g) => g.id === id))
    .filter((g): g is Group => Boolean(g))

  if (!targets.length) throw new Error('No groups in this list')

  const total = targets.length
  const results = await wa.broadcast(
    req.account,
    targets,
    req.text,
    req.mediaPath,
    (result: SendResult, index: number) => {
      if (opts.streamToModal) {
        send(IPC.onSendProgress, {
          account: req.account,
          current: index + 1,
          total,
          listName: list.name,
          result
        })
      }
    }
  )

  const broadcast: Broadcast = {
    id: uid('b'),
    timestamp: Date.now(),
    when: 'Just now',
    list_id: list.id,
    list_name: list.name,
    text: req.text.trim() || '(no message text)',
    media_type: req.mediaType as MediaType,
    media_name: req.mediaName,
    results
  }

  const stopped = wa.consumeAborted(req.account)

  store.update(req.account, (a) => {
    a.history.unshift(broadcast)
  })

  if (opts.streamToModal) send(IPC.onSendDone, { account: req.account, broadcast, stopped })
  return { broadcast, stopped }
}

// ---- Scheduler ----------------------------------------------------------------

/** Where scheduled media files are kept so they survive until their send time. */
function scheduledMediaDir(): string {
  const dir = join(app.getPath('userData'), 'scheduled-media')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  return dir
}

/** Push the latest schedule list for an account to the renderer. */
function emitSchedules(account: AccountId): void {
  send(IPC.onScheduleUpdate, {
    account,
    schedules: store.account(account).schedules ?? []
  })
}

/** Create a scheduled broadcast, copying any media into durable storage. */
function createSchedule(req: ScheduleRequest): ScheduledBroadcast {
  const acc = store.account(req.account)
  const list = acc.lists.find((l) => l.id === req.listId)
  if (!list) throw new Error('List not found')
  if (req.scheduledAt <= Date.now()) throw new Error('Scheduled time must be in the future')

  let storedMedia: string | null = null
  if (req.mediaType !== 'none' && req.mediaPath) {
    if (!existsSync(req.mediaPath)) throw new Error('Attached file could not be found')
    const id = uid('sm')
    const dest = join(scheduledMediaDir(), `${id}${extname(req.mediaPath) || ''}`)
    copyFileSync(req.mediaPath, dest)
    storedMedia = dest
  }

  const schedule: ScheduledBroadcast = {
    id: uid('s'),
    account: req.account,
    list_id: list.id,
    list_name: list.name,
    text: req.text,
    media_type: req.mediaType,
    media_name: req.mediaName,
    media_path: storedMedia,
    scheduled_at: req.scheduledAt,
    created_at: Date.now(),
    status: 'pending'
  }

  store.update(req.account, (a) => {
    a.schedules = [schedule, ...(a.schedules ?? [])]
  })
  emitSchedules(req.account)
  return schedule
}

/** Cancel a pending schedule and clean up its stored media. */
function cancelSchedule(account: AccountId, id: string): void {
  const sched = (store.account(account).schedules ?? []).find((s) => s.id === id)
  if (sched?.media_path && existsSync(sched.media_path)) {
    try {
      rmSync(sched.media_path)
    } catch (err) {
      console.warn('[schedule] media cleanup failed', err)
    }
  }
  store.update(account, (a) => {
    const s = (a.schedules ?? []).find((x) => x.id === id)
    if (s && s.status === 'pending') s.status = 'cancelled'
  })
  emitSchedules(account)
}

let schedulerBusy = false

/** Fire any schedules whose time has arrived. Called on a timer from the main process. */
async function tickScheduler(): Promise<void> {
  if (schedulerBusy) return
  const now = Date.now()
  const due: ScheduledBroadcast[] = []
  for (const account of ['business', 'personal'] as AccountId[]) {
    for (const s of store.account(account).schedules ?? []) {
      if (s.status === 'pending' && s.scheduled_at <= now) due.push(s)
    }
  }
  if (!due.length) return

  schedulerBusy = true
  try {
    for (const s of due) {
      const markStatus = (patch: Partial<ScheduledBroadcast>): void => {
        store.update(s.account, (a) => {
          const target = (a.schedules ?? []).find((x) => x.id === s.id)
          if (target) Object.assign(target, patch)
        })
        emitSchedules(s.account)
      }

      markStatus({ status: 'sending' })
      try {
        if (store.account(s.account).status !== 'active') {
          throw new Error('Account was not linked at the scheduled time')
        }
        const { broadcast, stopped } = await runBroadcast(
          {
            account: s.account,
            listId: s.list_id,
            text: s.text,
            mediaType: s.media_type,
            mediaPath: s.media_path,
            mediaName: s.media_name
          },
          { streamToModal: false }
        )
        markStatus(
          stopped
            ? { status: 'cancelled', broadcast_id: broadcast.id, error: 'Stopped while sending' }
            : { status: 'done', broadcast_id: broadcast.id }
        )
        send(IPC.onSendDone, { account: s.account, broadcast, stopped })
        if (s.media_path && existsSync(s.media_path)) {
          try {
            rmSync(s.media_path)
          } catch {
            /* ignore */
          }
        }
      } catch (err) {
        markStatus({ status: 'failed', error: err instanceof Error ? err.message : String(err) })
      }
    }
  } finally {
    schedulerBusy = false
  }
}

let schedulerTimer: ReturnType<typeof setInterval> | null = null
function startScheduler(): void {
  if (schedulerTimer) return
  // Check every 20s. Fine granularity isn't needed — a broadcast takes minutes anyway.
  schedulerTimer = setInterval(() => void tickScheduler(), 20000)
  void tickScheduler()
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 720,
    minHeight: 560,
    show: false,
    autoHideMenuBar: true,
    title: 'CipherSchools Broadcast',
    backgroundColor: '#FAFAF8',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow?.show())

  mainWindow.webContents.setWindowOpenHandler((details) => {
    void shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    void mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

/** Merge freshly-pulled groups into the registry, preserving friendly display names. */
function mergeGroups(account: AccountId, raw: { whatsapp_group_id: string; name: string }[]): void {
  store.update(account, (a) => {
    const byWid = new Map(a.groups.map((g) => [g.whatsapp_group_id, g]))
    for (const r of raw) {
      const existing = byWid.get(r.whatsapp_group_id)
      if (existing) {
        // keep the user's friendly display_name; do not overwrite
        continue
      }
      a.groups.push({
        id: uid('g'),
        whatsapp_group_id: r.whatsapp_group_id,
        display_name: r.name
      })
    }
  })
  store.syncAllGroupsList(account)
}

function registerIpc(): void {
  ipcMain.handle(IPC.getData, (): AllData => store.all())

  ipcMain.handle(IPC.linkAccount, async (_e, account: AccountId) => {
    await wa.start(account)
    return store.account(account)
  })

  ipcMain.handle(IPC.cancelLink, async (_e, account: AccountId) => {
    await wa.destroy(account)
    const wasEverLinked = store.account(account).groups.length > 0
    const status: SessionStatus = wasEverLinked ? 'needs_relink' : 'not_linked'
    store.update(account, (a) => {
      a.status = status
    })
    send(IPC.onStatus, { account, status })
    return store.account(account)
  })

  ipcMain.handle(IPC.logout, async (_e, account: AccountId) => {
    await wa.logout(account)
    // Logging out wipes the account's saved data so a new login starts clean.
    clearAccountData(account)
    return store.account(account)
  })

  ipcMain.handle(IPC.refreshGroups, async (_e, account: AccountId) => {
    const raw = await wa.fetchGroups(account)
    mergeGroups(account, raw)
    return store.account(account)
  })

  ipcMain.handle(
    IPC.renameGroup,
    (_e, account: AccountId, groupId: string, name: string) => {
      const clean = name.trim()
      if (clean) {
        store.update(account, (a) => {
          const g = a.groups.find((x) => x.id === groupId)
          if (g) g.display_name = clean
        })
      }
      return store.account(account)
    }
  )

  ipcMain.handle(IPC.saveList, (_e, account: AccountId, list: Partial<List>) => {
    const name = (list.name || '').trim()
    if (!name) return store.account(account)
    store.update(account, (a) => {
      if (list.id) {
        const existing = a.lists.find((l) => l.id === list.id)
        if (existing) {
          existing.name = name
          existing.group_ids = list.group_ids || []
        }
      } else {
        a.lists.push({ id: uid('l'), name, group_ids: list.group_ids || [] })
      }
    })
    return store.account(account)
  })

  ipcMain.handle(IPC.deleteList, (_e, account: AccountId, listId: string) => {
    store.update(account, (a) => {
      const target = a.lists.find((l) => l.id === listId)
      // "All Groups" is the maintained registry list and can't be deleted.
      if (target && target.name !== 'All Groups') {
        a.lists = a.lists.filter((l) => l.id !== listId)
        // If the deleted list was the default, fall back to "All Groups".
        if (a.defaultListId === listId) {
          const allGroups = a.lists.find((l) => l.name === 'All Groups')
          a.defaultListId = (allGroups || a.lists[0])?.id
        }
      }
    })
    return store.account(account)
  })

  ipcMain.handle(IPC.setDefaultList, (_e, account: AccountId, listId: string) => {
    store.update(account, (a) => {
      if (a.lists.some((l) => l.id === listId)) a.defaultListId = listId
    })
    return store.account(account)
  })

  ipcMain.handle(IPC.pickFile, async (_e, kind: 'image' | 'pdf') => {
    if (!mainWindow) return null
    const filters =
      kind === 'image'
        ? [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'] }]
        : [{ name: 'PDF', extensions: ['pdf'] }]
    const res = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters
    })
    if (res.canceled || !res.filePaths.length) return null
    const path = res.filePaths[0]
    return { path, name: path.split(/[\\/]/).pop() || 'attachment' }
  })

  ipcMain.handle(IPC.sendBroadcast, async (_e, req: SendRequest) => {
    const { broadcast } = await runBroadcast(req, { streamToModal: true })
    return broadcast
  })

  ipcMain.handle(IPC.stopBroadcast, (_e, account: AccountId) => {
    wa.requestAbort(account)
  })

  ipcMain.handle(IPC.scheduleBroadcast, (_e, req: ScheduleRequest) => createSchedule(req))

  ipcMain.handle(IPC.cancelSchedule, (_e, { account, id }: { account: AccountId; id: string }) => {
    cancelSchedule(account, id)
  })

  ipcMain.handle(IPC.openExternal, (_e, url: string) => shell.openExternal(url))
}

/** On launch, auto-reconnect any account that was previously linked. */
function autoReconnect(): void {
  for (const account of ['business', 'personal'] as AccountId[]) {
    const a = store.account(account)
    if (a.status === 'active' || a.status === 'needs_relink') {
      wa.start(account).catch((err) => console.error(`[main] autoReconnect ${account}`, err))
    }
  }
}

function applyCsp(): void {
  const isDev = Boolean(process.env['ELECTRON_RENDERER_URL'])
  const csp = isDev
    ? "default-src 'self' 'unsafe-inline' data: blob: ws://localhost:* http://localhost:*; " +
      "img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "font-src 'self' https://fonts.gstatic.com; script-src 'self' 'unsafe-inline' http://localhost:*"
    : "default-src 'self'; img-src 'self' data: blob:; " +
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "font-src 'self' https://fonts.gstatic.com; script-src 'self'"
  session.defaultSession.webRequest.onHeadersReceived((details, cb) => {
    cb({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [csp]
      }
    })
  })
}

app.whenReady().then(() => {
  applyCsp()
  registerIpc()
  createWindow()
  autoReconnect()
  startScheduler()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// Clean shutdown is critical for session persistence: closing the hidden Chrome
// gracefully lets it flush WhatsApp's saved login to disk. If the browser is killed
// mid-write (the old behaviour), the session is corrupted and the app asks to re-link
// on the next launch. So we WAIT for the browser(s) to close before the process exits —
// on quit (Cmd+Q / window close) and on Ctrl+C / kill from the dev server.
let shuttingDown = false
async function shutdownAndExit(): Promise<void> {
  if (shuttingDown) return
  shuttingDown = true
  if (schedulerTimer) clearInterval(schedulerTimer)
  try {
    await wa.shutdown()
  } catch (err) {
    console.warn('[main] shutdown error', err)
  }
  app.exit(0)
}

app.on('before-quit', (e) => {
  if (shuttingDown) return
  e.preventDefault()
  void shutdownAndExit()
})
process.on('SIGINT', () => void shutdownAndExit())
process.on('SIGTERM', () => void shutdownAndExit())
