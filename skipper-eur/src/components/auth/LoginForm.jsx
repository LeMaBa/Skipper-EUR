import { useState, useMemo } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { Check, X } from 'lucide-react'
import ThemeToggle from '../shared/ThemeToggle'

const LoginForm = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isRegister, setIsRegister] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()

  // Passwort-Validierung
  const passwordValidation = useMemo(() => {
    return {
      minLength: password.length >= 8,
      hasUpperCase: /[A-Z]/.test(password),
      hasLowerCase: /[a-z]/.test(password),
      hasNumber: /[0-9]/.test(password),
      hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    }
  }, [password])

  const isPasswordValid = Object.values(passwordValidation).every(Boolean)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Bei Registrierung: Passwort-Validierung prüfen
    if (isRegister && !isPasswordValid) {
      setError('Bitte erfülle alle Passwort-Anforderungen.')
      return
    }

    setLoading(true)

    try {
      if (isRegister) {
        await signUp(email, password)
        alert('Registrierung erfolgreich! Sie können sich jetzt anmelden.')
        setIsRegister(false)
        setPassword('')
      } else {
        await signIn(email, password)
        navigate('/')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto mt-8 p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          {isRegister ? 'Registrieren' : 'Anmelden'}
        </h2>
        <ThemeToggle />
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded border border-red-200 dark:border-red-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            E-Mail
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            placeholder="max@example.com"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Passwort
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={isRegister ? 8 : 6}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            placeholder={isRegister ? "Mindestens 8 Zeichen" : "Passwort eingeben"}
          />

          {/* Passwort-Anforderungen nur bei Registrierung */}
          {isRegister && password.length > 0 && (
            <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
              <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                Passwort-Anforderungen:
              </p>
              <div className="space-y-1">
                <PasswordRequirement
                  met={passwordValidation.minLength}
                  text="Mindestens 8 Zeichen"
                />
                <PasswordRequirement
                  met={passwordValidation.hasUpperCase}
                  text="Mindestens ein Großbuchstabe (A-Z)"
                />
                <PasswordRequirement
                  met={passwordValidation.hasLowerCase}
                  text="Mindestens ein Kleinbuchstabe (a-z)"
                />
                <PasswordRequirement
                  met={passwordValidation.hasNumber}
                  text="Mindestens eine Zahl (0-9)"
                />
                <PasswordRequirement
                  met={passwordValidation.hasSpecialChar}
                  text="Mindestens ein Sonderzeichen (!@#$%...)"
                />
              </div>
            </div>
          )}

          {!isRegister && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Mindestens 6 Zeichen
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || (isRegister && password.length > 0 && !isPasswordValid)}
          className="w-full px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          {loading ? 'Lädt...' : isRegister ? 'Registrieren' : 'Anmelden'}
        </button>
      </form>

      <button
        onClick={() => {
          setIsRegister(!isRegister)
          setError('')
          setPassword('')
        }}
        className="mt-4 text-sm text-primary dark:text-blue-400 hover:underline"
      >
        {isRegister
          ? 'Bereits registriert? Anmelden'
          : 'Noch kein Konto? Registrieren'}
      </button>
    </div>
  )
}

// Helper-Komponente für Passwort-Anforderungen
const PasswordRequirement = ({ met, text }) => (
  <div className="flex items-center gap-2 text-xs">
    {met ? (
      <Check size={14} className="text-green-600 dark:text-green-400 flex-shrink-0" />
    ) : (
      <X size={14} className="text-red-500 dark:text-red-400 flex-shrink-0" />
    )}
    <span className={met ? 'text-green-700 dark:text-green-400' : 'text-gray-600 dark:text-gray-400'}>
      {text}
    </span>
  </div>
)

export default LoginForm
