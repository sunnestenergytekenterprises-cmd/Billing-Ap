import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { electronAPI } from '@renderer/utils/electron'

export interface Company {
  id: number
  name: string
  trade_name: string | null
  gstin: string | null
  pan: string | null
  address: string | null
  city: string | null
  state: string | null
  pincode: string | null
  phone: string | null
  email: string | null
  website: string | null
  logo_path: string | null
  invoice_prefix: string
  invoice_start_number: number
  gst_type: 'regular' | 'composition' | 'unregistered'
  is_active: number
  created_at: string
  updated_at: string
}

interface CompanyState {
  companies: Company[]
  currentCompany: Company | null
  isLoading: boolean
  loadCompanies: () => Promise<void>
  setCurrentCompany: (company: Company | null) => void
  createCompany: (data: Partial<Company>) => Promise<Company>
  updateCompany: (id: number, data: Partial<Company>) => Promise<void>
  deleteCompany: (id: number) => Promise<void>
}

export const useCompanyStore = create<CompanyState>()(
  persist(
    (set, get) => ({
      companies: [],
      currentCompany: null,
      isLoading: false,

      loadCompanies: async () => {
        set({ isLoading: true })
        try {
          const result = await electronAPI.db.query('SELECT * FROM companies WHERE is_active = 1 ORDER BY created_at DESC')
          const companies = result.rows as Company[]
          set({ companies, isLoading: false })

          // Auto-select first company if none selected
          if (companies.length > 0 && !get().currentCompany) {
            set({ currentCompany: companies[0] })
          }
        } catch (error) {
          console.error('Failed to load companies:', error)
          set({ isLoading: false })
        }
      },

      setCurrentCompany: (company) => {
        set({ currentCompany: company })
      },

      createCompany: async (data) => {
        const now = new Date().toISOString()
        const result = await electronAPI.db.run(
          `INSERT INTO companies (name, trade_name, gstin, pan, address, city, state, pincode, phone, email, website, invoice_prefix, invoice_start_number, gst_type, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            data.name,
            data.trade_name || null,
            data.gstin || null,
            data.pan || null,
            data.address || null,
            data.city || null,
            data.state || null,
            data.pincode || null,
            data.phone || null,
            data.email || null,
            data.website || null,
            data.invoice_prefix || 'INV',
            data.invoice_start_number || 1,
            data.gst_type || 'regular',
            now,
            now,
          ]
        )

        const newCompany: Company = {
          id: Number(result.lastInsertRowid),
          name: data.name!,
          trade_name: data.trade_name || null,
          gstin: data.gstin || null,
          pan: data.pan || null,
          address: data.address || null,
          city: data.city || null,
          state: data.state || null,
          pincode: data.pincode || null,
          phone: data.phone || null,
          email: data.email || null,
          website: data.website || null,
          logo_path: null,
          invoice_prefix: data.invoice_prefix || 'INV',
          invoice_start_number: data.invoice_start_number || 1,
          gst_type: data.gst_type || 'regular',
          is_active: 1,
          created_at: now,
          updated_at: now,
        }

        set(state => ({
          companies: [newCompany, ...state.companies],
          currentCompany: newCompany,
        }))

        return newCompany
      },

      updateCompany: async (id, data) => {
        const fields = Object.keys(data).filter(k => k !== 'id' && k !== 'created_at')
        const values = fields.map(f => data[f as keyof Company])
        const setClause = fields.map(f => `${f} = ?`).join(', ')

        await electronAPI.db.run(
          `UPDATE companies SET ${setClause}, updated_at = ? WHERE id = ?`,
          [...values, new Date().toISOString(), id]
        )

        set(state => ({
          companies: state.companies.map(c => c.id === id ? { ...c, ...data, updated_at: new Date().toISOString() } : c),
          currentCompany: state.currentCompany?.id === id ? { ...state.currentCompany, ...data, updated_at: new Date().toISOString() } : state.currentCompany,
        }))
      },

      deleteCompany: async (id) => {
        await electronAPI.db.run('UPDATE companies SET is_active = 0 WHERE id = ?', [id])
        set(state => ({
          companies: state.companies.filter(c => c.id !== id),
          currentCompany: state.currentCompany?.id === id ? null : state.currentCompany,
        }))
      },
    }),
    {
      name: 'company-storage',
      partialize: (state) => ({ currentCompany: state.currentCompany }),
    }
  )
)