import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Filter, MoreVertical, Edit, Trash2, Eye, Download, Upload, Barcode } from 'lucide-react'
import { electronAPI } from '@renderer/utils/electron'
import { useCompanyStore } from '@renderer/stores/companyStore'
import { DataTable } from '@renderer/components/DataTable'
import clsx from 'clsx'

interface Item {
  id: number
  company_id: number
  name: string
  sku: string | null
  barcode: string | null
  unit_id: number | null
  tax_group_id: number | null
  hsn_sac: string | null
  description: string | null
  item_type: 'goods' | 'service'
  sale_rate: number
  purchase_rate: number
  mrp: number
  opening_stock: number
  opening_stock_value: number
  reorder_level: number
  is_active: number
  created_at: string
  updated_at: string
  unit_name?: string
  unit_short?: string
  tax_group_name?: string
}

interface Unit {
  id: number
  name: string
  short_name: string
}

interface TaxGroup {
  id: number
  name: string
}

export default function Items() {
  const { currentCompany } = useCompanyStore()
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [editingItem, setEditingItem] = useState<Item | null>(null)
  const [viewingItem, setViewingItem] = useState<Item | null>(null)
  const [typeFilter, setTypeFilter] = useState<'all' | 'goods' | 'service'>('all')
  const [lowStockOnly, setLowStockOnly] = useState(false)

  // Fetch items
  const { data: items = [], isLoading } = useQuery({
    queryKey: ['items', currentCompany?.id, typeFilter, lowStockOnly],
    queryFn: async () => {
      if (!currentCompany) return []
      let sql = `
        SELECT i.*, u.name as unit_name, u.short_name as unit_short, tg.name as tax_group_name
        FROM items i
        LEFT JOIN units u ON u.id = i.unit_id
        LEFT JOIN tax_groups tg ON tg.id = i.tax_group_id
        WHERE i.company_id = ? AND i.is_active = 1
      `
      const params: any[] = [currentCompany.id]
      if (typeFilter !== 'all') {
        sql += ' AND i.item_type = ?'
        params.push(typeFilter)
      }
      if (lowStockOnly) {
        sql += ' AND i.opening_stock <= i.reorder_level AND i.reorder_level > 0'
      }
      sql += ' ORDER BY i.name ASC'
      const result = await electronAPI.db.query(sql, params)
      return result.rows as Item[]
    },
    enabled: !!currentCompany,
  })

  // Fetch units for dropdown
  const { data: units = [] } = useQuery({
    queryKey: ['units', currentCompany?.id],
    queryFn: async () => {
      if (!currentCompany) return []
      const result = await electronAPI.db.query('SELECT * FROM units WHERE company_id = ? AND is_active = 1 ORDER BY name', [currentCompany.id])
      return result.rows as Unit[]
    },
    enabled: !!currentCompany,
  })

  // Fetch tax groups for dropdown
  const { data: taxGroups = [] } = useQuery({
    queryKey: ['taxGroups', currentCompany?.id],
    queryFn: async () => {
      if (!currentCompany) return []
      const result = await electronAPI.db.query('SELECT * FROM tax_groups WHERE company_id = ? AND is_active = 1 ORDER BY name', [currentCompany.id])
      return result.rows as TaxGroup[]
    },
    enabled: !!currentCompany,
  })

  // Create item
  const createMutation = useMutation({
    mutationFn: async (data: Omit<Item, 'id' | 'created_at' | 'updated_at' | 'unit_name' | 'unit_short' | 'tax_group_name'>) => {
      const now = new Date().toISOString()
      const result = await electronAPI.db.run(
        `INSERT INTO items (company_id, name, sku, barcode, unit_id, tax_group_id, hsn_sac, description, item_type, sale_rate, purchase_rate, mrp, opening_stock, opening_stock_value, reorder_level, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.company_id, data.name, data.sku, data.barcode, data.unit_id, data.tax_group_id,
          data.hsn_sac, data.description, data.item_type, data.sale_rate, data.purchase_rate,
          data.mrp, data.opening_stock, data.opening_stock_value, data.reorder_level, now, now
        ]
      )
      return { ...data, id: Number(result.lastInsertRowid), created_at: now, updated_at: now }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] })
      setShowModal(false)
    },
  })

  // Update item
  const updateMutation = useMutation({
    mutationFn: async (data: Item) => {
      const now = new Date().toISOString()
      await electronAPI.db.run(
        `UPDATE items SET name=?, sku=?, barcode=?, unit_id=?, tax_group_id=?, hsn_sac=?, description=?, item_type=?, sale_rate=?, purchase_rate=?, mrp=?, opening_stock=?, opening_stock_value=?, reorder_level=?, updated_at=? WHERE id=?`,
        [
          data.name, data.sku, data.barcode, data.unit_id, data.tax_group_id,
          data.hsn_sac, data.description, data.item_type, data.sale_rate, data.purchase_rate,
          data.mrp, data.opening_stock, data.opening_stock_value, data.reorder_level, now, data.id
        ]
      )
      return { ...data, updated_at: now }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] })
      setShowModal(false)
      setEditingItem(null)
    },
  })

  // Delete item
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await electronAPI.db.run('UPDATE items SET is_active = 0 WHERE id = ?', [id])
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] })
    },
  })

  const handleOpenCreate = () => {
    setEditingItem(null)
    setShowModal(true)
  }

  const handleEdit = (item: Item) => {
    setEditingItem(item)
    setShowModal(true)
  }

  const handleView = (item: Item) => {
    setViewingItem(item)
  }

  const handleDelete = async (item: Item) => {
    if (window.confirm(`Are you sure you want to delete "${item.name}"?`)) {
      deleteMutation.mutate(item.id)
    }
  }

  const columns = [
    { key: 'name', header: 'Item Name', render: (row: Item) => (
      <div>
        <p className="font-medium">{row.name}</p>
        {row.sku && <p className="text-sm text-gray-500">SKU: {row.sku}</p>}
        {row.barcode && <p className="text-sm text-gray-500 flex items-center gap-1"><Barcode className="w-3 h-3" /> {row.barcode}</p>}
      </div>
    )},
    { key: 'item_type', header: 'Type', render: (row: Item) => (
      <span className={clsx('badge', row.item_type === 'goods' ? 'badge-info' : 'badge-success')}>
        {row.item_type === 'goods' ? 'Goods' : 'Service'}
      </span>
    )},
    { key: 'unit_short', header: 'Unit', render: (row: Item) => row.unit_short || <span className="text-gray-400">—</span> },
    { key: 'hsn_sac', header: 'HSN/SAC', render: (row: Item) => row.hsn_sac || <span className="text-gray-400">—</span> },
    { key: 'tax_group_name', header: 'Tax Group', render: (row: Item) => row.tax_group_name || <span className="text-gray-400">—</span> },
    { key: 'sale_rate', header: 'Sale Rate', className: 'text-right', render: (row: Item) => `₹${row.sale_rate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` },
    { key: 'purchase_rate', header: 'Purchase Rate', className: 'text-right', render: (row: Item) => `₹${row.purchase_rate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` },
    { key: 'opening_stock', header: 'Stock', className: 'text-right', render: (row: Item) => (
      <span className={row.opening_stock <= row.reorder_level && row.reorder_level > 0 ? 'text-red-600 font-medium' : ''}>
        {row.opening_stock} {row.unit_short || ''}
      </span>
    )},
    { key: 'reorder_level', header: 'Reorder', className: 'text-right', render: (row: Item) => row.reorder_level > 0 ? `${row.reorder_level} ${row.unit_short || ''}` : <span className="text-gray-400">—</span> },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header flex flex-col sm:flex-row sm:items-center gap-4">
        <div>
          <h1 className="page-title">Items & Services</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage your products and services</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleOpenCreate}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" />
            New Item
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
                placeholder="Search items..."
                className="input pl-10 w-64"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="input w-40"
            >
              <option value="all">All Types</option>
              <option value="goods">Goods</option>
              <option value="service">Services</option>
            </select>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-gray-600 dark:text-gray-400">Low Stock Only</span>
            </label>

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
        data={items}
        keyExtractor={(row) => row.id}
        onEdit={handleEdit}
        onView={handleView}
        onDelete={handleDelete}
        loading={isLoading}
        emptyMessage="No items found. Click 'New Item' to add your first product or service."
      />

      {/* Create/Edit Modal */}
      {showModal && (
        <ItemFormModal
          item={editingItem}
          units={units}
          taxGroups={taxGroups}
          onClose={() => { setShowModal(false); setEditingItem(null) }}
          onSubmit={editingItem ? updateMutation.mutate : createMutation.mutate}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      )}

      {/* View Modal */}
      {viewingItem && (
        <ItemViewModal
          item={viewingItem}
          onClose={() => setViewingItem(null)}
        />
      )}
    </div>
  )
}

// Item Form Modal
function ItemFormModal({ item, units, taxGroups, onClose, onSubmit, isLoading }: {
  item: Item | null
  units: Unit[]
  taxGroups: TaxGroup[]
  onClose: () => void
  onSubmit: (data: any) => void
  isLoading: boolean
}) {
  const { currentCompany } = useCompanyStore()
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    barcode: '',
    unit_id: '',
    tax_group_id: '',
    hsn_sac: '',
    description: '',
    item_type: 'goods' as 'goods' | 'service',
    sale_rate: 0,
    purchase_rate: 0,
    mrp: 0,
    opening_stock: 0,
    opening_stock_value: 0,
    reorder_level: 0,
  })

  useEffect(() => {
    if (item) {
      setFormData({
        name: item.name,
        sku: item.sku || '',
        barcode: item.barcode || '',
        unit_id: item.unit_id?.toString() || '',
        tax_group_id: item.tax_group_id?.toString() || '',
        hsn_sac: item.hsn_sac || '',
        description: item.description || '',
        item_type: item.item_type,
        sale_rate: item.sale_rate,
        purchase_rate: item.purchase_rate,
        mrp: item.mrp,
        opening_stock: item.opening_stock,
        opening_stock_value: item.opening_stock_value,
        reorder_level: item.reorder_level,
      })
    } else {
      setFormData({
        name: '', sku: '', barcode: '', unit_id: '', tax_group_id: '', hsn_sac: '',
        description: '', item_type: 'goods', sale_rate: 0, purchase_rate: 0, mrp: 0,
        opening_stock: 0, opening_stock_value: 0, reorder_level: 0,
      })
    }
  }, [item])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) return

    onSubmit({
      ...formData,
      company_id: currentCompany?.id,
      unit_id: formData.unit_id ? parseInt(formData.unit_id) : null,
      tax_group_id: formData.tax_group_id ? parseInt(formData.tax_group_id) : null,
      sale_rate: parseFloat(formData.sale_rate.toString()) || 0,
      purchase_rate: parseFloat(formData.purchase_rate.toString()) || 0,
      mrp: parseFloat(formData.mrp.toString()) || 0,
      opening_stock: parseFloat(formData.opening_stock.toString()) || 0,
      opening_stock_value: parseFloat(formData.opening_stock_value.toString()) || 0,
      reorder_level: parseFloat(formData.reorder_level.toString()) || 0,
    })
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal max-w-2xl" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{item ? 'Edit Item' : 'New Item'}</h2>
          <button onClick={onClose} className="p-2 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-group md:col-span-2">
                <label className="label">Item Name <span className="text-red-500">*</span></label>
                <input
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="input"
                  placeholder="Item/Service name"
                  required
                />
              </div>

              <div className="form-group">
                <label className="label">Type</label>
                <select
                  value={formData.item_type}
                  onChange={(e) => setFormData({...formData, item_type: e.target.value as any})}
                  className="input"
                >
                  <option value="goods">Goods</option>
                  <option value="service">Service</option>
                </select>
              </div>

              <div className="form-group">
                <label className="label">SKU</label>
                <input
                  value={formData.sku}
                  onChange={(e) => setFormData({...formData, sku: e.target.value})}
                  className="input"
                  placeholder="Stock Keeping Unit"
                />
              </div>

              <div className="form-group">
                <label className="label">Barcode</label>
                <input
                  value={formData.barcode}
                  onChange={(e) => setFormData({...formData, barcode: e.target.value})}
                  className="input"
                  placeholder="Scan or enter barcode"
                />
              </div>

              <div className="form-group">
                <label className="label">Unit</label>
                <select
                  value={formData.unit_id}
                  onChange={(e) => setFormData({...formData, unit_id: e.target.value})}
                  className="input"
                >
                  <option value="">Select Unit</option>
                  {units.map(u => <option key={u.id} value={u.id}>{u.name} ({u.short_name})</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="label">Tax Group</label>
                <select
                  value={formData.tax_group_id}
                  onChange={(e) => setFormData({...formData, tax_group_id: e.target.value})}
                  className="input"
                >
                  <option value="">Select Tax Group</option>
                  {taxGroups.map(tg => <option key={tg.id} value={tg.id}>{tg.name}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="label">HSN/SAC Code</label>
                <input
                  value={formData.hsn_sac}
                  onChange={(e) => setFormData({...formData, hsn_sac: e.target.value})}
                  className="input"
                  placeholder="e.g., 998311"
                />
              </div>

              <div className="form-group md:col-span-2">
                <label className="label">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="input"
                  rows={2}
                  placeholder="Item description"
                />
              </div>

              <div className="form-group">
                <label className="label">Sale Rate</label>
                <input
                  value={formData.sale_rate}
                  onChange={(e) => setFormData({...formData, sale_rate: parseFloat(e.target.value) || 0})}
                  className="input"
                  type="number"
                  step="0.01"
                  min="0"
                />
              </div>

              <div className="form-group">
                <label className="label">Purchase Rate</label>
                <input
                  value={formData.purchase_rate}
                  onChange={(e) => setFormData({...formData, purchase_rate: parseFloat(e.target.value) || 0})}
                  className="input"
                  type="number"
                  step="0.01"
                  min="0"
                />
              </div>

              <div className="form-group">
                <label className="label">MRP</label>
                <input
                  value={formData.mrp}
                  onChange={(e) => setFormData({...formData, mrp: parseFloat(e.target.value) || 0})}
                  className="input"
                  type="number"
                  step="0.01"
                  min="0"
                />
              </div>

              <div className="form-group">
                <label className="label">Opening Stock</label>
                <input
                  value={formData.opening_stock}
                  onChange={(e) => setFormData({...formData, opening_stock: parseFloat(e.target.value) || 0})}
                  className="input"
                  type="number"
                  step="0.01"
                  min="0"
                />
              </div>

              <div className="form-group">
                <label className="label">Opening Stock Value</label>
                <input
                  value={formData.opening_stock_value}
                  onChange={(e) => setFormData({...formData, opening_stock_value: parseFloat(e.target.value) || 0})}
                  className="input"
                  type="number"
                  step="0.01"
                  min="0"
                />
              </div>

              <div className="form-group">
                <label className="label">Reorder Level</label>
                <input
                  value={formData.reorder_level}
                  onChange={(e) => setFormData({...formData, reorder_level: parseFloat(e.target.value) || 0})}
                  className="input"
                  type="number"
                  step="0.01"
                  min="0"
                />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={isLoading} className="btn-primary">
              {isLoading ? 'Saving...' : item ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Item View Modal
function ItemViewModal({ item, onClose }: { item: Item; onClose: () => void }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal max-w-md" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Item Details</h2>
          <button onClick={onClose} className="p-2 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="modal-body">
          <dl className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <dt className="text-gray-500">Name</dt>
              <dd className="font-medium">{item.name}</dd>
              <dt className="text-gray-500">Type</dt>
              <dd><span className={clsx('badge', item.item_type === 'goods' ? 'badge-info' : 'badge-success')}>{item.item_type === 'goods' ? 'Goods' : 'Service'}</span></dd>
              <dt className="text-gray-500">SKU</dt>
              <dd>{item.sku || '—'}</dd>
              <dt className="text-gray-500">Barcode</dt>
              <dd>{item.barcode || '—'}</dd>
              <dt className="text-gray-500">Unit</dt>
              <dd>{item.unit_name || '—'}</dd>
              <dt className="text-gray-500">Tax Group</dt>
              <dd>{item.tax_group_name || '—'}</dd>
              <dt className="text-gray-500">HSN/SAC</dt>
              <dd>{item.hsn_sac || '—'}</dd>
              <dt className="text-gray-500">Sale Rate</dt>
              <dd>₹{item.sale_rate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</dd>
              <dt className="text-gray-500">Purchase Rate</dt>
              <dd>₹{item.purchase_rate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</dd>
              <dt className="text-gray-500">MRP</dt>
              <dd>₹{item.mrp.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</dd>
              <dt className="text-gray-500">Current Stock</dt>
              <dd className={item.opening_stock <= item.reorder_level && item.reorder_level > 0 ? 'text-red-600 font-medium' : ''}>
                {item.opening_stock} {item.unit_short || ''}
              </dd>
              <dt className="text-gray-500">Reorder Level</dt>
              <dd>{item.reorder_level > 0 ? `${item.reorder_level} ${item.unit_short || ''}` : '—'}</dd>
              <dt className="text-gray-500">Description</dt>
              <dd className="md:col-span-2">{item.description || '—'}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  )
}

import { X } from 'lucide-react'