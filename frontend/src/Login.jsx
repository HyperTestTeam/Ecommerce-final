
import { useState } from 'react';
import './Auth.css';
import { useNavigate } from 'react-router-dom';

function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [success, setSuccess] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const navigate = useNavigate();

  const passwordPattern =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}$/;

  const handleLogin = (e) => {
    e.preventDefault();

    if (e.target.reportValidity()) {
      navigate('/dashboard');
    }
  };

  const handleReset = (e) => {
    e.preventDefault();

    const data = new FormData(e.target);
    const password = data.get('newPassword');
    const confirm = data.get('confirmNewPassword');

    if (!passwordPattern.test(password)) {
      setResetMessage(
        'Use at least 8 characters with uppercase, lowercase, a number and a special character.'
      );
      return;
    }

    if (password !== confirm) {
      setResetMessage('New password and confirmation do not match.');
      return;
    }

    setResetMessage('Password reset service is not connected yet.');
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
                New to ZAYLO? <a href="/signup">Create an account </a>
              </p>

              <p className="fine-print">
                By continuing, you agree to our Terms &amp; Privacy Policy.
              </p>

            </div>

          ) : (

            <div id="resetPanel">

              <h2>Reset Password</h2>

              <p className="card-subtitle">
                Create a new password for your account
              </p>

              <form onSubmit={handleReset}>

                <div className="field">
                  <span>♙</span>

                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    name="newPassword"
                    placeholder="New Password"
                    minLength="8"
                    maxLength="128"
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
                    required
                  />

                  <button
                    className="password-toggle"
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? 'Hide' : 'Show'}
                  </button>
                </div>

                <button className="submit-btn" type="submit">
                  Reset Password <span>→</span>
                </button>

                <p className="form-message" aria-live="polite">
                  {resetMessage}
                </p>

              </form>

              <p className="switch-link">
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setResetMode(false);
                    setResetMessage('');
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

            <h2>Login Successful!</h2>

            <p>You can see the website.</p>

            <a className="success-action" href="/">
              Visit Website <span>→</span>
            </a>
          </div>
        </div>
      )}

    </div>
  );
}

export default Login;
