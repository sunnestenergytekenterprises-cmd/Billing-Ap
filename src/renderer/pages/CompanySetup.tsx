import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, ArrowLeft, CheckCircle, Loader2 } from 'lucide-react'
import { useCompanyStore } from '@renderer/stores/companyStore'

const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
]

const GST_TYPES = [
  { value: 'regular', label: 'Regular', description: 'Normal GST registration' },
  { value: 'composition', label: 'Composition', description: 'Composition scheme (turnover ≤ ₹1.5 Cr)' },
  { value: 'unregistered', label: 'Unregistered', description: 'No GST registration' },
]

export default function CompanySetup() {
  const [step, setStep] = useState(1)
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
    website: '',
    invoice_prefix: 'INV',
    invoice_start_number: 1,
    gst_type: 'regular',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()
  const { createCompany, loadCompanies } = useCompanyStore()

  const validateStep = (stepNum: number): boolean => {
    const newErrors: Record<string, string> = {}

    if (stepNum === 1) {
      if (!formData.name.trim()) newErrors.name = 'Company name is required'
      if (!formData.gstin.trim()) newErrors.gstin = 'GSTIN is required'
      else if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(formData.gstin)) {
        newErrors.gstin = 'Invalid GSTIN format'
      }
      if (formData.pan && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(formData.pan)) {
        newErrors.pan = 'Invalid PAN format'
      }
    }

    if (stepNum === 2) {
      if (!formData.address.trim()) newErrors.address = 'Address is required'
      if (!formData.city.trim()) newErrors.city = 'City is required'
      if (!formData.state) newErrors.state = 'State is required'
      if (!formData.pincode.trim()) newErrors.pincode = 'Pincode is required'
      else if (!/^[1-9][0-9]{5}$/.test(formData.pincode)) newErrors.pincode = 'Invalid pincode'
      if (!formData.phone.trim()) newErrors.phone = 'Phone is required'
      else if (!/^[6-9]\d{9}$/.test(formData.phone)) newErrors.phone = 'Invalid phone number'
      if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        newErrors.email = 'Invalid email format'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateStep(step)) return

    if (step < 3) {
      setStep(step + 1)
      return
    }

    setIsLoading(true)
    try {
      await createCompany(formData)
      await loadCompanies()
      navigate('/dashboard')
    } catch (error) {
      console.error('Failed to create company:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  const steps = [
    { num: 1, title: 'Basic Details', desc: 'Company name, GSTIN, PAN' },
    { num: 2, title: 'Address & Contact', desc: 'Address, phone, email' },
    { num: 3, title: 'Invoice Settings', desc: 'Prefix, numbering, GST type' },
  ]

  return (
    <div className="max-w-2xl mx-auto">
      {/* Progress indicator */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {steps.map((s, i) => (
            <div key={s.num} className="flex flex-col items-center">
              <div
                className={`
                  w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-all
                  ${i < step - 1 ? 'bg-green-600 text-white' : i === step - 1 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400'}
                `}
              >
                {i < step - 1 ? <CheckCircle className="w-5 h-5" /> : s.num}
              </div>
              <span className={`text-xs font-medium mt-1 ${i < step ? 'text-gray-900 dark:text-white' : 'text-gray-500'}`}>
                {s.title}
              </span>
            </div>
          ))}
          <div className="flex-1 h-1 bg-gray-200 dark:bg-gray-700 mx-2" />
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="card">
        <div className="card-header">
          <div className="flex items-center gap-3">
            <Building2 className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">Company Setup</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {steps[step - 1].desc}
              </p>
            </div>
          </div>
        </div>

        <div className="card-body">
          {/* Step 1: Basic Details */}
          {step === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="name" className="label">Company Legal Name <span className="text-red-500">*</span></label>
                  <input
                    id="name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    className={clsx('input', errors.name && 'input-error')}
                    placeholder="As per PAN/GST registration"
                  />
                  {errors.name && <p className="text-sm text-red-500 mt-1">{errors.name}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="trade_name" className="label">Trade Name</label>
                  <input
                    id="trade_name"
                    type="text"
                    value={formData.trade_name}
                    onChange={(e) => handleInputChange('trade_name', e.target.value)}
                    className="input"
                    placeholder="Display name (optional)"
                  />
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="gstin" className="label">GSTIN <span className="text-red-500">*</span></label>
                  <input
                    id="gstin"
                    type="text"
                    value={formData.gstin}
                    onChange={(e) => handleInputChange('gstin', e.target.value.toUpperCase())}
                    className={clsx('input', errors.gstin && 'input-error')}
                    placeholder="29AAAAA0000A1Z5"
                    maxLength={15}
                  />
                  {errors.gstin && <p className="text-sm text-red-500 mt-1">{errors.gstin}</p>}
                  <p className="text-xs text-gray-500 mt-1">15-character GST Identification Number</p>
                </div>

                <div className="form-group">
                  <label htmlFor="pan" className="label">PAN</label>
                  <input
                    id="pan"
                    type="text"
                    value={formData.pan}
                    onChange={(e) => handleInputChange('pan', e.target.value.toUpperCase())}
                    className={clsx('input', errors.pan && 'input-error')}
                    placeholder="AAAAA0000A"
                    maxLength={10}
                  />
                  {errors.pan && <p className="text-sm text-red-500 mt-1">{errors.pan}</p>}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Address & Contact */}
          {step === 2 && (
            <div className="space-y-4 animate-fade-in">
              <div className="form-group">
                <label htmlFor="address" className="label">Address <span className="text-red-500">*</span></label>
                <textarea
                  id="address"
                  rows={3}
                  value={formData.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  className={clsx('input', errors.address && 'input-error')}
                  placeholder="Complete address for invoices"
                />
                {errors.address && <p className="text-sm text-red-500 mt-1">{errors.address}</p>}
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="city" className="label">City <span className="text-red-500">*</span></label>
                  <input
                    id="city"
                    type="text"
                    value={formData.city}
                    onChange={(e) => handleInputChange('city', e.target.value)}
                    className={clsx('input', errors.city && 'input-error')}
                  />
                  {errors.city && <p className="text-sm text-red-500 mt-1">{errors.city}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="state" className="label">State <span className="text-red-500">*</span></label>
                  <select
                    id="state"
                    value={formData.state}
                    onChange={(e) => handleInputChange('state', e.target.value)}
                    className={clsx('input', errors.state && 'input-error')}
                  >
                    <option value="">Select State</option>
                    {STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {errors.state && <p className="text-sm text-red-500 mt-1">{errors.state}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="pincode" className="label">Pincode <span className="text-red-500">*</span></label>
                  <input
                    id="pincode"
                    type="text"
                    value={formData.pincode}
                    onChange={(e) => handleInputChange('pincode', e.target.value)}
                    className={clsx('input', errors.pincode && 'input-error')}
                    maxLength={6}
                  />
                  {errors.pincode && <p className="text-sm text-red-500 mt-1">{errors.pincode}</p>}
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="phone" className="label">Phone <span className="text-red-500">*</span></label>
                  <input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    className={clsx('input', errors.phone && 'input-error')}
                    placeholder="9876543210"
                    maxLength={10}
                  />
                  {errors.phone && <p className="text-sm text-red-500 mt-1">{errors.phone}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="email" className="label">Email</label>
                  <input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className={clsx('input', errors.email && 'input-error')}
                    placeholder="contact@company.com"
                  />
                  {errors.email && <p className="text-sm text-red-500 mt-1">{errors.email}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="website" className="label">Website</label>
                  <input
                    id="website"
                    type="url"
                    value={formData.website}
                    onChange={(e) => handleInputChange('website', e.target.value)}
                    className="input"
                    placeholder="https://company.com"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Invoice Settings */}
          {step === 3 && (
            <div className="space-y-4 animate-fade-in">
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="invoice_prefix" className="label">Invoice Prefix</label>
                  <input
                    id="invoice_prefix"
                    type="text"
                    value={formData.invoice_prefix}
                    onChange={(e) => handleInputChange('invoice_prefix', e.target.value.toUpperCase())}
                    className="input"
                    maxLength={10}
                  />
                  <p className="text-xs text-gray-500 mt-1">e.g., INV, SAL, BILL</p>
                </div>

                <div className="form-group">
                  <label htmlFor="invoice_start_number" className="label">Starting Number</label>
                  <input
                    id="invoice_start_number"
                    type="number"
                    value={formData.invoice_start_number}
                    onChange={(e) => handleInputChange('invoice_start_number', e.target.value)}
                    className="input"
                    min="1"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="label">GST Registration Type</label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {GST_TYPES.map(type => (
                    <button
                      type="button"
                      onClick={() => handleInputChange('gst_type', type.value)}
                      className={clsx(
                        'p-4 border-2 rounded-lg text-left transition-all',
                        formData.gst_type === type.value
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                      )}
                    >
                      <div className="font-medium text-gray-900 dark:text-white">{type.label}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">{type.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                <h4 className="font-medium text-gray-900 dark:text-white mb-2">Preview</h4>
                <div className="font-mono text-lg text-blue-600 dark:text-blue-400">
                  {formData.invoice_prefix || 'INV'}-{String(formData.invoice_start_number).padStart(6, '0')}
                </div>
                <p className="text-sm text-gray-500 mt-1">First invoice will be: <strong>{formData.invoice_prefix || 'INV'}-{String(formData.invoice_start_number).padStart(6, '0')}</strong></p>
              </div>
            </div>
          )}
        </div>

        <div className="card-footer flex justify-between">
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            disabled={step === 1}
            className="btn-secondary"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <button
            type="submit"
            disabled={isLoading}
            className="btn-primary"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </span>
            ) : step === 3 ? (
              'Complete Setup'
            ) : (
              <span className="flex items-center gap-2">
                Next
                <ArrowLeft className="w-4 h-4 rotate-180" />
              </span>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

// Need to import clsx
import clsx from 'clsx'