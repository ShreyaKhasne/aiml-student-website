import { FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, GraduationCap, ShieldCheck, UserRound, UsersRound } from 'lucide-react'
import { login, register } from '../../services/api'
import { connectRealtime } from '../../services/realtime'

type Role = 'Student' | 'Admin' | 'Faculty' | 'Proctor'

const roles = [
  { name: 'Student' as Role, icon: GraduationCap },
  { name: 'Admin' as Role, icon: ShieldCheck },
  { name: 'Faculty' as Role, icon: UsersRound },
  { name: 'Proctor' as Role, icon: UserRound },
]

export default function LoginPage() {
  const navigate = useNavigate()
  const [role, setRole] = useState<Role>('Student')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [fullName, setFullName] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [accountCreated, setAccountCreated] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!identifier.trim()) nextErrors.identifier = 'Email or username is required.'
    if (!password) nextErrors.password = 'Password is required.'
    if (identifier.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
      nextErrors.identifier = 'Enter a valid institutional email address.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setLoading(true)
    try {
      const result = await login(identifier.trim(), password, role)
      localStorage.setItem('portal_token', result.token)
      localStorage.setItem('portal_user', JSON.stringify(result.user))
      connectRealtime()
      navigate(`/${result.user.role.toLowerCase()}/dashboard`)
    } catch (error) {
      setErrors({ identifier: error instanceof Error ? error.message : 'Unable to sign in.' })
    } finally {
      setLoading(false)
    }
  }

  const createAccount = async (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!fullName.trim()) nextErrors.fullName = 'Full name is required.'
    if (!identifier.trim()) nextErrors.identifier = 'Institutional email is required.'
    if (identifier && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) nextErrors.identifier = 'Enter a valid institutional email address.'
    if (!password) nextErrors.password = 'Password is required.'
    if (password && password.length < 8) nextErrors.password = 'Password must be at least 8 characters.'
    if (!confirmPassword) nextErrors.confirmPassword = 'Please confirm your password.'
    if (confirmPassword && password !== confirmPassword) nextErrors.confirmPassword = 'Passwords do not match.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setLoading(true)
    try {
      await register({
        name: fullName.trim(),
        identifier: identifier.trim(),
        email: identifier.trim(),
        password,
        role
      })
      setMode('login')
      setPassword('')
      setConfirmPassword('')
      setAccountCreated(true)
    } catch (error) {
      setErrors({ identifier: error instanceof Error ? error.message : 'Unable to create account.' })
    } finally {
      setLoading(false)
    }
  }

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode)
    setErrors({})
    setAccountCreated(false)
  }

  return (
    <main className="login-page">
      <section className="login-brand">
        <div className="brand-header">
          <img src="/sanjivani-logo.svg" alt="Sanjivani University" />
          <div>
            <strong>SANJIVANI UNIVERSITY</strong>
            <span>KNOWLEDGE · SERVICE · EXCELLENCE</span>
          </div>
        </div>
        <div className="brand-content">
          <p className="eyebrow">University examination system</p>
          <h1>Secure Online<br />Examination Portal</h1>
          <p>A secure and reliable digital examination platform for Sanjivani University.</p>
          <div className="brand-trust">
            <ShieldCheck size={22} />
            <div><strong>Authorized access only</strong><span>Protected academic environment</span></div>
          </div>
        </div>
        <footer>Sanjivani University | Secure Examination System</footer>
      </section>

      <section className="login-panel">
        {mode === 'login' ? (
        <form className="login-card" onSubmit={submit} noValidate>
          <div className="login-heading">
            <span className="mobile-logo"><img src="/sanjivani-logo.svg" alt="" /></span>
            <h2>Welcome Back</h2>
            <p>Sign in to access your examination portal.</p>
          </div>
          {accountCreated && <p className="account-success">Account created successfully. Sign in to continue.</p>}

          <fieldset className="role-selector">
            <legend>Select your role</legend>
            <div>
              {roles.map(({ name, icon: Icon }) => (
                <button type="button" key={name} className={role === name ? 'active' : ''} onClick={() => setRole(name)} aria-pressed={role === name}>
                  <Icon size={19} />
                  <span>{name}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <label htmlFor="identifier">Institutional Email / Username</label>
          <input id="identifier" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="name@sanjivani.edu.in" aria-invalid={!!errors.identifier} />
          {errors.identifier && <span className="field-error">{errors.identifier}</span>}

          <label htmlFor="password">Password</label>
          <div className="password-field">
            <input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" aria-invalid={!!errors.password} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          {errors.password && <span className="field-error">{errors.password}</span>}

          <div className="form-options">
            <label className="check"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> <span>Remember me</span></label>
            <button type="button" className="link-button" onClick={() => alert('Password recovery would be handled by the university identity service.')}>Forgot Password?</button>
          </div>
          <button className="primary-button sign-in" type="submit" disabled={loading}>{loading ? <><span className="spinner" /> Signing in...</> : 'Sign In'}</button>
          <p className="create-account-row">New to the portal? <button type="button" className="link-button" onClick={() => switchMode('register')}>Create Account</button></p>
          <p className="authorization">Authorized university users only.</p>
        </form>
        ) : (
        <form className="login-card register-card" onSubmit={createAccount} noValidate>
          <button type="button" className="back-login" onClick={() => switchMode('login')}><ArrowLeft size={16} /> Back to Sign In</button>
          <div className="login-heading">
            <h2>Create Account</h2>
            <p>Create your Sanjivani University portal account.</p>
          </div>

          <fieldset className="role-selector">
            <legend>Select account role</legend>
            <div>
              {roles.map(({ name, icon: Icon }) => (
                <button type="button" key={name} className={role === name ? 'active' : ''} onClick={() => setRole(name)} aria-pressed={role === name}>
                  <Icon size={19} /><span>{name}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <label htmlFor="fullName">Full Name</label>
          <input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Enter your full name" aria-invalid={!!errors.fullName} />
          {errors.fullName && <span className="field-error">{errors.fullName}</span>}

          <label htmlFor="registerIdentifier">Institutional Email</label>
          <input id="registerIdentifier" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="name@sanjivani.edu.in" aria-invalid={!!errors.identifier} />
          {errors.identifier && <span className="field-error">{errors.identifier}</span>}

          <label htmlFor="registerPassword">Password</label>
          <div className="password-field">
            <input id="registerPassword" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimum 8 characters" aria-invalid={!!errors.password} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button>
          </div>
          {errors.password && <span className="field-error">{errors.password}</span>}

          <label htmlFor="confirmPassword">Confirm Password</label>
          <input id="confirmPassword" type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter your password" aria-invalid={!!errors.confirmPassword} />
          {errors.confirmPassword && <span className="field-error">{errors.confirmPassword}</span>}

          <button className="primary-button sign-in" type="submit" disabled={loading}>{loading ? <><span className="spinner" /> Creating account...</> : 'Create Account'}</button>
          <p className="authorization">Account creation is available for approved university roles.</p>
        </form>
        )}
      </section>
    </main>
  )
}
