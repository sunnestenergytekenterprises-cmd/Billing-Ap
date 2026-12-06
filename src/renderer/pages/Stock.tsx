import { Search, Filter, Download, Upload, AlertTriangle, Package, Minus, Plus, ArrowUp, ArrowDown } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { electronAPI } from '@renderer/utils/electron'
import { useCompanyStore } from '@renderer/stores/companyStore'

interface StockItem {
  id: number
  name: string
  sku: string | null
  unit_short: string
  opening_stock: number
  reorder_level: number
  sale_rate: number
  purchase_rate: number
  tax_group_name: string
  item_type: string
}

export default function Stock() {
  const { currentCompany } = useCompanyStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [lowStockOnly, setLowStockOnly] = useState(false)

  const { data: stockItems = [], isLoading } = useQuery({
    queryKey: ['stock', currentCompany?.id],
    queryFn: async () => {
      if (!currentCompany) return []
      const result = await electronAPI.db.query(`
        SELECT i.*, u.short_name as unit_short, tg.name as tax_group_name
        FROM items i
        LEFT JOIN units u ON u.id = i.unit_id
        LEFT JOIN tax_groups tg ON tg.id = i.tax_group_id
        WHERE i.company_id = ? AND i.is_active = 1 AND i.item_type = 'goods'
        ORDER BY i.name ASC
      `, [currentCompany.id])
      return result.rows as StockItem[]
    },
    enabled: !!currentCompany,
  })

  const filteredItems = stockItems.filter(item => {
    if (searchTerm && !item.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !item.sku?.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false
    }
    if (lowStockOnly && !(item.opening_stock <= item.reorder_level && item.reorder_level > 0)) {
      return false
    }
    return true
  })

  const lowStockCount = stockItems.filter(item => item.opening_stock <= item.reorder_level && item.reorder_level > 0).length
  const totalStockValue = stockItems.reduce((sum, item) => sum + (item.opening_stock * item.purchase_rate), 0)
  const totalItems = stockItems.length

  if (!currentCompany) {
    return (
      <div className="text-center py-12">
        <Package className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">No Company Selected</h2>
        <p className="text-gray-500 dark:text-gray-400 mt-2">Please set up a company to view stock</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header flex flex-col sm:flex-row sm:items-center gap-4">
        <div>
          <h1 className="page-title">Stock Management</h1>
          <p className="text-gray-500 dark:text-gray-400">Track inventory levels and stock movements</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-primary">
            <Plus className="w-4 h-4" />
            Stock Adjustment
          </button>
          <button className="btn-outline">
            <ArrowUp className="w-4 h-4" />
            Stock In
          </button>
          <button className="btn-outline">
            <ArrowDown className="w-4 h-4" />
            Stock Out
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stat-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="stat-label">Total Items</p>
              <p className="stat-value">{totalItems}</p>
              <p className="text-sm text-gray-500">Active stock items</p>
            </div>
            <div className="p-3 rounded-xl text-blue-600 bg-blue-100 dark:bg-blue-900/30">
              <Package className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="stat-label">Stock Value</p>
              <p className="stat-value">₹{totalStockValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
              <p className="text-sm text-gray-500">At purchase cost</p>
            </div>
            <div className="p-3 rounded-xl text-green-600 bg-green-100 dark:bg-green-900/30">
              <Package className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="stat-label">Low Stock Alerts</p>
              <p className="stat-value text-red-600">{lowStockCount}</p>
              <p className="text-sm text-gray-500">Items below reorder level</p>
            </div>
            <div className="p-3 rounded-xl text-red-600 bg-red-100 dark:bg-red-900/30">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>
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
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search items..."
                className="input pl-10 w-64"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-gray-600 dark:text-gray-400">Low Stock Only ({lowStockCount})</span>
            </label>

            <div className="flex-1" />

            <div className="flex items-center gap-2">
              <button className="btn-outline"><Download className="w-4 h-4" /> Export</button>
              <button className="btn-outline"><Upload className="w-4 h-4" /> Import</button>
            </div>
          </div>
        </div>
      </div>

      {/* Stock Table */}
      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Item</th>
                <th>SKU</th>
                <th className="text-center">Unit</th>
                <th className="text-right">Current Stock</th>
                <th className="text-right">Reorder Level</th>
                <th className="text-right">Stock Value</th>
                <th className="text-right">Sale Rate</th>
                <th>Tax Group</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="text-center py-8">
                    <div className="flex items-center justify-center gap-2 text-gray-500">
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Loading...
                    </div>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-gray-500">
                    {searchTerm || lowStockOnly ? 'No items match your filters' : 'No stock items found. Add items from the Items page.'}
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => {
                  const isLowStock = item.opening_stock <= item.reorder_level && item.reorder_level > 0
                  const stockValue = item.opening_stock * item.purchase_rate
                  return (
                    <tr key={item.id} className={isLowStock ? 'bg-red-50 dark:bg-red-900/10' : ''}>
                      <td>
                        <p className="font-medium">{item.name}</p>
                        {item.item_type === 'service' && <span className="badge badge-info text-xs">Service</span>}
                      </td>
                      <td>{item.sku || <span className="text-gray-400">—</span>}</td>
                      <td className="text-center font-mono text-sm">{item.unit_short}</td>
                      <td className="text-right font-medium {isLowStock ? 'text-red-600' : ''}">
                        {item.opening_stock} {item.unit_short}
                      </td>
                      <td className="text-right text-gray-500">
                        {item.reorder_level > 0 ? `${item.reorder_level} ${item.unit_short}` : '—'}
                      </td>
                      <td className="text-right font-medium">
                        ₹{stockValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </td>
                      <td className="text-right">
                        ₹{item.sale_rate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td>{item.tax_group_name || <span className="text-gray-400">—</span>}</td>
                      <td>
                        {isLowStock ? (
                          <span className="badge badge-danger flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Low Stock
                          </span>
                        ) : (
                          <span className="badge badge-success">In Stock</span>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'