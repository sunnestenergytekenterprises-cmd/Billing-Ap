import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Filter, MoreVertical, Edit, Trash2, Eye, Download, Upload } from 'lucide-react'
import { electronAPI } from '@renderer/utils/electron'
import { useCompanyStore } from '@renderer/stores/companyStore'
import { DataTable } from '@renderer/components/DataTable'
import { PartyFormModal } from '@renderer/components/PartyFormModal'
import clsx from 'clsx'

interface Party {
  id: number
  company_id: number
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
  contact_person: string | null
  party_type: 'customer' | 'supplier' | 'both'
  credit_limit: number
  credit_days: number
  opening_balance: number
  opening_balance_type: 'dr' | 'cr'
  is_active: number
  created_at: string
  updated_at: string
}

const PARTY_TYPE_LABELS: Record<string, string> = {
  customer: 'Customer',
  supplier: 'Supplier',
  both: 'Both',
}

const PARTY_TYPE_COLORS: Record<string, string> = {
  customer: 'badge-success',
  supplier: 'badge-info',
  both: 'badge-warning',
}

export default function Parties() {
  const { currentCompany } = useCompanyStore()
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [editingParty, setEditingParty] = useState<Party | null>(null)
  const [viewingParty, setViewingParty] = useState<Party | null>(null)
  const [partyTypeFilter, setPartyTypeFilter] = useState<'all' | 'customer' | 'supplier' | 'both'>('all')

  // Fetch parties
  const { data: parties = [], isLoading } = useQuery({
    queryKey: ['parties', currentCompany?.id, partyTypeFilter],
    queryFn: async () => {
      if (!currentCompany) return []
      let sql = 'SELECT * FROM parties WHERE company_id = ? AND is_active = 1'
      const params: any[] = [currentCompany.id]
      if (partyTypeFilter !== 'all') {
        sql += ' AND party_type = ?'
        params.push(partyTypeFilter)
      }
      sql += ' ORDER BY name ASC'
      const result = await electronAPI.db.query(sql, params)
      return result.rows as Party[]
    },
    enabled: !!currentCompany,
  })

  // Create party
  const createMutation = useMutation({
    mutationFn: async (data: Omit<Party, 'id' | 'created_at' | 'updated_at'>) => {
      const now = new Date().toISOString()
      const result = await electronAPI.db.run(
        `INSERT INTO parties (company_id, name, trade_name, gstin, pan, address, city, state, pincode, phone, email, contact_person, party_type, credit_limit, credit_days, opening_balance, opening_balance_type, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.company_id, data.name, data.trade_name, data.gstin, data.pan,
          data.address, data.city, data.state, data.pincode, data.phone,
          data.email, data.contact_person, data.party_type, data.credit_limit,
          data.credit_days, data.opening_balance, data.opening_balance_type, now, now
        ]
      )
      return { ...data, id: Number(result.lastInsertRowid), created_at: now, updated_at: now }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parties'] })
      setShowModal(false)
    },
  })

  // Update party
  const updateMutation = useMutation({
    mutationFn: async (data: Party) => {
      const now = new Date().toISOString()
      await electronAPI.db.run(
        `UPDATE parties SET name=?, trade_name=?, gstin=?, pan=?, address=?, city=?, state=?, pincode=?, phone=?, email=?, contact_person=?, party_type=?, credit_limit=?, credit_days=?, opening_balance=?, opening_balance_type=?, updated_at=? WHERE id=?`,
        [
          data.name, data.trade_name, data.gstin, data.pan, data.address,
          data.city, data.state, data.pincode, data.phone, data.email,
          data.contact_person, data.party_type, data.credit_limit, data.credit_days,
          data.opening_balance, data.opening_balance_type, now, data.id
        ]
      )
      return { ...data, updated_at: now }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parties'] })
      setShowModal(false)
      setEditingParty(null)
    },
  })

  // Delete party
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await electronAPI.db.run('UPDATE parties SET is_active = 0 WHERE id = ?', [id])
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parties'] })
    },
  })

  const handleOpenCreate = () => {
    setEditingParty(null)
    setShowModal(true)
  }

  const handleEdit = (party: Party) => {
    setEditingParty(party)
    setShowModal(true)
  }

  const handleView = (party: Party) => {
    setViewingParty(party)
  }

  const handleDelete = async (party: Party) => {
    if (window.confirm(`Are you sure you want to delete "${party.name}"?`)) {
      deleteMutation.mutate(party.id)
    }
  }

  const columns = [
    { key: 'name', header: 'Name', render: (row: Party) => (
      <div>
        <p className="font-medium">{row.name}</p>
        {row.trade_name && <p className="text-sm text-gray-500">{row.trade_name}</p>}
      </div>
    )},
    { key: 'gstin', header: 'GSTIN', render: (row: Party) => row.gstin || <span className="text-gray-400">—</span> },
    { key: 'phone', header: 'Phone', render: (row: Party) => row.phone || <span className="text-gray-400">—</span> },
    { key: 'city', header: 'City', render: (row: Party) => row.city || <span className="text-gray-400">—</span> },
    { key: 'party_type', header: 'Type', render: (row: Party) => (
      <span className={clsx('badge', PARTY_TYPE_COLORS[row.party_type])}>
        {PARTY_TYPE_LABELS[row.party_type]}
      </span>
    )},
    { key: 'opening_balance', header: 'Opening Balance', className: 'text-right', render: (row: Party) => (
      <span className={row.opening_balance > 0 ? 'text-green-600' : row.opening_balance < 0 ? 'text-red-600' : ''}>
        {row.opening_balance_type === 'cr' ? 'Cr ' : 'Dr '}
        ₹{Math.abs(row.opening_balance).toLocaleString('en-IN')}
      </span>
    )},
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header flex flex-col sm:flex-row sm:items-center gap-4">
        <div>
          <h1 className="page-title">Parties</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage customers and suppliers</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleOpenCreate}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" />
            New Party
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-body">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search parties..."
                className="input pl-10 w-64"
              />
            </div>

            <select
              value={partyTypeFilter}
              onChange={(e) => setPartyTypeFilter(e.target.value as any)}
              className="input w-40"
            >
              <option value="all">All Types</option>
              <option value="customer">Customers</option>
              <option value="supplier">Suppliers</option>
              <option value="both">Both</option>
            </select>

            <div className="flex-1" />

            <div className="flex items-center gap-2">
              <button className="btn-outline">
                <Download className="w-4 h-4" />
                Export
              </button>
              <button className="btn-outline">
                <Upload className="w-4 h-4" />
                Import
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={parties}
        keyExtractor={(row) => row.id}
        onEdit={handleEdit}
        onView={handleView}
        onDelete={handleDelete}
        loading={isLoading}
        emptyMessage="No parties found. Click 'New Party' to add your first customer or supplier."
      />

      {/* Create/Edit Modal */}
      {showModal && (
        <PartyFormModal
          party={editingParty}
          onClose={() => { setShowModal(false); setEditingParty(null) }}
          onSubmit={editingParty ? updateMutation.mutate : createMutation.mutate}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      )}

      {/* View Modal */}
      {viewingParty && (
        <PartyViewModal
          party={viewingParty}
          onClose={() => setViewingParty(null)}
        />
      )}
    </div>
  )
}

// Party Form Modal
function PartyFormModal({ party, onClose, onSubmit, isLoading }: {
  party: Party | null
  onClose: () => void
  onSubmit: (data: any) => void
  isLoading: boolean
}) {
  const { currentCompany } = useCompanyStore()
  const [formData, setFormData] = useState({
    name: '',
    trade_name: '',
    gstin: '',
    pan: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    phone: '',
    email: '',
    contact_person: '',
    party_type: 'customer' as 'customer' | 'supplier' | 'both',
    credit_limit: 0,
    credit_days: 0,
    opening_balance: 0,
    opening_balance_type: 'dr' as 'dr' | 'cr',
  })

  useEffect(() => {
    if (party) {
      setFormData({
        name: party.name,
        trade_name: party.trade_name || '',
        gstin: party.gstin || '',
        pan: party.pan || '',
        address: party.address || '',
        city: party.city || '',
        state: party.state || '',
        pincode: party.pincode || '',
        phone: party.phone || '',
        email: party.email || '',
        contact_person: party.contact_person || '',
        party_type: party.party_type,
        credit_limit: party.credit_limit,
        credit_days: party.credit_days,
        opening_balance: party.opening_balance,
        opening_balance_type: party.opening_balance_type,
      })
    } else {
      setFormData({
        name: '', trade_name: '', gstin: '', pan: '', address: '', city: '', state: '',
        pincode: '', phone: '', email: '', contact_person: '', party_type: 'customer',
        credit_limit: 0, credit_days: 0, opening_balance: 0, opening_balance_type: 'dr',
      })
    }
  }, [party])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) return

    onSubmit({
      ...formData,
      company_id: currentCompany?.id,
    })
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal max-w-2xl" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{party ? 'Edit Party' : 'New Party'}</h2>
          <button onClick={onClose} className="p-2 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-group md:col-span-2">
                <label className="label">Name <span className="text-red-500">*</span></label>
                <input
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="input"
                  placeholder="Party name"
                  required
                />
              </div>

              <div className="form-group">
                <label className="label">Trade Name</label>
                <input
                  value={formData.trade_name}
                  onChange={(e) => setFormData({...formData, trade_name: e.target.value})}
                  className="input"
                  placeholder="Display name"
                />
              </div>

              <div className="form-group">
                <label className="label">Party Type</label>
                <select
                  value={formData.party_type}
                  onChange={(e) => setFormData({...formData, party_type: e.target.value as any})}
                  className="input"
                >
                  <option value="customer">Customer</option>
                  <option value="supplier">Supplier</option>
                  <option value="both">Both</option>
                </select>
              </div>

              <div className="form-group">
                <label className="label">GSTIN</label>
                <input
                  value={formData.gstin}
                  onChange={(e) => setFormData({...formData, gstin: e.target.value.toUpperCase()})}
                  className="input"
                  placeholder="29AAAAA0000A1Z5"
                  maxLength={15}
                />
              </div>

              <div className="form-group">
                <label className="label">PAN</label>
                <input
                  value={formData.pan}
                  onChange={(e) => setFormData({...formData, pan: e.target.value.toUpperCase()})}
                  className="input"
                  placeholder="AAAAA0000A"
                  maxLength={10}
                />
              </div>

              <div className="form-group md:col-span-2">
                <label className="label">Address</label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                  className="input"
                  rows={2}
                  placeholder="Complete address"
                />
              </div>

              <div className="form-group">
                <label className="label">City</label>
                <input
                  value={formData.city}
                  onChange={(e) => setFormData({...formData, city: e.target.value})}
                  className="input"
                />
              </div>

              <div className="form-group">
                <label className="label">State</label>
                <select
                  value={formData.state}
                  onChange={(e) => setFormData({...formData, state: e.target.value})}
                  className="input"
                >
                  <option value="">Select</option>
                  {[
                    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
                    'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
                    'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
                    'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
                    'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
                    'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
                  ].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="label">Pincode</label>
                <input
                  value={formData.pincode}
                  onChange={(e) => setFormData({...formData, pincode: e.target.value})}
                  className="input"
                  maxLength={6}
                />
              </div>

              <div className="form-group">
                <label className="label">Phone</label>
                <input
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="input"
                  placeholder="9876543210"
                  maxLength={10}
                />
              </div>

              <div className="form-group">
                <label className="label">Email</label>
                <input
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="input"
                  placeholder="contact@party.com"
                  type="email"
                />
              </div>

              <div className="form-group">
                <label className="label">Contact Person</label>
                <input
                  value={formData.contact_person}
                  onChange={(e) => setFormData({...formData, contact_person: e.target.value})}
                  className="input"
                />
              </div>

              <div className="form-group">
                <label className="label">Credit Limit</label>
                <input
                  value={formData.credit_limit}
                  onChange={(e) => setFormData({...formData, credit_limit: parseFloat(e.target.value) || 0})}
                  className="input"
                  type="number"
                  min="0"
                  step="0.01"
                />
              </div>

              <div className="form-group">
                <label className="label">Credit Days</label>
                <input
                  value={formData.credit_days}
                  onChange={(e) => setFormData({...formData, credit_days: parseInt(e.target.value) || 0})}
                  className="input"
                  type="number"
                  min="0"
                />
              </div>

              <div className="form-group">
                <label className="label">Opening Balance</label>
                <div className="flex gap-2">
                  <input
                    value={formData.opening_balance}
                    onChange={(e) => setFormData({...formData, opening_balance: parseFloat(e.target.value) || 0})}
                    className="input flex-1"
                    type="number"
                    step="0.01"
                  />
                  <select
                    value={formData.opening_balance_type}
                    onChange={(e) => setFormData({...formData, opening_balance_type: e.target.value as any})}
                    className="input w-24"
                  >
                    <option value="dr">Dr</option>
                    <option value="cr">Cr</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={isLoading} className="btn-primary">
              {isLoading ? 'Saving...' : party ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Party View Modal
function PartyViewModal({ party, onClose }: { party: Party; onClose: () => void }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal max-w-md" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Party Details</h2>
          <button onClick={onClose} className="p-2 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="modal-body">
          <dl className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <dt className="text-gray-500">Name</dt>
              <dd className="font-medium">{party.name}</dd>
              <dt className="text-gray-500">Trade Name</dt>
              <dd>{party.trade_name || '—'}</dd>
              <dt className="text-gray-500">Type</dt>
              <dd><span className={clsx('badge', PARTY_TYPE_COLORS[party.party_type])}>{PARTY_TYPE_LABELS[party.party_type]}</span></dd>
              <dt className="text-gray-500">GSTIN</dt>
              <dd>{party.gstin || '—'}</dd>
              <dt className="text-gray-500">PAN</dt>
              <dd>{party.pan || '—'}</dd>
              <dt className="text-gray-500">Phone</dt>
              <dd>{party.phone || '—'}</dd>
              <dt className="text-gray-500">Email</dt>
              <dd>{party.email || '—'}</dd>
              <dt className="text-gray-500">Contact Person</dt>
              <dd>{party.contact_person || '—'}</dd>
              <dt className="text-gray-500">Address</dt>
              <dd className="md:col-span-2">{party.address || '—'}</dd>
              <dt className="text-gray-500">City</dt>
              <dd>{party.city || '—'}</dd>
              <dt className="text-gray-500">State</dt>
              <dd>{party.state || '—'}</dd>
              <dt className="text-gray-500">Pincode</dt>
              <dd>{party.pincode || '—'}</dd>
              <dt className="text-gray-500">Credit Limit</dt>
              <dd>₹{party.credit_limit.toLocaleString('en-IN')}</dd>
              <dt className="text-gray-500">Credit Days</dt>
              <dd>{party.credit_days} days</dd>
              <dt className="text-gray-500">Opening Balance</dt>
              <dd>{party.opening_balance_type === 'cr' ? 'Cr ' : 'Dr '}₹{Math.abs(party.opening_balance).toLocaleString('en-IN')}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  )
}

import { X } from 'lucide-react'