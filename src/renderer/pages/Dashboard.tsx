import { useQuery } from '@tanstack/react-query'
import { TrendingUp, TrendingDown, Users, Package, ShoppingCart, Truck, Rupee, CreditCard, AlertTriangle, Calendar } from 'lucide-react'
import { electronAPI } from '@renderer/utils/electron'
import { useCompanyStore } from '@renderer/stores/companyStore'
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns'

const today = new Date()
const startOfCurrentMonth = startOfMonth(today)
const endOfCurrentMonth = endOfMonth(today)
const startOfLastMonth = startOfMonth(subDays(today, 30))
const endOfLastMonth = endOfMonth(subDays(today, 30))

const formatDate = (date: Date) => format(date, 'yyyy-MM-dd')

export default function Dashboard() {
  const { currentCompany } = useCompanyStore()

  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats', currentCompany?.id],
    queryFn: async () => {
      if (!currentCompany) return null

      const companyId = currentCompany.id

      // Total parties
      const parties = await electronAPI.db.query(
        'SELECT COUNT(*) as count FROM parties WHERE company_id = ? AND is_active = 1',
        [companyId]
      )

      // Total items
      const items = await electronAPI.db.query(
        'SELECT COUNT(*) as count FROM items WHERE company_id = ? AND is_active = 1',
        [companyId]
      )

      // Sales this month
      const salesThisMonth = await electronAPI.db.query(
        `SELECT COUNT(*) as count, COALESCE(SUM(grand_total), 0) as total
         FROM vouchers
         WHERE company_id = ? AND voucher_type = 'sales'
         AND voucher_date BETWEEN ? AND ?`,
        [companyId, formatDate(startOfCurrentMonth), formatDate(endOfCurrentMonth)]
      )

      // Sales last month
      const salesLastMonth = await electronAPI.db.query(
        `SELECT COUNT(*) as count, COALESCE(SUM(grand_total), 0) as total
         FROM vouchers
         WHERE company_id = ? AND voucher_type = 'sales'
         AND voucher_date BETWEEN ? AND ?`,
        [companyId, formatDate(startOfLastMonth), formatDate(endOfLastMonth)]
      )

      // Purchases this month
      const purchasesThisMonth = await electronAPI.db.query(
        `SELECT COUNT(*) as count, COALESCE(SUM(grand_total), 0) as total
         FROM vouchers
         WHERE company_id = ? AND voucher_type = 'purchase'
         AND voucher_date BETWEEN ? AND ?`,
        [companyId, formatDate(startOfCurrentMonth), formatDate(endOfCurrentMonth)]
      )

      // Outstanding receivables
      const receivables = await electronAPI.db.query(
        `SELECT
           p.name,
           COALESCE(SUM(CASE WHEN v.voucher_type = 'sales' THEN v.grand_total ELSE 0 END), 0) as sales_total,
           COALESCE(SUM(CASE WHEN v.voucher_type = 'receipt' THEN v.grand_total ELSE 0 END), 0) as receipt_total
         FROM parties p
         LEFT JOIN vouchers v ON v.party_id = p.id AND v.company_id = ?
         WHERE p.company_id = ? AND p.party_type IN ('customer', 'both')
         GROUP BY p.id
         HAVING sales_total > receipt_total
         ORDER BY (sales_total - receipt_total) DESC
         LIMIT 10`,
        [companyId, companyId]
      )

      // Low stock items
      const lowStock = await electronAPI.db.query(
        `SELECT i.name, i.opening_stock, i.reorder_level, u.short_name as unit
         FROM items i
         LEFT JOIN units u ON u.id = i.unit_id
         WHERE i.company_id = ? AND i.is_active = 1 AND i.opening_stock <= i.reorder_level AND i.reorder_level > 0
         ORDER BY (i.opening_stock / i.reorder_level) ASC
         LIMIT 10`,
        [companyId]
      )

      // Recent invoices
      const recentInvoices = await electronAPI.db.query(
        `SELECT v.*, p.name as party_name
         FROM vouchers v
         LEFT JOIN parties p ON p.id = v.party_id
         WHERE v.company_id = ? AND v.voucher_type IN ('sales', 'purchase')
         ORDER BY v.created_at DESC
         LIMIT 5`,
        [companyId]
      )

      return {
        parties: parties.rows[0]?.count || 0,
        items: items.rows[0]?.count || 0,
        salesThisMonth: salesThisMonth.rows[0] || { count: 0, total: 0 },
        salesLastMonth: salesLastMonth.rows[0] || { count: 0, total: 0 },
        purchasesThisMonth: purchasesThisMonth.rows[0] || { count: 0, total: 0 },
        receivables: receivables.rows,
        lowStock: lowStock.rows,
        recentInvoices: recentInvoices.rows,
      }
    },
    enabled: !!currentCompany,
  })

  if (!currentCompany) {
    return (
      <div className="text-center py-12">
        <Package className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">No Company Selected</h2>
        <p className="text-gray-500 dark:text-gray-400 mt-2">Please set up a company to view dashboard</p>
      </div>
    )
  }

  const salesGrowth = stats?.salesLastMonth.total > 0
    ? ((stats.salesThisMonth.total - stats.salesLastMonth.total) / stats.salesLastMonth.total) * 100
    : 0

  const statCards = [
    {
      title: 'Total Parties',
      value: stats?.parties || 0,
      icon: Users,
      color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30',
      trend: '+5%',
      trendUp: true,
    },
    {
      title: 'Total Items',
      value: stats?.items || 0,
      icon: Package,
      color: 'text-green-600 bg-green-100 dark:bg-green-900/30',
      trend: '+12',
      trendUp: true,
    },
    {
      title: 'Sales This Month',
      value: `₹${(stats?.salesThisMonth.total || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
      icon: ShoppingCart,
      color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30',
      trend: `${salesGrowth >= 0 ? '+' : ''}${salesGrowth.toFixed(1)}%`,
      trendUp: salesGrowth >= 0,
    },
    {
      title: 'Purchases This Month',
      value: `₹${(stats?.purchasesThisMonth.total || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
      icon: Truck,
      color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30',
      trend: '+8%',
      trendUp: true,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400">Welcome back! Here's what's happening with your business.</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Calendar className="w-4 h-4" />
          <span>{format(today, 'EEEE, MMMM d, yyyy')}</span>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <div key={i} className="stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="stat-label">{stat.title}</p>
                <p className="stat-value">{stat.value}</p>
                <div className="stat-trend">
                  <span className={stat.trendUp ? 'stat-trend-up' : 'stat-trend-down'}>
                    {stat.trendUp ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                    {stat.trend} vs last month
                  </span>
                </div>
              </div>
              <div className={`p-3 rounded-xl ${stat.color}`}>
                <stat.icon className="w-6 h-6" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts & Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Outstanding Receivables */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="section-title">Outstanding Receivables</h2>
            <a href="/reports" className="text-sm text-blue-600 hover:text-blue-700">View All</a>
          </div>
          <div className="card-body">
            {stats?.receivables?.length > 0 ? (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Party</th>
                      <th className="text-right">Outstanding</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.receivables.slice(0, 5).map((party: any) => {
                      const outstanding = (party.sales_total || 0) - (party.receipt_total || 0)
                      return (
                        <tr key={party.name}>
                          <td className="font-medium">{party.name}</td>
                          <td className="text-right text-red-600 font-medium">
                            ₹{outstanding.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <CreditCard className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No outstanding receivables</p>
              </div>
            )}
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="section-title flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-600" />
              Low Stock Alerts
            </h2>
            <a href="/stock" className="text-sm text-blue-600 hover:text-blue-700">View All</a>
          </div>
          <div className="card-body">
            {stats?.lowStock?.length > 0 ? (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th className="text-right">Current Stock</th>
                      <th className="text-right">Reorder Level</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.lowStock.slice(0, 5).map((item: any) => (
                      <tr key={item.name}>
                        <td className="font-medium">{item.name}</td>
                        <td className="text-right text-red-600 font-medium">
                          {item.opening_stock} {item.unit}
                        </td>
                        <td className="text-right text-gray-500">
                          {item.reorder_level} {item.unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Package className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>All items well stocked</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h2 className="section-title">Recent Activity</h2>
          <a href="/sales" className="text-sm text-blue-600 hover:text-blue-700">View All</a>
        </div>
        <div className="card-body">
          {stats?.recentInvoices?.length > 0 ? (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Party</th>
                    <th>Voucher #</th>
                    <th className="text-right">Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentInvoices.map((inv: any) => (
                    <tr key={inv.id}>
                      <td>{format(new Date(inv.voucher_date), 'dd MMM yyyy')}</td>
                      <td>
                        <span className={`badge ${inv.voucher_type === 'sales' ? 'badge-success' : 'badge-info'}`}>
                          {inv.voucher_type === 'sales' ? 'Sale' : 'Purchase'}
                        </span>
                      </td>
                      <td>{inv.party_name || 'N/A'}</td>
                      <td className="font-mono">{inv.voucher_number}</td>
                      <td className="text-right font-medium">
                        ₹{Number(inv.grand_total).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </td>
                      <td>
                        <span className={clsx('badge', inv.status === 'confirmed' ? 'badge-success' : inv.status === 'cancelled' ? 'badge-danger' : 'badge-gray')}>
                          {inv.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <ShoppingCart className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No recent activity. Create your first invoice!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Need to import clsx
import clsx from 'clsx'