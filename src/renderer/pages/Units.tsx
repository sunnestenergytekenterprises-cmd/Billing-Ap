import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Edit, Trash2, Eye } from 'lucide-react'
import { electronAPI } from '@renderer/utils/electron'
import { useCompanyStore } from '@renderer/stores/companyStore'
import { DataTable } from '@renderer/components/DataTable'
import clsx from 'clsx'

interface Unit {
  id: number
  company_id: number
  name: string
  short_name: string
  decimals: number
  is_active: number
  created_at: string
}

export default function Units() {
  const { currentCompany } = useCompanyStore()
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null)
  const [viewingUnit, setViewingUnit] = useState<Unit | null>(null)

  // Fetch units
  const { data: units = [], isLoading } = useQuery({
    queryKey: ['units', currentCompany?.id],
    queryFn: async () => {
      if (!currentCompany) return []
      const result = await electronAPI.db.query('SELECT * FROM units WHERE company_id = ? AND is_active = 1 ORDER BY name', [currentCompany.id])
      return result.rows as Unit[]
    },
    enabled: !!currentCompany,
  })

  // Create unit
  const createMutation = useMutation({
    mutationFn: async (data: Omit<Unit, 'id' | 'created_at'>) => {
      const now = new Date().toISOString()
      const result = await electronAPI.db.run(
        'INSERT INTO units (company_id, name, short_name, decimals, created_at) VALUES (?, ?, ?, ?, ?)',
        [data.company_id, data.name, data.short_name, data.decimals, now]
      )
      return { ...data, id: Number(result.lastInsertRowid), created_at: now }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['units'] })
      setShowModal(false)
    },
  })

  // Update unit
  const updateMutation = useMutation({
    mutationFn: async (data: Unit) => {
      await electronAPI.db.run(
        'UPDATE units SET name=?, short_name=?, decimals=? WHERE id=?',
        [data.name, data.short_name, data.decimals, data.id]
      )
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['units'] })
      setShowModal(false)
      setEditingUnit(null)
    },
  })

  // Delete unit
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await electronAPI.db.run('UPDATE units SET is_active = 0 WHERE id = ?', [id])
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['units'] })
    },
  })

  const handleOpenCreate = () => {
    setEditingUnit(null)
    setShowModal(true)
  }

  const handleEdit = (unit: Unit) => {
    setEditingUnit(unit)
    setShowModal(true)
  }

  const handleView = (unit: Unit) => {
    setViewingUnit(unit)
  }

  const handleDelete = async (unit: Unit) => {
    if (window.confirm(`Are you sure you want to delete "${unit.name}"?`)) {
      deleteMutation.mutate(unit.id)
    }
  }

  const columns = [
    { key: 'name', header: 'Unit Name', render: (row: Unit) => <p className="font-medium">{row.name}</p> },
    { key: 'short_name', header: 'Short Name', render: (row: Unit) => <span className="font-mono text-sm">{row.short_name}</span> },
    { key: 'decimals', header: 'Decimals', className: 'text-center', render: (row: Unit) => row.decimals },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header flex flex-col sm:flex-row sm:items-center gap-4">
        <div>
          <h1 className="page-title">Units of Measurement</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage units for items and services</p>
        </div>
        <button onClick={handleOpenCreate} className="btn-primary">
          <Plus className="w-4 h-4" />
          New Unit
        </button>
      </div>

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={units}
        keyExtractor={(row) => row.id}
        onEdit={handleEdit}
        onView={handleView}
        onDelete={handleDelete}
        loading={isLoading}
        emptyMessage="No units found. Click 'New Unit' to add your first unit."
        searchable={false}
      />

      {/* Create/Edit Modal */}
      {showModal && (
        <UnitFormModal
          unit={editingUnit}
          onClose={() => { setShowModal(false); setEditingUnit(null) }}
          onSubmit={editingUnit ? updateMutation.mutate : createMutation.mutate}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      )}

      {/* View Modal */}
      {viewingUnit && (
        <UnitViewModal
          unit={viewingUnit}
          onClose={() => setViewingUnit(null)}
        />
      )}
    </div>
  )
}

// Unit Form Modal
function UnitFormModal({ unit, onClose, onSubmit, isLoading }: {
  unit: Unit | null
  onClose: () => void
  onSubmit: (data: any) => void
  isLoading: boolean
}) {
  const { currentCompany } = useCompanyStore()
  const [formData, setFormData] = useState({
    name: '',
    short_name: '',
    decimals: 2,
  })

  if (unit) {
    setFormData({
      name: unit.name,
      short_name: unit.short_name,
      decimals: unit.decimals,
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim() || !formData.short_name.trim()) return

    onSubmit({
      ...formData,
      company_id: currentCompany?.id,
      decimals: parseInt(formData.decimals.toString()) || 0,
    })
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal max-w-md" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{unit ? 'Edit Unit' : 'New Unit'}</h2>
          <button onClick={onClose} className="p-2 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            <div className="form-group">
              <label className="label">Unit Name <span className="text-red-500">*</span></label>
              <input
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="input"
                placeholder="e.g., Kilogram"
                required
              />
            </div>

            <div className="form-group">
              <label className="label">Short Name <span className="text-red-500">*</span></label>
              <input
                value={formData.short_name}
                onChange={(e) => setFormData({...formData, short_name: e.target.value.toUpperCase()})}
                className="input"
                placeholder="e.g., KG"
                maxLength={10}
                required
              />
            </div>

            <div className="form-group">
              <label className="label">Decimal Places</label>
              <input
                value={formData.decimals}
                onChange={(e) => setFormData({...formData, decimals: parseInt(e.target.value) || 0})}
                className="input"
                type="number"
                min="0"
                max="4"
              />
              <p className="text-xs text-gray-500 mt-1">Number of decimal places allowed (0-4)</p>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={isLoading} className="btn-primary">
              {isLoading ? 'Saving...' : unit ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Unit View Modal
function UnitViewModal({ unit, onClose }: { unit: Unit; onClose: () => void }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal max-w-md" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Unit Details</h2>
          <button onClick={onClose} className="p-2 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="modal-body">
          <dl className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <dt className="text-gray-500">Name</dt>
              <dd className="font-medium">{unit.name}</dd>
              <dt className="text-gray-500">Short Name</dt>
              <dd className="font-mono">{unit.short_name}</dd>
              <dt className="text-gray-500">Decimals</dt>
              <dd>{unit.decimals}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  )
}

import { X } from 'lucide-react'