
import { useState } from 'react';
import './Auth.css';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from './utils/api.js';

function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [resetMode, setResetMode] = useState(false);
  const [resetStep, setResetStep] = useState('email');

  const [resetEmail, setResetEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  const navigate = useNavigate();

  const passwordPattern =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}$/;

  // ==========================================
  // LOGIN
  // Existing functionality preserved
  // ==========================================

  const handleLogin = (e) => {
    e.preventDefault();

    if (e.target.reportValidity()) {
      navigate('/dashboard');
    }
  };

  const showMessage = (message, type = 'error') => {
    setResetMessage(message);
    setMessageType(type);
  };

  // ==========================================
  // FORGOT PASSWORD - SEND OTP
  // ==========================================

  const handleForgotPassword = async (e) => {
    e.preventDefault();

    const email = e.target.email.value.trim();

    if (!email) {
      showMessage('Please enter your registered email address.');
      return;
    }

    setLoading(true);
    setResetMessage('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/users/forgot-password/`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email }),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.message ||
          result.error ||
          result.detail ||
          'Unable to send OTP. Please try again.'
        );
      }

      setResetEmail(email);
      setResetStep('reset');

      showMessage(
        result.message || 'OTP sent successfully to your email.',
        'success'
      );

    } catch (error) {
      showMessage(
        error.message || 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // VERIFY OTP AND RESET PASSWORD
  // ==========================================

  const handleReset = async (e) => {
    e.preventDefault();

    const data = new FormData(e.target);

    const otp = data.get('otp')?.toString().trim();
    const password = data.get('newPassword');
    const confirm = data.get('confirmNewPassword');

    if (!/^\d{6}$/.test(otp)) {
      showMessage('Please enter a valid 6-digit OTP.');
      return;
    }

    if (!passwordPattern.test(password)) {
      showMessage(
        'Use at least 8 characters with uppercase, lowercase, a number and a special character.'
      );
      return;
    }

    if (password !== confirm) {
      showMessage('New password and confirmation do not match.');
      return;
    }

    setLoading(true);
    setResetMessage('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/users/reset-password/`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: resetEmail,
            otp: otp,
            new_password: password,
          }),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.message ||
          result.error ||
          result.detail ||
          'Password reset failed. Please try again.'
        );
      }

      setResetMessage(
        result.message || 'Password reset successfully.'
      );

      setMessageType('success');
      setSuccess(true);

      setTimeout(() => {
        setSuccess(false);
        setResetMode(false);
        setResetStep('email');
        setResetEmail('');
        setResetMessage('');
        setMessageType('');
      }, 2000);

    } catch (error) {
      showMessage(
        error.message || 'Unable to reset password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // BACK TO LOGIN
  // ==========================================

  const handleBackToLogin = () => {
    setResetMode(false);
    setResetStep('email');
    setResetEmail('');
    setResetMessage('');
    setMessageType('');
  };

  return (
    <div className="auth-page">

      <div className="auth-top">
        <a className="brand" href="/">
          <span className="brand-mark">Z</span>
          <span>ZAYLO</span>
        </a>

        <a className="back-home" href="/" aria-label="Back to Home">
          <span>⌂</span>
        </a>
      </div>

      <main className="auth-layout">

        <section className="auth-story">
          <div className="story-kicker">
            A LITTLE MORE YOU, EVERY DAY
          </div>

          <h1>
            Welcome<br />
            <em>back.</em>
          </h1>

          <p>
            Good things are just a sign-in away.<br />
            Pick up where your ZAYLO journey left off.
          </p>

          <div className="story-points">
            <span>✦ Thoughtful finds</span>
            <span>♡ Your favourites</span>
            <span>♧ Easy shopping</span>
          </div>
        </section>

        <section className="auth-card" id="loginCard">

          <a className="brand card-brand" href="/">
            <span className="brand-mark">Z</span>
            <span>ZAYLO</span>
          </a>

          {!resetMode ? (

            <div id="loginPanel">

              <h2>Welcome Back!</h2>

              <p className="card-subtitle">
                Sign in to continue your journey
              </p>

              <form onSubmit={handleLogin}>

                <label className="field">
                  <span>✉</span>

                  <input
                    type="text"
                    name="identity"
                    placeholder="Phone Number or Email"
                    autoComplete="username"
                    required
                  />
                </label>

                <div className="field">
                  <span>♙</span>

                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Password"
                    autoComplete="current-password"
                    required
                  />

                  <button
                    className="password-toggle"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>

                <div className="auth-options">
                  <a
                    href="#"
                    className="inline-link"
                    onClick={(e) => {
                      e.preventDefault();
                      setResetMode(true);
                      setResetStep('email');
                      setResetMessage('');
                      setMessageType('');
                    }}
                  >
                    Forgot Password?
                  </a>
                </div>

                <button className="submit-btn" type="submit">
                  Login <span>→</span>
                </button>

              </form>

              <p className="switch-link">
                New to ZAYLO? <a href="/signup">Create an account</a>
              </p>

              <p className="fine-print">
                By continuing, you agree to our Terms &amp; Privacy Policy.
              </p>

            </div>

          ) : (

            <div id="resetPanel">

              {resetStep === 'email' ? (

                <>
                  <h2>Forgot Password?</h2>

                  <p className="card-subtitle">
                    Enter your registered email address. We'll send you an OTP.
                  </p>

                  <form onSubmit={handleForgotPassword}>

                    <label className="field">
                      <span>✉</span>

                      <input
                        type="email"
                        name="email"
                        placeholder="Registered Email Address"
                        autoComplete="email"
                        required
                      />
                    </label>

                    <button
                      className="submit-btn"
                      type="submit"
                      disabled={loading}
                    >
                      {loading ? 'Sending OTP...' : 'Send OTP'}
                      {!loading && <span>→</span>}
                    </button>

                    {resetMessage && (
                      <p
                        className="form-message"
                        aria-live="polite"
                        style={{
                          color: messageType === 'success' ? 'green' : 'red',
                        }}
                      >
                        {resetMessage}
                      </p>
                    )}

                  </form>
                </>

              ) : (

                <>
                  <h2>Reset Password</h2>

                  <p className="card-subtitle">
                    Enter the OTP sent to {resetEmail} and create a new password.
                  </p>

                  <form onSubmit={handleReset}>

                    <label className="field">
                      <span>✉</span>

                      <input
                        type="text"
                        name="otp"
                        placeholder="Enter 6-digit OTP"
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        maxLength="6"
                        autoComplete="one-time-code"
                        required
                      />
                    </label>

                    <div className="field">
                      <span>♙</span>

                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        name="newPassword"
                        placeholder="New Password"
                        minLength="8"
                        maxLength="128"
                        autoComplete="new-password"
                        required
                      />

                      <button
                        className="password-toggle"
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                      >
                        {showNewPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>

                    <div className="field">
                      <span>♙</span>

                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        name="confirmNewPassword"
                        placeholder="Confirm New Password"
                        minLength="8"
                        maxLength="128"
                        autoComplete="new-password"
                        required
                      />

                      <button
                        className="password-toggle"
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                      >
                        {showConfirmPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>

                    <button
                      className="submit-btn"
                      type="submit"
                      disabled={loading}
                    >
                      {loading ? 'Resetting Password...' : 'Reset Password'}
                      {!loading && <span>→</span>}
                    </button>

                    {resetMessage && (
                      <p
                        className="form-message"
                        aria-live="polite"
                        style={{
                          color: messageType === 'success' ? 'green' : 'red',
                        }}
                      >
                        {resetMessage}
                      </p>
                    )}

                  </form>

                  <p className="switch-link">
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        setResetStep('email');
                        setResetMessage('');
                        setMessageType('');
                      }}
                    >
                      ← Change Email Address
                    </a>
                  </p>

                </>

              )}

              <p className="switch-link">
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    handleBackToLogin();
                  }}
                >
                  ← Back to Login
                </a>
              </p>

            </div>

          )}

        </section>
      </main>

      {success && (
        <div className="success-overlay" role="dialog" aria-modal="true">
          <div className="success-card">
            <div className="success-icon">✓</div>

            <h2>Password Reset Successful!</h2>

            <p>Your password has been updated. Please login again.</p>

            <a
              className="success-action"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setSuccess(false);
                handleBackToLogin();
              }}
            >
              Go to Login <span>→</span>
            </a>
          </div>
        </div>
      )}

    </div>
  );
}

export default Login;
