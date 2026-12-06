import { Download, FileText, BarChart3, TrendingUp, CreditCard, Users, Package, Calendar, Filter } from 'lucide-react'
import { useCompanyStore } from '@renderer/stores/companyStore'

interface Report {
  id: string
  name: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  category: string
  color: string
}

const reports: Report[] = [
  // Sales Reports
  { id: 'sales-register', name: 'Sales Register', description: 'Detailed list of all sales invoices', icon: FileText, category: 'Sales', color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30' },
  { id: 'sales-summary', name: 'Sales Summary', description: 'Summary of sales by period', icon: BarChart3, category: 'Sales', color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30' },
  { id: 'sales-by-item', name: 'Sales by Item', description: 'Item-wise sales analysis', icon: Package, category: 'Sales', color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30' },
  { id: 'sales-by-party', name: 'Sales by Party', description: 'Customer-wise sales analysis', icon: Users, category: 'Sales', color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30' },
  { id: 'gstr1', name: 'GSTR-1 Report', description: 'GST Return GSTR-1 data', icon: FileText, category: 'Sales', color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30' },

  // Purchase Reports
  { id: 'purchase-register', name: 'Purchase Register', description: 'Detailed list of all purchase invoices', icon: FileText, category: 'Purchases', color: 'text-green-600 bg-green-100 dark:bg-green-900/30' },
  { id: 'purchase-summary', name: 'Purchase Summary', description: 'Summary of purchases by period', icon: BarChart3, category: 'Purchases', color: 'text-green-600 bg-green-100 dark:bg-green-900/30' },
  { id: 'purchase-by-item', name: 'Purchase by Item', description: 'Item-wise purchase analysis', icon: Package, category: 'Purchases', color: 'text-green-600 bg-green-100 dark:bg-green-900/30' },
  { id: 'purchase-by-party', name: 'Purchase by Party', description: 'Supplier-wise purchase analysis', icon: Users, category: 'Purchases', color: 'text-green-600 bg-green-100 dark:bg-green-900/30' },

  // Stock Reports
  { id: 'stock-summary', name: 'Stock Summary', description: 'Current stock levels and values', icon: Package, category: 'Stock', color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30' },
  { id: 'stock-movement', name: 'Stock Movement', description: 'Inward/outward stock movements', icon: TrendingUp, category: 'Stock', color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30' },
  { id: 'low-stock', name: 'Low Stock Report', description: 'Items below reorder level', icon: AlertTriangle, category: 'Stock', color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30' },
  { id: 'stock-valuation', name: 'Stock Valuation', description: 'Stock valuation at cost/sale rate', icon: BarChart3, category: 'Stock', color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30' },

  // Accounting Reports
  { id: 'day-book', name: 'Day Book', description: 'Daily transaction summary', icon: FileText, category: 'Accounting', color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30' },
  { id: 'ledger', name: 'Party Ledger', description: 'Detailed ledger for a party', icon: Users, category: 'Accounting', color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30' },
  { id: 'trial-balance', name: 'Trial Balance', description: 'Trial balance report', icon: BarChart3, category: 'Accounting', color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30' },
  { id: 'profit-loss', name: 'Profit & Loss', description: 'Income statement', icon: TrendingUp, category: 'Accounting', color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30' },
  { id: 'balance-sheet', name: 'Balance Sheet', description: 'Financial position statement', icon: FileText, category: 'Accounting', color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30' },
  { id: 'cash-flow', name: 'Cash Flow', description: 'Cash flow statement', icon: CreditCard, category: 'Accounting', color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30' },

  // GST Reports
  { id: 'gstr1', name: 'GSTR-1', description: 'Monthly/Quarterly outward supplies', icon: FileText, category: 'GST', color: 'text-red-600 bg-red-100 dark:bg-red-900/30' },
  { id: 'gstr3b', name: 'GSTR-3B', description: 'Monthly summary return', icon: FileText, category: 'GST', color: 'text-red-600 bg-red-100 dark:bg-red-900/30' },
  { id: 'gstr2a', name: 'GSTR-2A', description: 'Auto-drafted inward supplies', icon: FileText, category: 'GST', color: 'text-red-600 bg-red-100 dark:bg-red-900/30' },
  { id: 'e-invoice', name: 'E-Invoice Report', description: 'IRN generation status', icon: FileText, category: 'GST', color: 'text-red-600 bg-red-100 dark:bg-red-900/30' },
  { id: 'eway-bill', name: 'E-Way Bill Report', description: 'E-way bill generation status', icon: Truck, category: 'GST', color: 'text-red-600 bg-red-100 dark:bg-red-900/30' },
]

const categories = ['All', 'Sales', 'Purchases', 'Stock', 'Accounting', 'GST']

export default function Reports() {
  const { currentCompany } = useCompanyStore()
  const [activeCategory, setActiveCategory] = useState('All')

  const filteredReports = activeCategory === 'All'
    ? reports
    : reports.filter(r => r.category === activeCategory)

  const groupedReports = filteredReports.reduce((acc, report) => {
    if (!acc[report.category]) acc[report.category] = []
    acc[report.category].push(report)
    return acc
  }, {} as Record<string, Report[]>)

  if (!currentCompany) {
    return (
      <div className="text-center py-12">
        <BarChart3 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">No Company Selected</h2>
        <p className="text-gray-500 dark:text-gray-400 mt-2">Please set up a company to view reports</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header flex flex-col sm:flex-row sm:items-center gap-4">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="text-gray-500 dark:text-gray-400">Generate and view business reports</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-outline">
            <Download className="w-4 h-4" />
            Scheduled Reports
          </button>
          <button className="btn-outline">
            <Calendar className="w-4 h-4" />
            Custom Report
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="card">
        <div className="card-body py-2">
          <div className="flex flex-wrap gap-2">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={clsx(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                  activeCategory === cat
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Report Cards */}
      <div className="space-y-6">
        {Object.entries(groupedReports).map(([category, catReports]) => (
          <div key={category}>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-600" />
              {category}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {catReports.map(report => (
                <ReportCard key={report.id} report={report} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ReportCard({ report }: { report: Report }) {
  return (
    <button className="card p-5 hover:shadow-md transition-shadow group">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className={`p-3 rounded-xl ${report.color}`}>
            <report.icon className="w-6 h-6" />
          </div>
          <h4 className="font-medium text-gray-900 dark:text-white mt-3 group-hover:text-blue-600 transition-colors">
            {report.name}
          </h4>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{report.description}</p>
        </div>
        <Download className="w-5 h-5 text-gray-400 group-hover:text-blue-600 transition-colors" />
      </div>
    </button>
  )
}

import { useState } from 'react'
import { AlertTriangle, Truck, Calendar } from 'lucide-react'
import clsx from 'clsx'