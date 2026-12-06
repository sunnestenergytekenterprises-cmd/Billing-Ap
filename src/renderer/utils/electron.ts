declare global {
  interface Window {
    electronAPI: {
      db: {
        query: (sql: string, params?: any[]) => Promise<{ rows: any[]; changes: number; lastInsertRowid: number | bigint }>
        run: (sql: string, params?: any[]) => Promise<{ rows: any[]; changes: number; lastInsertRowid: number | bigint }>
        transaction: (queries: { query: string; params?: any[] }[]) => Promise<{ rows: any[]; changes: number; lastInsertRowid: number | bigint }>
      }
      app: {
        getVersion: () => Promise<string>
        getPath: (name: string) => Promise<string>
      }
      dialog: {
        open: (options: Electron.OpenDialogOptions) => Promise<{ canceled: boolean; filePaths: string[] }>
        save: (options: Electron.SaveDialogOptions) => Promise<{ canceled: boolean; filePath: string }>
      }
      shell: {
        openExternal: (url: string) => Promise<{ success: boolean }>
      }
      window: {
        minimize: () => void
        maximize: () => void
        close: () => void
      }
      on: (channel: string, callback: (...args: any[]) => void) => void
      off: (channel: string, callback: (...args: any[]) => void) => void
    }
  }
}

export const electronAPI = window.electronAPI