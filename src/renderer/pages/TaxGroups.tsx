import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Edit, Trash2, Eye, Calculator } from 'lucide-react'
import { electronAPI } from '@renderer/utils/electron'
import { useCompanyStore } from '@renderer/stores/companyStore'
import { DataTable } from '@renderer/components/DataTable'
import clsx from 'clsx'

interface TaxGroup {
  id: number
  company_id: number
  name: string
  description: string | null
  is_active: number
  created_at: string
  rates?: TaxRate[]
}

interface TaxRate {
  id: number
  tax_group_id: number
  tax_type: 'cgst' | 'sgst' | 'igst' | 'cess'
  rate: number
}

const TAX_TYPE_LABELS: Record<string, string> = {
  cgst: 'CGST',
  sgst: 'SGST',
  igst: 'IGST',
  cess: 'CESS',
}

const TAX_TYPE_COLORS: Record<string, string> = {
  cgst: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  sgst: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  igst: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  cess: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
}

export default function TaxGroups() {
  const { currentCompany } = useCompanyStore()
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [editingGroup, setEditingGroup] = useState<TaxGroup | null>(null)
  const [viewingGroup, setViewingGroup] = useState<TaxGroup | null>(null)

  // Fetch tax groups with rates
  const { data: taxGroups = [], isLoading } = useQuery({
    queryKey: ['taxGroups', currentCompany?.id],
    queryFn: async () => {
      if (!currentCompany) return []
      const groupsResult = await electronAPI.db.query(
        'SELECT * FROM tax_groups WHERE company_id = ? AND is_active = 1 ORDER BY name',
        [currentCompany.id]
      )
      const groups = groupsResult.rows as TaxGroup[]

      // Fetch rates for each group
      for (const group of groups) {
        const ratesResult = await electronAPI.db.query(
          'SELECT * FROM tax_group_rates WHERE tax_group_id = ?',
          [group.id]
        )
        group.rates = ratesResult.rows as TaxRate[]
      }

      return groups
    },
    enabled: !!currentCompany,
  })

  // Create tax group
  const createMutation = useMutation({
    mutationFn: async (data: { group: Omit<TaxGroup, 'id' | 'created_at' | 'rates'>; rates: Omit<TaxRate, 'id' | 'tax_group_id'>[] }) => {
      const now = new Date().toISOString()
      const groupResult = await electronAPI.db.run(
        'INSERT INTO tax_groups (company_id, name, description, created_at) VALUES (?, ?, ?, ?)',
        [data.group.company_id, data.group.name, data.group.description, now]
      )
      const groupId = Number(groupResult.lastInsertRowid)

      for (const rate of data.rates) {
        await electronAPI.db.run(
          'INSERT INTO tax_group_rates (tax_group_id, tax_type, rate) VALUES (?, ?, ?)',
          [groupId, rate.tax_type, rate.rate]
        )
      }

      return { ...data.group, id: groupId, created_at: now, rates: data.rates }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['taxGroups'] })
      setShowModal(false)
    },
  })

  // Update tax group
  const updateMutation = useMutation({
    mutationFn: async (data: { group: TaxGroup; rates: Omit<TaxRate, 'id' | 'tax_group_id'>[] }) => {
      await electronAPI.db.run(
        'UPDATE tax_groups SET name=?, description=? WHERE id=?',
        [data.group.name, data.group.description, data.group.id]
      )

      // Delete existing rates
      await electronAPI.db.run('DELETE FROM tax_group_rates WHERE tax_group_id = ?', [data.group.id])

      // Insert new rates
      for (const rate of data.rates) {
        await electronAPI.db.run(
          'INSERT INTO tax_group_rates (tax_group_id, tax_type, rate) VALUES (?, ?, ?)',
          [data.group.id, rate.tax_type, rate.rate]
        )
      }

      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['taxGroups'] })
      setShowModal(false)
      setEditingGroup(null)
    },
  })

  // Delete tax group
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await electronAPI.db.run('UPDATE tax_groups SET is_active = 0 WHERE id = ?', [id])
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['taxGroups'] })
    },
  })

  const handleOpenCreate = () => {
    setEditingGroup(null)
    setShowModal(true)
  }

  const handleEdit = (group: TaxGroup) => {
    setEditingGroup(group)
    setShowModal(true)
  }

  const handleView = (group: TaxGroup) => {
    setViewingGroup(group)
  }

  const handleDelete = async (group: TaxGroup) => {
    if (window.confirm(`Are you sure you want to delete "${group.name}"?`)) {
      deleteMutation.mutate(group.id)
    }
  }

  const columns = [
    { key: 'name', header: 'Tax Group Name', render: (row: TaxGroup) => <p className="font-medium">{row.name}</p> },
    { key: 'description', header: 'Description', render: (row: TaxGroup) => row.description || <span className="text-gray-400">—</span> },
    { key: 'rates', header: 'Rates', render: (row: TaxGroup) => (
      <div className="flex flex-wrap gap-1">
        {row.rates?.map(rate => (
          <span key={rate.tax_type} className={`badge ${TAX_TYPE_COLORS[rate.tax_type]}`}>
            {TAX_TYPE_LABELS[rate.tax_type]} {rate.rate}%
          </span>
        ))}
        {!row.rates?.length && <span className="text-gray-400 text-xs">No rates</span>}
      </div>
    )},
    { key: 'total_rate', header: 'Total %', className: 'text-right', render: (row: TaxGroup) => {
      const total = row.rates?.reduce((sum, r) => sum + r.rate, 0) || 0
      return total > 0 ? `${total}%` : '—'
    }},
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header flex flex-col sm:flex-row sm:items-center gap-4">
        <div>
          <h1 className="page-title">Tax Groups</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage GST tax groups and rates</p>
        </div>
        <button onClick={handleOpenCreate} className="btn-primary">
          <Plus className="w-4 h-4" />
          New Tax Group
        </button>
      </div>

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={taxGroups}
        keyExtractor={(row) => row.id}
        onEdit={handleEdit}
        onView={handleView}
        onDelete={handleDelete}
        loading={isLoading}
        emptyMessage="No tax groups found. Click 'New Tax Group' to create one."
        searchable={false}
      />

      {/* Create/Edit Modal */}
      {showModal && (
        <TaxGroupFormModal
          group={editingGroup}
          onClose={() => { setShowModal(false); setEditingGroup(null) }}
          onSubmit={editingGroup ? updateMutation.mutate : createMutation.mutate}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      )}

      {/* View Modal */}
      {viewingGroup && (
        <TaxGroupViewModal
          group={viewingGroup}
          onClose={() => setViewingGroup(null)}
        />
      )}
    </div>
  )
}

// Tax Group Form Modal
function TaxGroupFormModal({ group, onClose, onSubmit, isLoading }: {
  group: TaxGroup | null
  onClose: () => void
  onSubmit: (data: any) => void
  isLoading: boolean
}) {
  const { currentCompany } = useCompanyStore()
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    rates: [
      { tax_type: 'cgst' as const, rate: 0 },
      { tax_type: 'sgst' as const, rate: 0 },
      { tax_type: 'igst' as const, rate: 0 },
      { tax_type: 'cess' as const, rate: 0 },
    ],
  })

  if (group) {
    setFormData({
      name: group.name,
      description: group.description || '',
      rates: [
        { tax_type: 'cgst' as const, rate: group.rates?.find(r => r.tax_type === 'cgst')?.rate || 0 },
        { tax_type: 'sgst' as const, rate: group.rates?.find(r => r.tax_type === 'sgst')?.rate || 0 },
        { tax_type: 'igst' as const, rate: group.rates?.find(r => r.tax_type === 'igst')?.rate || 0 },
        { tax_type: 'cess' as const, rate: group.rates?.find(r => r.tax_type === 'cess')?.rate || 0 },
      ],
    })
  }

  const updateRate = (tax_type: string, rate: number) => {
    setFormData(prev => ({
      ...prev,
      rates: prev.rates.map(r => r.tax_type === tax_type ? { ...r, rate } : r)
    }))
  }

  const totalRate = formData.rates.reduce((sum, r) => sum + r.rate, 0)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) return

    onSubmit({
      group: {
        ...formData,
        company_id: currentCompany?.id,
      },
      rates: formData.rates,
    })
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal max-w-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{group ? 'Edit Tax Group' : 'New Tax Group'}</h2>
          <button onClick={onClose} className="p-2 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            <div className="form-group">
              <label className="label">Tax Group Name <span className="text-red-500">*</span></label>
              <input
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="input"
                placeholder="e.g., GST 18%"
                required
              />
            </div>

            <div className="form-group">
              <label className="label">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                className="input"
                rows={2}
                placeholder="Optional description"
              />
            </div>

            <div className="form-group">
              <label className="label flex items-center justify-between">
                Tax Rates
                <span className="text-lg font-bold text-blue-600">{totalRate}%</span>
              </label>
              <div className="grid grid-cols-2 gap-3 mt-2">
                {formData.rates.map((rate, i) => (
                  <div key={rate.tax_type} className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                    <span className={`text-sm font-medium px-2 py-1 rounded ${TAX_TYPE_COLORS[rate.tax_type]}`}>
                      {TAX_TYPE_LABELS[rate.tax_type]}
                    </span>
                    <input
                      type="number"
                      value={rate.rate}
                      onChange={(e) => updateRate(rate.tax_type, parseFloat(e.target.value) || 0)}
                      className="input flex-1 text-center"
                      step="0.01"
                      min="0"
                      max="100"
                    />
                    <span className="text-gray-500">%</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                CGST + SGST = IGST (for intra-state). IGST applies for inter-state.
              </p>
            </div>

            {/* Quick presets */}
            <div className="form-group">
              <label className="label">Quick Presets</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { name: 'GST 5%', rates: { cgst: 2.5, sgst: 2.5, igst: 5, cess: 0 } },
                  { name: 'GST 12%', rates: { cgst: 6, sgst: 6, igst: 12, cess: 0 } },
                  { name: 'GST 18%', rates: { cgst: 9, sgst: 9, igst: 18, cess: 0 } },
                  { name: 'GST 28%', rates: { cgst: 14, sgst: 14, igst: 28, cess: 0 } },
                  { name: 'GST 0%', rates: { cgst: 0, sgst: 0, igst: 0, cess: 0 } },
                  { name: 'GST 3% (Gold)', rates: { cgst: 1.5, sgst: 1.5, igst: 3, cess: 0 } },
                ].map(preset => (
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({
                      ...prev,
                      rates: [
                        { tax_type: 'cgst' as const, rate: preset.rates.cgst },
                        { tax_type: 'sgst' as const, rate: preset.rates.sgst },
                        { tax_type: 'igst' as const, rate: preset.rates.igst },
                        { tax_type: 'cess' as const, rate: preset.rates.cess },
                      ]
                    }))}
                    className="btn-outline text-xs px-3 py-1"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={isLoading} className="btn-primary">
              {isLoading ? 'Saving...' : group ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Tax Group View Modal
function TaxGroupViewModal({ group, onClose }: { group: TaxGroup; onClose: () => void }) {
  const totalRate = group.rates?.reduce((sum, r) => sum + r.rate, 0) || 0

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal max-w-md" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Tax Group Details</h2>
          <button onClick={onClose} className="p-2 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="modal-body">
          <dl className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <dt className="text-gray-500">Name</dt>
              <dd className="font-medium">{group.name}</dd>
              <dt className="text-gray-500">Description</dt>
              <dd>{group.description || '—'}</dd>
              <dt className="text-gray-500">Total Rate</dt>
              <dd className="text-lg font-bold text-blue-600">{totalRate}%</dd>
              <dt className="text-gray-500 md:col-span-2">Rates</dt>
              <dd className="md:col-span-2">
                <div className="flex flex-wrap gap-2">
                  {group.rates?.map(rate => (
                    <span key={rate.tax_type} className={`badge ${TAX_TYPE_COLORS[rate.tax_type]}`}>
                      {TAX_TYPE_LABELS[rate.tax_type]} {rate.rate}%
                    </span>
                  ))}
                </div>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  )
}

import { X } from 'lucide-react'