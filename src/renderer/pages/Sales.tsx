import { Plus, Search, Filter, Download, Upload, FileText, CreditCard, Truck } from 'lucide-react'
import { useCompanyStore } from '@renderer/stores/companyStore'

export default function Sales() {
  const { currentCompany } = useCompanyStore()

  if (!currentCompany) {
    return (
      <div className="text-center py-12">
        <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">No Company Selected</h2>
        <p className="text-gray-500 dark:text-gray-400 mt-2">Please set up a company to create sales invoices</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header flex flex-col sm:flex-row sm:items-center gap-4">
        <div>
          <h1 className="page-title">Sales Invoices</h1>
          <p className="text-gray-500 dark:text-gray-400">Create and manage sales invoices</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-primary">
            <Plus className="w-4 h-4" />
            New Invoice
          </button>
          <button className="btn-outline">
            <CreditCard className="w-4 h-4" />
            POS Sale
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="This Month" value="₹0" subtitle="0 invoices" icon={FileText} color="text-blue-600 bg-blue-100 dark:bg-blue-900/30" />
        <StatCard title="Pending Payment" value="₹0" subtitle="0 invoices" icon={CreditCard} color="text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30" />
        <StatCard title="Delivered" value="₹0" subtitle="0 invoices" icon={Truck} color="text-green-600 bg-green-100 dark:bg-green-900/30" />
        <StatCard title="Cancelled" value="₹0" subtitle="0 invoices" icon={FileText} color="text-red-600 bg-red-100 dark:bg-red-900/30" />
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-body">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input type="text" placeholder="Search invoices..." className="input pl-10 w-64" />
            </div>
            <select className="input w-40">
              <option value="all">All Status</option>
              <option value="draft">Draft</option>
              <option value="confirmed">Confirmed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <select className="input w-40">
              <option value="month">This Month</option>
              <option value="quarter">This Quarter</option>
              <option value="year">This Year</option>
              <option value="custom">Custom Range</option>
            </select>
            <div className="flex-1" />
            <div className="flex items-center gap-2">
              <button className="btn-outline"><Download className="w-4 h-4" /> Export</button>
              <button className="btn-outline"><Upload className="w-4 h-4" /> Import</button>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      <div className="card">
        <div className="card-body py-16 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No Sales Invoices Yet</h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6">Get started by creating your first sales invoice</p>
          <button className="btn-primary">
            <Plus className="w-4 h-4" />
            Create First Invoice
          </button>
        </div>
      </div>
    </div>
  )
}

function StatCard({ title, value, subtitle, icon: Icon, color }: {
  title: string
  value: string
  subtitle: string
  icon: React.ComponentType<{ className?: string }>
  color: string
}) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="stat-label">{title}</p>
          <p className="stat-value">{value}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
        </div>
        <div className={`p-3 rounded-xl ${color}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  )
}