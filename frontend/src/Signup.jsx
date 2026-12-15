
import { useState } from 'react';
import { API_BASE_URL } from './utils/api.js';
import './Auth.css';

const API_URL = `${API_BASE_URL}/accounts/`;

const passwordPattern =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}$/;

function maxDobDate() {
  const today = new Date();
  const year = today.getFullYear() - 15;
  const month = today.getMonth();
  const day = new Date(year, month + 1, 0).getDate();
  const cutoff = new Date(year, month, Math.min(today.getDate(), day));

  return `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
}

function Signup() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('error');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const setFormMessage = (text, type = 'error') => {
    setMessage(text);
    setMessageType(type);
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    const form = e.currentTarget;
    const data = new FormData(form);

    const fullname = String(data.get('fullname') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const gender = data.get('gender');
    const dob = data.get('dob');
    const email = String(data.get('email') || '').trim();
    const password = data.get('password');
    const confirmPassword = data.get('confirmPassword');

    // Full name validation
    if (
      !/^[\p{L}][\p{L}\p{M} .’'-]*$/u.test(fullname) ||
      fullname.length < 2 ||
      fullname.length > 100
    ) {
      const input = form.elements.fullname;
      input.setCustomValidity(
        'Enter a valid name beginning with a letter. Numbers are not allowed.'
      );
      input.reportValidity();
      input.setCustomValidity('');
      return;
    }

    // Phone validation
    if (!/^\d{10}$/.test(phone)) {
      setFormMessage('Phone number must contain exactly 10 digits.');
      return;
    }

    // Gender validation
    if (!gender) {
      setFormMessage('Please select one gender option.');
      return;
    }

    // Date of birth validation
    if (!dob || dob > maxDobDate()) {
      setFormMessage('You must be at least 15 years old to create an account.');
      return;
    }

    // Email validation
    const emailPattern =
      /^[A-Za-z][A-Za-z0-9._%+-]*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z]{2,})+$/;

    if (!emailPattern.test(email)) {
      const input = form.elements.email;
      input.setCustomValidity(
        'Email must start with a letter and use a valid email format.'
      );
      input.reportValidity();
      input.setCustomValidity('');
      return;
    }

    if (!form.reportValidity()) return;

    // Password validation
    if (!passwordPattern.test(password)) {
      setFormMessage(
        'Password must be 8+ characters and include uppercase, lowercase, a number and a special character.'
      );
      return;
    }

    if (password !== confirmPassword) {
      setFormMessage('Your passwords do not match.');
      return;
    }

    // Backend connection
    try {
      setLoading(true);
      setFormMessage('');

      const response = await fetch(API_URL + 'register/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullname,
          phone,
          gender,
          dob,
          email,
          password,
          confirmPassword,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        form.reset();
        setShowPassword(false);
        setShowConfirm(false);
        setSuccess(true);
      } else {
        setFormMessage(
          Object.values(result).flat().join(' ') ||
          'Unable to create account.'
        );
      }
    } catch (error) {
      setFormMessage('Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page signup-page">

      <div className="auth-top">
        <a className="brand" href="/">
          <span className="brand-mark">Z</span>
          <span>ZAYLO</span>
        </a>

        <a className="back-home" href="/" aria-label="Back to Home">
          <span>⌂</span>
        </a>
      </div>

      <main className="auth-layout signup-layout">

        <section className="auth-story">
          <div className="story-kicker">
            FIND YOUR EVERYDAY FAVOURITES
          </div>

          <h1>
            Make room<br />
            for <em>good things.</em>
          </h1>

          <p>
            Create your ZAYLO account and enjoy a more<br />
            personal way to discover the everyday.
          </p>

          <div className="story-points">
            <span>✦ Curated discoveries</span>
            <span>♡ Save what you love</span>
            <span>♧ A smoother checkout</span>
          </div>
        </section>

        <section className="auth-card signup-card">

          <a className="brand card-brand" href="/">
            <span className="brand-mark">Z</span>
            <span>ZAYLO</span>
          </a>

          <h2>Create Your Account</h2>

          <p className="card-subtitle">
            Join ZAYLO for a better shopping experience
          </p>

          <form onSubmit={handleSignup} noValidate>

            <div className="form-grid">

              <label className="field">
                <span>♙</span>
                <input
                  name="fullname"
                  type="text"
                  placeholder="Full Name"
                  autoComplete="name"
                  minLength="2"
                  maxLength="100"
                  required
                />
              </label>

              <label className="field">
                <span>☎</span>
                <input
                  type="tel"
                  name="phone"
                  placeholder="10-digit Phone Number"
                  autoComplete="tel"
                  inputMode="numeric"
                  maxLength="10"
                  required
                />
              </label>

              <fieldset className="gender full">
                <legend>Gender</legend>

                <label>
                  <input type="radio" name="gender" value="Male" />
                  Male
                </label>

                <label>
                  <input type="radio" name="gender" value="Female" />
                  Female
                </label>

                <label>
                  <input type="radio" name="gender" value="Other" />
                  Other
                </label>
              </fieldset>

              <label className="field full">
                <span>▦</span>
                <input
                  type="date"
                  name="dob"
                  aria-label="Date of Birth"
                  max={maxDobDate()}
                  required
                />
              </label>

              <label className="field full">
                <span>✉</span>
                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  autoComplete="email"
                  inputMode="email"
                  maxLength="254"
                  required
                />
              </label>

              <div className="field full">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Password (8+ chars, upper, lower, number, symbol)"
                  minLength="8"
                  maxLength="128"
                  autoComplete="new-password"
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

              <div className="field full">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  name="confirmPassword"
                  placeholder="Confirm Password"
                  minLength="8"
                  maxLength="128"
                  autoComplete="new-password"
                  required
                />

                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  aria-pressed={showConfirm}
                >
                  {showConfirm ? 'Hide' : 'Show'}
                </button>
              </div>

            </div>

            <button className="submit-btn" type="submit" disabled={loading}>
              {loading ? 'Creating Account...' : 'Create Account'}
              <span>→</span>
            </button>

            <p className={`form-message ${messageType}`} aria-live="polite">
              {message}
            </p>

          </form>

          <p className="switch-link existing">
            Already have an account? <a href="/login">Login →</a>
          </p>

          <p className="fine-print">
            Your details stay safe with us. We respect your privacy.
          </p>

        </section>
      </main>

      {success && (
        <div className="success-overlay" role="dialog" aria-modal="true">
          <div className="success-card">
            <div className="success-icon">✓</div>

            <h2>Account Created Successfully!</h2>

            <p>
              Your account has been created. Please log in to continue.
            </p>

            <a className="success-action" href="/login">
              Login Now <span>→</span>
            </a>
          </div>
        </div>
      )}

    </div>
  );
}

export default Signup;
