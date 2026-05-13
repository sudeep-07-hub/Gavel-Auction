import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { Spinner } from '../components/Spinner';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname;

  const validate = () => {
    const newErrors = {};
    if (!email) newErrors.email = 'Email address is required';
    else if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = 'Invalid email format';
    
    if (!password) newErrors.password = 'Password is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    
    if (!validate()) return;
    
    setLoading(true);

    try {
      const { data } = await api.post('/auth/login', { email, password });
      login(data.token);
      
      if (from) {
        navigate(from, { replace: true });
      } else {
        navigate(data.user.role === 'seller' ? '/dashboard' : '/');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to log in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-auction-bg flex items-center justify-center px-4">
      <div className="bg-auction-surface border-l-4 border-auction-gold border-t border-r border-b border-auction-border p-8 md:p-12 w-full max-w-md shadow-2xl relative">
        <div className="absolute -inset-0.5 bg-auction-gold opacity-5 blur-xl -z-10"></div>
        
        {/* Header */}
        <p className="font-mono text-2xs text-auction-gold uppercase tracking-[0.3em] mb-2">
          Member access
        </p>
        <h1 className="font-cormorant text-5xl text-auction-text font-light mb-1">
          Sign In
        </h1>
        <div className="w-8 h-px bg-auction-gold mb-8" />

        <form onSubmit={handleSubmit}>
          {/* Global Error */}
          {error && (
            <div className="border-l-2 border-auction-red bg-auction-red/5 px-4 py-3 mb-6">
              <p className="font-mono text-xs text-auction-red">{error}</p>
            </div>
          )}

          {/* Form Fields */}
          <div className="mb-6">
            <label className="font-mono text-2xs text-auction-muted uppercase tracking-widest block mb-2">
              Email address
            </label>
            <input
              type="email"
              className={`input-dark ${errors.email ? 'border-auction-red focus:border-auction-red focus:ring-auction-red' : ''}`}
              placeholder="your@email.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors({ ...errors, email: null });
              }}
            />
            {errors.email && (
              <p className="font-mono text-2xs text-auction-red mt-1.5">{errors.email}</p>
            )}
          </div>

          <div className="mb-8">
            <label className="font-mono text-2xs text-auction-muted uppercase tracking-widest block mb-2">
              Password
            </label>
            <input
              type="password"
              className={`input-dark ${errors.password ? 'border-auction-red focus:border-auction-red focus:ring-auction-red' : ''}`}
              placeholder="••••••••"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors({ ...errors, password: null });
              }}
            />
            {errors.password && (
              <p className="font-mono text-2xs text-auction-red mt-1.5">{errors.password}</p>
            )}
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading}
            className="btn-gold w-full flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Spinner size={16} className="text-auction-bg" />
                <span>Signing in...</span>
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        {/* Footer link */}
        <p className="font-mono text-xs text-auction-muted text-center mt-6">
          New to Gavel?{" "}
          <Link to="/register" className="text-auction-gold hover:text-auction-gold-light underline underline-offset-2">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
