import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '@shared/constants/ipc'

contextBridge.exposeInMainWorld('electronAPI', {
  // Database
  db: {
    query: (sql: string, params?: any[]) => ipcRenderer.invoke(IPC_CHANNELS.DB_QUERY, sql, params),
    run: (sql: string, params?: any[]) => ipcRenderer.invoke(IPC_CHANNELS.DB_RUN, sql, params),
    transaction: (queries: { query: string; params?: any[] }[]) => ipcRenderer.invoke(IPC_CHANNELS.DB_TRANSACTION, queries),
  },

  // App
  app: {
    getVersion: () => ipcRenderer.invoke(IPC_CHANNELS.APP_GET_VERSION),
    getPath: (name: string) => ipcRenderer.invoke(IPC_CHANNELS.APP_GET_PATH, name),
  },

  // Dialogs
  dialog: {
    open: (options: Electron.OpenDialogOptions) => ipcRenderer.invoke(IPC_CHANNELS.DIALOG_OPEN, options),
    save: (options: Electron.SaveDialogOptions) => ipcRenderer.invoke(IPC_CHANNELS.DIALOG_SAVE, options),
  },

  // Shell
  shell: {
    openExternal: (url: string) => ipcRenderer.invoke(IPC_CHANNELS.SHELL_OPEN_EXTERNAL, url),
  },

  // Window controls
  window: {
    minimize: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_MINIMIZE),
    maximize: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_MAXIMIZE),
    close: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_CLOSE),
  },

  // Event listeners
  on: (channel: string, callback: (...args: any[]) => void) => {
    const validChannels = [
      'menu-new-invoice',
      'menu-new-party',
      'menu-new-item',
      'sync-status',
    ]
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (_event, ...args) => callback(...args))
    }
  },
  off: (channel: string, callback: (...args: any[]) => void) => {
    ipcRenderer.removeListener(channel, callback)
  },
})

declare global {
  interface Window {
    electronAPI: ReturnType<typeof contextBridge.exposeInMainWorld>
  }
}