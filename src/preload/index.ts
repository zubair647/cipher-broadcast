import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/ipc'
import type {
  AccountData,
  AccountId,
  AllData,
  Broadcast,
  List,
  QrEvent,
  ScheduledBroadcast,
  ScheduleRequest,
  SendDone,
  SendProgress,
  SendRequest,
  StatusEvent
} from '../shared/types'

const api = {
  getData: (): Promise<AllData> => ipcRenderer.invoke(IPC.getData),

  linkAccount: (account: AccountId): Promise<AccountData> =>
    ipcRenderer.invoke(IPC.linkAccount, account),
  cancelLink: (account: AccountId): Promise<AccountData> =>
    ipcRenderer.invoke(IPC.cancelLink, account),
  logout: (account: AccountId): Promise<AccountData> => ipcRenderer.invoke(IPC.logout, account),

  refreshGroups: (account: AccountId): Promise<AccountData> =>
    ipcRenderer.invoke(IPC.refreshGroups, account),
  renameGroup: (account: AccountId, groupId: string, name: string): Promise<AccountData> =>
    ipcRenderer.invoke(IPC.renameGroup, account, groupId, name),

  saveList: (account: AccountId, list: Partial<List>): Promise<AccountData> =>
    ipcRenderer.invoke(IPC.saveList, account, list),
  deleteList: (account: AccountId, listId: string): Promise<AccountData> =>
    ipcRenderer.invoke(IPC.deleteList, account, listId),
  setDefaultList: (account: AccountId, listId: string): Promise<AccountData> =>
    ipcRenderer.invoke(IPC.setDefaultList, account, listId),

  sendBroadcast: (req: SendRequest): Promise<Broadcast> =>
    ipcRenderer.invoke(IPC.sendBroadcast, req),
  stopBroadcast: (account: AccountId): Promise<void> =>
    ipcRenderer.invoke(IPC.stopBroadcast, account),

  scheduleBroadcast: (req: ScheduleRequest): Promise<ScheduledBroadcast> =>
    ipcRenderer.invoke(IPC.scheduleBroadcast, req),
  cancelSchedule: (account: AccountId, id: string): Promise<void> =>
    ipcRenderer.invoke(IPC.cancelSchedule, { account, id }),

  pickFile: (kind: 'image' | 'pdf'): Promise<{ path: string; name: string } | null> =>
    ipcRenderer.invoke(IPC.pickFile, kind),

  openExternal: (url: string): Promise<void> => ipcRenderer.invoke(IPC.openExternal, url),

  // --- event subscriptions (return an unsubscribe fn) ---
  onQr: (cb: (e: QrEvent) => void): (() => void) => {
    const h = (_: unknown, payload: QrEvent): void => cb(payload)
    ipcRenderer.on(IPC.onQr, h)
    return () => ipcRenderer.removeListener(IPC.onQr, h)
  },
  onStatus: (cb: (e: StatusEvent) => void): (() => void) => {
    const h = (_: unknown, payload: StatusEvent): void => cb(payload)
    ipcRenderer.on(IPC.onStatus, h)
    return () => ipcRenderer.removeListener(IPC.onStatus, h)
  },
  onSendProgress: (cb: (e: SendProgress) => void): (() => void) => {
    const h = (_: unknown, payload: SendProgress): void => cb(payload)
    ipcRenderer.on(IPC.onSendProgress, h)
    return () => ipcRenderer.removeListener(IPC.onSendProgress, h)
  },
  onSendDone: (cb: (e: SendDone) => void): (() => void) => {
    const h = (_: unknown, payload: SendDone): void => cb(payload)
    ipcRenderer.on(IPC.onSendDone, h)
    return () => ipcRenderer.removeListener(IPC.onSendDone, h)
  },
  onDataReset: (cb: (e: { account: AccountId; data: AccountData }) => void): (() => void) => {
    const h = (_: unknown, payload: { account: AccountId; data: AccountData }): void => cb(payload)
    ipcRenderer.on(IPC.onDataReset, h)
    return () => ipcRenderer.removeListener(IPC.onDataReset, h)
  },
  onScheduleUpdate: (
    cb: (e: { account: AccountId; schedules: ScheduledBroadcast[] }) => void
  ): (() => void) => {
    const h = (_: unknown, payload: { account: AccountId; schedules: ScheduledBroadcast[] }): void =>
      cb(payload)
    ipcRenderer.on(IPC.onScheduleUpdate, h)
    return () => ipcRenderer.removeListener(IPC.onScheduleUpdate, h)
  }
}

export type Api = typeof api

contextBridge.exposeInMainWorld('api', api)
