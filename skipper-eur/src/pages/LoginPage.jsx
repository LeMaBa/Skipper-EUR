import LoginForm from '../components/auth/LoginForm'
import { Ship } from 'lucide-react'

const LoginPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 dark:from-gray-900 dark:to-gray-800 py-12 px-4">
      <div className="max-w-md mx-auto">
        {/* Logo/Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-full mb-4">
            <Ship size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Skipper EÜR</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">Einnahmen-Überschuss-Rechnung</p>
        </div>

        {/* Login Form */}
        <LoginForm />
      </div>
    </div>
  )
}

export default LoginPage
