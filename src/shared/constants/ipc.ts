export const IPC_CHANNELS = {
  // Database
  DB_QUERY: 'db:query',
  DB_RUN: 'db:run',
  DB_TRANSACTION: 'db:transaction',

  // App
  APP_GET_VERSION: 'app:get-version',
  APP_GET_PATH: 'app:get-path',

  // Dialogs
  DIALOG_OPEN: 'dialog:open',
  DIALOG_SAVE: 'dialog:save',

  // Shell
  SHELL_OPEN_EXTERNAL: 'shell:open-external',

  // Window
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_MAXIMIZE: 'window:maximize',
  WINDOW_CLOSE: 'window:close',
} as const

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS]