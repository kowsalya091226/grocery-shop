import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { CHENNAI_AREAS, CHENNAI_DEFAULT_CENTER } from '../data/initialCatalog';
import { useAuth } from '../context/AuthContext';
import { createShop, uploadImageFile } from '../lib/firestoreService';
import { ChennaiMap } from '../components/ChennaiMap';

function formatAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('auth/operation-not-allowed')) {
    return 'Email/Password login is not yet enabled in Firebase Console (Authentication -> Sign-in method -> Email/Password). Please use Continue with Google below, or enable Email/Password in Firebase Console.';
  }
  if (msg.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
    return 'Incorrect email or password. Please try again.';
  }
  if (msg.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters long.';
  }
  if (msg.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completion.';
  }
  return msg;
}

export function EmailVerificationBanner() {
  const { firebaseUser, resendVerificationEmail, refreshVerificationAndSync, logout } = useAuth();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  if (!firebaseUser || firebaseUser.emailVerified) return null;

  const handleCheck = async () => {
    setChecking(true);
    setStatusMsg(null);
    try {
      const verified = await refreshVerificationAndSync();
      if (!verified) {
        setStatusMsg('Email is not verified yet. Please click the verification link in your inbox.');
      }
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    setStatusMsg(null);
    try {
      await resendVerificationEmail();
      setStatusMsg('Verification email re-sent. Please check your inbox and spam folder.');
    } catch (err) {
      setStatusMsg(formatAuthError(err));
    }
  };

  return (
    <div className="min-h-[75vh] bg-theme-fresh py-12 px-4">
      <div className="max-w-lg mx-auto bg-white border border-emerald-200 rounded-2xl p-6 sm:p-8 shadow-md">
        <div className="flex items-center gap-3 text-orange-600 mb-3">
          <Mail className="w-6 h-6" />
          <h2 className="text-xl font-bold text-slate-900">Verify Your Email Address</h2>
        </div>
      <p className="text-sm text-slate-600 leading-relaxed">
        We sent a verification link to{' '}
        <span className="font-semibold text-slate-900">{firebaseUser.email}</span>. Please open your inbox and verify your email before accessing your dashboard.
      </p>

      {statusMsg && (
        <p className="mt-4 text-xs text-slate-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
          {statusMsg}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleCheck}
          disabled={checking}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
          <span>{checking ? 'Checking...' : "I've Verified My Email"}</span>
        </button>

        <button
          type="button"
          onClick={handleResend}
          className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
        >
          Resend Email
        </button>

        <button
          type="button"
          onClick={() => logout()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-slate-600 text-sm font-medium hover:text-slate-900 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
      </div>
    </div>
  );
}

export function CustomerLoginPage() {
  const navigate = useNavigate();
  const { firebaseUser, profile, isAdmin, needsVerification, signInWithGoogle, loginWithEmail, sendPasswordReset, logout } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleGoogle = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await signInWithGoogle('customer');
      if (res.isAdmin) navigate('/admin');
      else if (res.profile?.role === 'shop_owner') navigate('/shop-owner/dashboard');
      else navigate('/dashboard');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      if (forgotMode) {
        await sendPasswordReset(email);
        setNotice('Password reset link sent to your email address.');
        setForgotMode(false);
      } else {
        const res = await loginWithEmail(email, password);
        if (res.isAdmin) navigate('/admin');
        else if (res.profile?.role === 'shop_owner') navigate('/shop-owner/dashboard');
        else navigate('/dashboard');
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] bg-theme-fresh py-12 px-4">
      <div className="max-w-md mx-auto bg-white border border-emerald-200 rounded-2xl p-6 sm:p-8 shadow-md">
        <div className="grid grid-cols-4 gap-1 p-1 bg-amber-100/80 rounded-xl mb-5 text-[11px] font-semibold">
          <Link to="/login" className="py-1.5 text-center rounded-lg bg-green-600 text-white shadow-xs">
            Customer Login
          </Link>
          <Link to="/register" className="py-1.5 text-center rounded-lg text-slate-700 hover:text-slate-900">
            Customer Register
          </Link>
          <Link to="/shop-owner/login" className="py-1.5 text-center rounded-lg text-slate-700 hover:text-slate-900">
            Shop Owner
          </Link>
          <Link to="/admin" className="py-1.5 text-center rounded-lg text-slate-700 hover:text-slate-900">
            Admin
          </Link>
        </div>

        {firebaseUser && !needsVerification && (
          <div className="mb-5 rounded-xl bg-green-50 border border-green-200 p-3.5 text-xs text-slate-800 space-y-2">
            <p>
              Currently signed in as <span className="font-semibold">{firebaseUser.email}</span> (
              {isAdmin ? 'Admin' : profile?.role === 'shop_owner' ? 'Shop Owner' : 'Customer'}).
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  navigate(
                    isAdmin
                      ? '/admin'
                      : profile?.role === 'shop_owner'
                        ? '/shop-owner/dashboard'
                        : '/dashboard'
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-green-600 text-white font-semibold cursor-pointer"
              >
                Open My Dashboard
              </button>
              <button
                type="button"
                onClick={() => logout()}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold cursor-pointer"
              >
                Sign Out to Switch Account
              </button>
            </div>
          </div>
        )}

        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          {forgotMode ? 'Reset Your Password' : 'Customer Login — Nearby Price'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {forgotMode
            ? 'Enter your registered email address to receive a reset link.'
            : 'Access your saved shopping lists, local Chennai shops, and profile.'}
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="mt-4 flex items-start gap-2 text-xs text-green-700 bg-green-50 border border-green-200 rounded-xl px-3.5 py-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {!forgotMode && (
          <div className="mt-6">
            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-semibold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-green-600" />
              <span>Continue with Google</span>
            </button>
            <div className="relative my-5 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <span className="relative bg-white px-3 text-xs text-slate-500">
                Or sign in with email
              </span>
            </div>
          </div>
        )}

        <form onSubmit={handleEmailLogin} className="space-y-4 mt-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          {!forgotMode && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(true);
                    setError(null);
                  }}
                  className="text-xs font-medium text-green-700 hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? 'Please wait...' : forgotMode ? 'Send Reset Link' : 'Login'}
          </button>

          {forgotMode && (
            <button
              type="button"
              onClick={() => setForgotMode(false)}
              className="w-full text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Back to Login
            </button>
          )}
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-600 flex flex-col gap-2 text-center">
          <p>
            New customer?{' '}
            <Link to="/register" className="font-semibold text-green-700 hover:underline">
              Create a customer account
            </Link>
          </p>
          <p>
            Own a grocery store in Chennai?{' '}
            <Link to="/shop-owner/login" className="font-semibold text-orange-600 hover:underline">
              Shop Owner Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function CustomerRegisterPage() {
  const navigate = useNavigate();
  const { signInWithGoogle, registerWithEmail, firebaseUser, profile, isAdmin, needsVerification, logout } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (firebaseUser && needsVerification) {
    return <EmailVerificationBanner />;
  }

  const handleGoogle = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle('customer');
      navigate('/dashboard');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 8) {
      setError('Please enter a valid phone number.');
      return;
    }
    setLoading(true);
    try {
      await registerWithEmail({
        fullName,
        email,
        phone,
        password,
        role: 'customer',
      });
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] bg-theme-fresh py-12 px-4">
      <div className="max-w-md mx-auto bg-white border border-emerald-200 rounded-2xl p-6 sm:p-8 shadow-md">
        <div className="grid grid-cols-4 gap-1 p-1 bg-amber-100/80 rounded-xl mb-5 text-[11px] font-semibold">
          <Link to="/login" className="py-1.5 text-center rounded-lg text-slate-700 hover:text-slate-900">
            Customer Login
          </Link>
          <Link to="/register" className="py-1.5 text-center rounded-lg bg-green-600 text-white shadow-xs">
            Customer Register
          </Link>
          <Link to="/shop-owner/login" className="py-1.5 text-center rounded-lg text-slate-700 hover:text-slate-900">
            Shop Owner
          </Link>
          <Link to="/admin" className="py-1.5 text-center rounded-lg text-slate-700 hover:text-slate-900">
            Admin
          </Link>
        </div>

        {firebaseUser && !needsVerification && (
          <div className="mb-5 rounded-xl bg-green-50 border border-green-200 p-3.5 text-xs text-slate-800 space-y-2">
            <p>
              Currently signed in as <span className="font-semibold">{firebaseUser.email}</span> (
              {isAdmin ? 'Admin' : profile?.role === 'shop_owner' ? 'Shop Owner' : 'Customer'}).
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => logout()}
                className="px-3 py-1.5 rounded-lg bg-green-600 text-white font-semibold cursor-pointer"
              >
                Sign Out to Register Customer
              </button>
            </div>
          </div>
        )}

        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Customer Registration
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Create your Nearby Price account to save shopping lists and preferred Chennai locations.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-6">
          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-semibold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-green-600" />
            <span>Continue with Google</span>
          </button>
          <div className="relative my-5 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <span className="relative bg-white px-3 text-xs text-slate-500">
              Or register with email
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Karthik Subramanian"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="karthik@example.com"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98400 12345"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? 'Creating Account...' : 'Register Customer Account'}
          </button>
        </form>

        <p className="mt-5 text-xs text-slate-600 text-center">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-green-700 hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ShopOwnerLoginPage() {
  const navigate = useNavigate();
  const {
    firebaseUser,
    profile,
    isAdmin,
    needsVerification,
    signInWithGoogle,
    loginWithEmail,
    sendPasswordReset,
    logout,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (firebaseUser && needsVerification) {
    return <EmailVerificationBanner />;
  }

  const handleGoogle = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle('shop_owner');
      navigate('/shop-owner/dashboard');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      if (forgotMode) {
        await sendPasswordReset(email);
        setNotice('Password reset link sent to your email.');
        setForgotMode(false);
      } else {
        await loginWithEmail(email, password);
        navigate('/shop-owner/dashboard');
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] bg-theme-sunrise py-12 px-4">
      <div className="max-w-md mx-auto bg-white border border-orange-200 rounded-2xl p-6 sm:p-8 shadow-md">
        <div className="grid grid-cols-4 gap-1 p-1 bg-amber-100/80 rounded-xl mb-5 text-[11px] font-semibold">
          <Link to="/login" className="py-1.5 text-center rounded-lg text-slate-700 hover:text-slate-900">
            Customer Login
          </Link>
          <Link to="/register" className="py-1.5 text-center rounded-lg text-slate-700 hover:text-slate-900">
            Customer Register
          </Link>
          <Link to="/shop-owner/login" className="py-1.5 text-center rounded-lg bg-orange-500 text-white shadow-xs">
            Shop Owner
          </Link>
          <Link to="/admin" className="py-1.5 text-center rounded-lg text-slate-700 hover:text-slate-900">
            Admin
          </Link>
        </div>

        {firebaseUser && !needsVerification && (
          <div className="mb-5 rounded-xl bg-orange-50 border border-orange-200 p-3.5 text-xs text-slate-800 space-y-2">
            <p>
              Currently signed in as <span className="font-semibold">{firebaseUser.email}</span> (
              {isAdmin ? 'Admin' : profile?.role === 'shop_owner' ? 'Shop Owner' : 'Customer'}).
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate('/shop-owner/dashboard')}
                className="px-3 py-1.5 rounded-lg bg-orange-500 text-white font-semibold cursor-pointer"
              >
                Open Shop Owner Dashboard
              </button>
              <button
                type="button"
                onClick={() => logout()}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold cursor-pointer"
              >
                Sign Out to Switch Account
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 text-orange-600 mb-2">
          <Store className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-wide">Shop Partner Portal</span>
        </div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          {forgotMode ? 'Reset Shop Owner Password' : 'Shop Owner Login'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage your Chennai grocery store profile, photos, and daily product prices.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="mt-4 flex items-start gap-2 text-xs text-green-700 bg-green-50 border border-green-200 rounded-xl px-3.5 py-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {!forgotMode && (
          <div className="mt-6">
            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-semibold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-orange-500" />
              <span>Continue with Google</span>
            </button>
            <div className="relative my-5 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <span className="relative bg-white px-3 text-xs text-slate-500">
                Or login with email
              </span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Business Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          {!forgotMode && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">Password</label>
                <button
                  type="button"
                  onClick={() => setForgotMode(true)}
                  className="text-xs font-medium text-green-700 hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? 'Signing In...' : forgotMode ? 'Send Reset Email' : 'Login to Shop Dashboard'}
          </button>
        </form>

        <p className="mt-6 text-xs text-slate-600 text-center">
          New grocery store partner?{' '}
          <Link to="/shop-owner/register" className="font-semibold text-orange-600 hover:underline">
            Register Your Shop
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ShopOwnerRegisterPage() {
  const navigate = useNavigate();
  const { signInWithGoogle, registerWithEmail, firebaseUser, isAdmin, needsVerification } = useAuth();

  const [ownerName, setOwnerName] = useState('');
  const [shopName, setShopName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState(CHENNAI_AREAS[0].name);
  const [lat, setLat] = useState(CHENNAI_DEFAULT_CENTER.lat);
  const [lng, setLng] = useState(CHENNAI_DEFAULT_CENTER.lng);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (firebaseUser && needsVerification) {
    return <EmailVerificationBanner />;
  }

  const handleAreaChange = (selectedAreaName: string) => {
    setArea(selectedAreaName);
    const match = CHENNAI_AREAS.find((a) => a.name === selectedAreaName);
    if (match) {
      setLat(match.lat);
      setLng(match.lng);
    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const validateShopFields = () => {
    if (!ownerName.trim() || !shopName.trim() || !phone.trim() || !address.trim()) {
      setError('Please fill in Owner Name, Shop Name, Phone Number, and Full Shop Address.');
      return false;
    }
    return true;
  };

  const handleGoogleShopRegister = async () => {
    setError(null);
    if (!validateShopFields()) return;
    setLoading(true);
    try {
      const res = await signInWithGoogle('shop_owner');
      let uploadedUrl = '';
      if (photoFile) {
        uploadedUrl = await uploadImageFile(photoFile);
      }
      await createShop({
        ownerUid: res.user.uid,
        ownerName,
        shopName,
        businessPhone: phone,
        address,
        area,
        lat,
        lng,
        photoUrl: uploadedUrl,
        status: res.isAdmin ? 'approved' : 'pending',
      });
      navigate('/shop-owner/dashboard');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSignedInShopSubmit = async () => {
    if (!firebaseUser) return;
    setError(null);
    if (!validateShopFields()) return;
    setLoading(true);
    try {
      let uploadedUrl = '';
      if (photoFile) {
        uploadedUrl = await uploadImageFile(photoFile);
      }
      await createShop({
        ownerUid: firebaseUser.uid,
        ownerName,
        shopName,
        businessPhone: phone,
        address,
        area,
        lat,
        lng,
        photoUrl: uploadedUrl,
        status: isAdmin ? 'approved' : 'pending',
      });
      navigate('/shop-owner/dashboard');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailShopRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (firebaseUser && !needsVerification) {
      await handleSignedInShopSubmit();
      return;
    }
    setError(null);
    if (!validateShopFields()) return;
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await registerWithEmail({
        fullName: ownerName,
        email,
        phone,
        password,
        role: 'shop_owner',
        shopDraft: {
          ownerName,
          shopName,
          businessPhone: phone,
          address,
          area,
          lat,
          lng,
          photoUrl: '',
        },
      });
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-theme-sunrise py-10 px-4">
      <div className="max-w-3xl mx-auto bg-white border border-orange-200 rounded-2xl p-6 sm:p-8 shadow-md">
        <div className="grid grid-cols-4 gap-1 p-1 bg-amber-100/80 rounded-xl mb-5 text-xs font-semibold max-w-md">
          <Link to="/login" className="py-1.5 text-center rounded-lg text-slate-700 hover:text-slate-900">
            Customer Login
          </Link>
          <Link to="/register" className="py-1.5 text-center rounded-lg text-slate-700 hover:text-slate-900">
            Customer Register
          </Link>
          <Link to="/shop-owner/register" className="py-1.5 text-center rounded-lg bg-orange-500 text-white shadow-xs">
            Register Shop
          </Link>
          <Link to="/admin" className="py-1.5 text-center rounded-lg text-slate-700 hover:text-slate-900">
            Admin
          </Link>
        </div>

        <div className="flex items-center gap-2 text-orange-600 mb-2">
          <Store className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-wide">Chennai Shop Partner Onboarding</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
          Register Your Grocery Shop
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Submit your actual Chennai store details. Admin approval is required before your shop and prices become visible to shoppers.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleEmailShopRegister} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Name</label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Muruganandam S."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Shop Name</label>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="Sri Lakshmi Supermarket"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="shop@example.com"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98400 54321"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chennai Neighbourhood
              </label>
              <select
                value={area}
                onChange={(e) => handleAreaChange(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-600"
              >
                {CHENNAI_AREAS.map((a) => (
                  <option key={a.name} value={a.name}>
                    {a.name} ({a.pincode})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password (for email registration)
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Shop Address
            </label>
            <textarea
              required
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Door No, Street Name, Landmark, Chennai - Pincode"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          {/* Interactive Map Picker */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-orange-500" />
                <span>Pin Your Exact Shop Location (click on map)</span>
              </label>
              <span className="font-mono-num text-xs text-slate-500">
                {lat.toFixed(5)}, {lng.toFixed(5)}
              </span>
            </div>
            <ChennaiMap
              centerLat={lat}
              centerLng={lng}
              pickMode
              pickedLat={lat}
              pickedLng={lng}
              onPickLocation={(newLat, newLng) => {
                setLat(newLat);
                setLng(newLng);
              }}
              heightClass="h-64"
            />
          </div>

          {/* Shop Photograph Upload */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Shop Photograph
            </label>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer">
                <ImagePlus className="w-4 h-4 text-green-600" />
                <span>{photoFile ? 'Change Photo' : 'Select Shop Photo'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </label>
              {photoPreview && (
                <img
                  src={photoPreview}
                  alt="Shop preview"
                  className="w-24 h-16 object-cover rounded-xl border border-slate-200"
                />
              )}
              <span className="text-xs text-slate-500">
                Upload a clear photo of your storefront (can also be updated later in dashboard).
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            {firebaseUser && !needsVerification ? (
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 px-4 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loading
                  ? 'Submitting Shop...'
                  : `Submit Shop Registration (${firebaseUser.email})`}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleGoogleShopRegister}
                  disabled={loading}
                  className="flex-1 py-3 px-4 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {loading ? 'Submitting...' : 'Submit Shop with Google Sign-In'}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3 px-4 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {loading ? 'Submitting...' : 'Register with Email & Password'}
                </button>
              </>
            )}
          </div>
        </form>

        <p className="mt-5 text-xs text-slate-600 text-center">
          Already registered your shop?{' '}
          <Link to="/shop-owner/login" className="font-semibold text-orange-600 hover:underline">
            Shop Owner Login
          </Link>
        </p>
      </div>
    </div>
  );
}
