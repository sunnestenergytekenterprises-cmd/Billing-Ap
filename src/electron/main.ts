import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron'
import { join } from 'path'
import { autoUpdater } from 'electron-updater'
import { DatabaseManager } from '@main/database/DatabaseManager'
import { IPC_CHANNELS } from '@shared/constants/ipc'

let mainWindow: BrowserWindow | null = null
let dbManager: DatabaseManager | null = null

const isDev = process.env.NODE_ENV === 'development'
const VITE_DEV_SERVER_URL = 'http://localhost:5173'

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    icon: join(__dirname, '../../build/icon.png'),
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#ffffff',
      symbolColor: '#1f2937',
      height: 40,
    },
    show: false,
  })

  if (isDev) {
    mainWindow.loadURL(VITE_DEV_SERVER_URL)
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  return mainWindow
}

async function initializeDatabase() {
  const userDataPath = app.getPath('userData')
  const dbPath = join(userDataPath, 'billing.db')
  dbManager = new DatabaseManager(dbPath)
  await dbManager.initialize()
  return dbManager
}

app.whenReady().then(async () => {
  await initializeDatabase()
  createWindow()

  autoUpdater.checkForUpdatesAndNotify()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    dbManager?.close()
    app.quit()
  }
})

// IPC Handlers
ipcMain.handle(IPC_CHANNELS.DB_QUERY, async (_, query: string, params?: any[]) => {
  if (!dbManager) throw new Error('Database not initialized')
  return dbManager.query(query, params)
})

ipcMain.handle(IPC_CHANNELS.DB_RUN, async (_, query: string, params?: any[]) => {
  if (!dbManager) throw new Error('Database not initialized')
  return dbManager.run(query, params)
})

ipcMain.handle(IPC_CHANNELS.DB_TRANSACTION, async (_, queries: { query: string; params?: any[] }[]) => {
  if (!dbManager) throw new Error('Database not initialized')
  return dbManager.transaction(queries)
})

ipcMain.handle(IPC_CHANNELS.APP_GET_VERSION, () => app.getVersion())

ipcMain.handle(IPC_CHANNELS.APP_GET_PATH, (_, name: string) => app.getPath(name as any))

ipcMain.handle(IPC_CHANNELS.DIALOG_OPEN, async (_, options: Electron.OpenDialogOptions) => {
  if (!mainWindow) return { canceled: true, filePaths: [] }
  return dialog.showOpenDialog(mainWindow, options)
})

ipcMain.handle(IPC_CHANNELS.DIALOG_SAVE, async (_, options: Electron.SaveDialogOptions) => {
  if (!mainWindow) return { canceled: true, filePath: '' }
  return dialog.showSaveDialog(mainWindow, options)
})

ipcMain.handle(IPC_CHANNELS.SHELL_OPEN_EXTERNAL, async (_, url: string) => {
  return shell.openExternal(url)
})

// Window controls
ipcMain.on(IPC_CHANNELS.WINDOW_MINIMIZE, () => mainWindow?.minimize())
ipcMain.on(IPC_CHANNELS.WINDOW_MAXIMIZE, () => {
  if (mainWindow?.isMaximized()) mainWindow.unmaximize()
  else mainWindow?.maximize()
})
ipcMain.on(IPC_CHANNELS.WINDOW_CLOSE, () => mainWindow?.close())

export { dbManager }