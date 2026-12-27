import type {
  AccountId,
  AllData,
  MediaType,
  SendResult
} from '../../../shared/types'

export type Screen = 'send' | 'lists' | 'groups' | 'history' | 'scheduled' | 'account'

export interface Composer {
  listId: string
  text: string
  mediaType: MediaType
  mediaName: string
  mediaPath: string | null
  scheduleAt: string // datetime-local value for scheduling; '' means send now
}

export interface EditorDraft {
  id: string | null
  name: string
  groupIds: string[]
}

export interface SendUIState {
  open: boolean
  active: boolean
  done: boolean
  stopping: boolean // a stop was requested, waiting for the current group to finish
  stopped: boolean // the broadcast was stopped before all groups were sent
  current: number
  total: number
  results: SendResult[]
  listName: string
}

export interface QrUIState {
  account: AccountId
  dataUrl: string | null
  connecting: boolean
}

export interface AppState {
  account: AccountId
  screen: Screen
  data: AllData
  loading: boolean
  composer: Composer
  preview: boolean
  send: SendUIState
  editor: EditorDraft | null
  editingGroup: string | null
  renameDraft: string
  syncing: boolean
  historySearch: string
  expandedHistory: string | null
  qr: QrUIState | null
  isMobile: boolean
  mobileNav: boolean
  banner: { kind: 'error' | 'info'; text: string } | null
}

export interface AppActions {
  setAccount(acc: AccountId): void
  go(screen: Screen): void
  openNav(): void
  closeNav(): void

  onListChange(listId: string): void
  onText(text: string): void
  attach(kind: 'image' | 'pdf'): Promise<void>
  clearMedia(): void

  openPreview(): void
  closePreview(): void
  confirmSend(): Promise<void>
  stopSend(): Promise<void>
  closeSend(): void
  viewInHistory(): void

  onScheduleAt(v: string): void
  scheduleBroadcast(): Promise<void>
  cancelSchedule(id: string): Promise<void>
  stopSchedule(id: string): Promise<void>

  newList(): void
  editList(id: string): void
  cancelEditor(): void
  onEditorName(name: string): void
  toggleEditorGroup(gid: string): void
  saveEditor(): Promise<void>
  deleteList(listId: string): Promise<void>
  setDefaultList(listId: string): Promise<void>

  refreshGroups(): Promise<void>
  startRename(id: string): void
  onRenameInput(v: string): void
  saveRename(): Promise<void>
  cancelRename(): void

  onHistorySearch(v: string): void
  toggleHistory(id: string): void

  startLink(acc: AccountId): Promise<void>
  cancelQr(): Promise<void>
  logout(acc: AccountId): Promise<void>
  dismissBanner(): void
}

export interface AppCtx {
  state: AppState
  actions: AppActions
}
