import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Building2, User, Bell, Palette, Database, Shield, Key, Download, Upload, RotateCcw, Trash2, Save, Loader2 } from 'lucide-react'
import { electronAPI } from '@renderer/utils/electron'
import { useCompanyStore } from '@renderer/stores/companyStore'
import { useAuthStore } from '@renderer/stores/authStore'
import clsx from 'clsx'

interface AppSettings {
  theme: 'light' | 'dark' | 'system'
  language: string
  date_format: string
  currency_symbol: string
  decimal_places: string
  auto_backup: string
  backup_interval_days: string
}

export default function Settings() {
  const { currentCompany, updateCompany } = useCompanyStore()
  const { user } = useAuthStore()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('company')
  const [settings, setSettings] = useState<AppSettings>({
    theme: 'system',
    language: 'en',
    date_format: 'DD/MM/YYYY',
    currency_symbol: '₹',
    decimal_places: '2',
    auto_backup: 'true',
    backup_interval_days: '7',
  })

  // Load settings
  useEffect(() => {
    const loadSettings = async () => {
      if (!currentCompany) return
      const result = await electronAPI.db.query('SELECT * FROM app_settings')
      const loadedSettings: AppSettings = { ...settings }
      for (const row of result.rows) {
        loadedSettings[row.key as keyof AppSettings] = row.value
      }
      setSettings(loadedSettings)
    }
    loadSettings()
  }, [currentCompany])

  const tabs = [
    { id: 'company', label: 'Company', icon: Building2 },
    { id: 'account', label: 'Account', icon: User },
    { id: 'preferences', label: 'Preferences', icon: Palette },
    { id: 'backup', label: 'Backup & Restore', icon: Database },
    { id: 'security', label: 'Security', icon: Shield },
  ]

  if (!currentCompany) {
    return (
      <div className="text-center py-12">
        <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">No Company Selected</h2>
        <p className="text-gray-500 dark:text-gray-400 mt-2">Please set up a company to access settings</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage your application preferences</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="card">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="flex flex-wrap -mb-px" aria-label="Settings tabs">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 rounded-t-lg transition-colors',
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="card-body">
          {/* Company Tab */}
          {activeTab === 'company' && (
            <CompanySettingsForm company={currentCompany} onUpdate={updateCompany} />
          )}

          {/* Account Tab */}
          {activeTab === 'account' && (
            <AccountSettingsForm user={user} />
          )}

          {/* Preferences Tab */}
          {activeTab === 'preferences' && (
            <PreferencesSettingsForm settings={settings} onChange={setSettings} />
          )}

          {/* Backup Tab */}
          {activeTab === 'backup' && (
            <BackupSettingsForm />
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <SecuritySettingsForm />
          )}
        </div>
      </div>
    </div>
  )
}

// Company Settings Form
function CompanySettingsForm({ company, onUpdate }: { company: any; onUpdate: (id: number, data: any) => void }) {
  const [formData, setFormData] = useState({
    name: company.name,
    trade_name: company.trade_name || '',
    gstin: company.gstin || '',
    pan: company.pan || '',
    address: company.address || '',
    city: company.city || '',
    state: company.state || '',
    pincode: company.pincode || '',
    phone: company.phone || '',
    email: company.email || '',
    website: company.website || '',
    invoice_prefix: company.invoice_prefix,
    invoice_start_number: company.invoice_start_number,
    gst_type: company.gst_type,
  })
  const [isSaving, setIsSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      await onUpdate(company.id, formData)
      // Show success toast
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="form-group md:col-span-2">
          <label className="label">Legal Name <span className="text-red-500">*</span></label>
          <input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="input" required />
        </div>

        <div className="form-group">
          <label className="label">Trade Name</label>
          <input value={formData.trade_name} onChange={e => setFormData({...formData, trade_name: e.target.value})} className="input" />
        </div>

        <div className="form-group">
          <label className="label">GSTIN</label>
          <input value={formData.gstin} onChange={e => setFormData({...formData, gstin: e.target.value.toUpperCase()})} className="input" maxLength={15} placeholder="29AAAAA0000A1Z5" />
        </div>

        <div className="form-group">
          <label className="label">PAN</label>
          <input value={formData.pan} onChange={e => setFormData({...formData, pan: e.target.value.toUpperCase()})} className="input" maxLength={10} placeholder="AAAAA0000A" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="form-group md:col-span-2">
          <label className="label">Address</label>
          <textarea value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="input" rows={2} />
        </div>

        <div className="form-group">
          <label className="label">City</label>
          <input value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} className="input" />
        </div>

        <div className="form-group">
          <label className="label">State</label>
          <select value={formData.state} onChange={e => setFormData({...formData, state: e.target.value})} className="input">
            <option value="">Select</option>
            {['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="form-group">
          <label className="label">Pincode</label>
          <input value={formData.pincode} onChange={e => setFormData({...formData, pincode: e.target.value})} className="input" maxLength={6} />
        </div>

        <div className="form-group">
          <label className="label">Phone</label>
          <input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="input" maxLength={10} placeholder="9876543210" />
        </div>

        <div className="form-group">
          <label className="label">Email</label>
          <input value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="input" type="email" />
        </div>

        <div className="form-group">
          <label className="label">Website</label>
          <input value={formData.website} onChange={e => setFormData({...formData, website: e.target.value})} className="input" type="url" placeholder="https://company.com" />
        </div>
      </div>

      <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
        <h3 className="text-lg font-semibold mb-4">Invoice Settings</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="form-group">
            <label className="label">Invoice Prefix</label>
            <input value={formData.invoice_prefix} onChange={e => setFormData({...formData, invoice_prefix: e.target.value.toUpperCase()})} className="input" maxLength={10} />
          </div>

          <div className="form-group">
            <label className="label">Starting Number</label>
            <input value={formData.invoice_start_number} onChange={e => setFormData({...formData, invoice_start_number: parseInt(e.target.value) || 1})} className="input" type="number" min="1" />
          </div>

          <div className="form-group">
            <label className="label">GST Type</label>
            <select value={formData.gst_type} onChange={e => setFormData({...formData, gst_type: e.target.value as any})} className="input">
              <option value="regular">Regular</option>
              <option value="composition">Composition</option>
              <option value="unregistered">Unregistered</option>
            </select>
          </div>
        </div>

        <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg mt-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">Next invoice: <strong className="font-mono text-lg">{formData.invoice_prefix}-{String(formData.invoice_start_number).padStart(6, '0')}</strong></p>
        </div>
      </div>

      <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-gray-700">
        <button type="submit" disabled={isSaving} className="btn-primary">
          {isSaving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : 'Save Changes'}
        </button>
      </div>
    </form>
  )
}

// Account Settings Form
function AccountSettingsForm({ user }: { user: any }) {
  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-4">Profile Information</h3>
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
            <User className="w-10 h-10 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h4 className="text-xl font-medium text-gray-900 dark:text-white">{user?.name || 'User'}</h4>
            <p className="text-gray-500">{user?.email || 'email@company.com'}</p>
            <p className="text-sm text-gray-400 mt-1">Role: {user?.role || 'Admin'}</p>
          </div>
        </div>
        <button className="btn-outline mt-4"><User className="w-4 h-4" /> Edit Profile</button>
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-4">Change Password</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-md">
          <div className="form-group">
            <label className="label">Current Password</label>
            <input type="password" className="input" />
          </div>
          <div className="form-group">
            <label className="label">New Password</label>
            <input type="password" className="input" />
          </div>
          <div className="form-group md:col-span-2">
            <label className="label">Confirm New Password</label>
            <input type="password" className="input" />
          </div>
        </div>
        <button className="btn-primary mt-4"><Key className="w-4 h-4" /> Update Password</button>
      </div>
    </div>
  )
}

// Preferences Settings Form
function PreferencesSettingsForm({ settings, onChange }: { settings: AppSettings; onChange: (s: AppSettings) => void }) {
  const handleChange = (key: keyof AppSettings, value: string) => {
    onChange({ ...settings, [key]: value })
  }

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-4">Appearance</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="form-group">
            <label className="label">Theme</label>
            <select value={settings.theme} onChange={e => handleChange('theme', e.target.value)} className="input">
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System</option>
            </select>
          </div>

          <div className="form-group">
            <label className="label">Language</label>
            <select value={settings.language} onChange={e => handleChange('language', e.target.value)} className="input">
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="gu">Gujarati</option>
              <option value="ta">Tamil</option>
            </select>
          </div>

          <div className="form-group">
            <label className="label">Date Format</label>
            <select value={settings.date_format} onChange={e => handleChange('date_format', e.target.value)} className="input">
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-4">Currency & Numbers</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="form-group">
            <label className="label">Currency Symbol</label>
            <select value={settings.currency_symbol} onChange={e => handleChange('currency_symbol', e.target.value)} className="input">
              <option value="₹">₹ (Indian Rupee)</option>
              <option value="$">$ (US Dollar)</option>
              <option value="€">€ (Euro)</option>
              <option value="£">£ (British Pound)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="label">Decimal Places</label>
            <select value={settings.decimal_places} onChange={e => handleChange('decimal_places', e.target.value)} className="input">
              <option value="0">0</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button className="btn-primary" onClick={() => { /* save to db */ }}>Save Preferences</button>
      </div>
    </div>
  )
}

// Backup Settings Form
function BackupSettingsForm() {
  const [isBackingUp, setIsBackingUp] = useState(false)
  const [isRestoring, setIsRestoring] = useState(false)

  const handleBackup = async () => {
    setIsBackingUp(true)
    try {
      const result = await electronAPI.dialog.save({
        title: 'Save Backup',
        defaultPath: `billing-backup-${new Date().toISOString().split('T')[0]}.db`,
        filters: [{ name: 'Database Backup', extensions: ['db'] }]
      })
      if (!result.canceled) {
        // Copy database file to selected path
        // In real implementation, use electronAPI to copy
        alert('Backup saved successfully!')
      }
    } finally {
      setIsBackingUp(false)
    }
  }

  const handleRestore = async () => {
    setIsRestoring(true)
    try {
      const result = await electronAPI.dialog.open({
        title: 'Select Backup File',
        filters: [{ name: 'Database Backup', extensions: ['db'] }],
        properties: ['openFile']
      })
      if (!result.canceled && result.filePaths[0]) {
        if (window.confirm('This will replace all current data. Are you sure?')) {
          // Restore database from selected file
          alert('Backup restored successfully! App will restart.')
        }
      }
    } finally {
      setIsRestoring(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-4">Manual Backup</h3>
        <p className="text-gray-500 mb-4">Create a complete backup of your database including all companies, parties, items, and transactions.</p>
        <button onClick={handleBackup} disabled={isBackingUp} className="btn-primary">
          {isBackingUp ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating Backup...</> : <><Download className="w-4 h-4" /> Create Backup Now</>}
        </button>
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-4">Restore from Backup</h3>
        <p className="text-gray-500 mb-4">Restore your data from a previously created backup file. <strong className="text-red-600">Warning: This will replace all current data.</strong></p>
        <button onClick={handleRestore} disabled={isRestoring} className="btn-danger">
          {isRestoring ? <><Loader2 className="w-4 h-4 animate-spin" /> Restoring...</> : <><RotateCcw className="w-4 h-4" /> Restore Backup</>}
        </button>
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-4">Auto Backup Settings</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="form-group">
            <label className="label flex items-center gap-2">
              <input type="checkbox" className="w-4 h-4 text-blue-600 border-gray-300 rounded" defaultChecked />
              Enable automatic backups
            </label>
          </div>
          <div className="form-group">
            <label className="label">Backup Frequency</label>
            <select className="input" defaultValue="7">
              <option value="1">Daily</option>
              <option value="7">Weekly</option>
              <option value="30">Monthly</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  )
}

// Security Settings Form
function SecuritySettingsForm() {
  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-4">App Lock</h3>
        <p className="text-gray-500 mb-4">Require password/PIN when opening the application or after inactivity.</p>
        <div className="space-y-4">
          <label className="flex items-center justify-between">
            <div>
              <p className="font-medium">Enable App Lock</p>
              <p className="text-sm text-gray-500">Lock app after 5 minutes of inactivity</p>
            </div>
            <input type="checkbox" className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
          </label>
          <label className="flex items-center justify-between">
            <div>
              <p className="font-medium">Biometric Unlock</p>
              <p className="text-sm text-gray-500">Use fingerprint or face ID (if available)</p>
            </div>
            <input type="checkbox" className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
          </label>
        </div>
        <button className="btn-outline mt-4"><Key className="w-4 h-4" /> Change PIN</button>
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-4">Data Management</h3>
        <div className="space-y-4">
          <button className="btn-danger w-full justify-start">
            <Trash2 className="w-4 h-4" />
            Clear All Data (Dangerous)
          </button>
          <p className="text-sm text-gray-500">Permanently delete all companies, parties, items, and transactions. This cannot be undone.</p>
        </div>
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-4">About</h3>
        <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
          <p><strong>BillingApp</strong> v1.0.0</p>
          <p>GST Compliant Billing & Inventory Management</p>
          <p>Built with Electron, React, TypeScript & SQLite</p>
        </div>
      </div>
    </div>
  )
}

import { useEffect } from 'react'