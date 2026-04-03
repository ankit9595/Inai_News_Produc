import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { login, API_BASE_URL, API_ENDPOINTS } from '../../services/api';
import inai_logo from '../../assets/logo/Inai_logo.PNG';
import newspaper_logo from '../../assets/images/Newspaper_logo.png';
import hand_emoji from '../../assets/images/Hand_emoji.png';

const Signin = () => {
  const navigate = useNavigate();
  const googleButtonRef = useRef(null);
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [errors, setErrors] = useState({
    email: '',
    password: ''
  });
  const [successMessage, setSuccessMessage] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Clear form data on page refresh
  useEffect(() => {
    // Clear all form data when component mounts or page refreshes
    setFormData({
      email: '',
      password: ''
    });
    setShowPassword(false);
    setRememberMe(false);
    setErrors({
      email: '',
      password: ''
    });
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: ''
    }));

    if (successMessage) {
      setSuccessMessage('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    setSuccessMessage('');

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required.';
    }

    if (!formData.password.trim()) {
      newErrors.password = 'Password is required.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({
      email: '',
      password: ''
    });

    setIsLoading(true);

    try {
      console.log('Sending login request...');

      const data = await login(formData.email, formData.password);
      console.log('Login successful:', data);

      const authToken = data.access_token || data.token;
      const refreshToken = data.refresh_token || data.refreshToken;

      if (authToken) {
        localStorage.setItem('authToken', authToken);
        localStorage.removeItem('isGuestMode'); // Clear guest mode
        console.log('✅ Stored authToken');
      } else {
        console.log('⚠️ No authToken in login response');
      }

      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
        console.log('✅ Stored refreshToken');
      }

      const resolvedUser = data.user || data.profile || (data.email
        ? {
          email: data.email,
          name: data.email.includes('@') ? data.email.split('@')[0] : data.email,
        }
        : {
          email: formData.email,
          name: formData.email.includes('@') ? formData.email.split('@')[0] : formData.email,
        });

      if (resolvedUser) {
        localStorage.setItem('userData', JSON.stringify(resolvedUser));
        localStorage.setItem('profileDetails', JSON.stringify(resolvedUser));

        const fName = resolvedUser.firstName || resolvedUser.first_name;
        if (fName) {
          const lName = resolvedUser.lastName || resolvedUser.last_name || '';
          const full = [fName, lName].filter(Boolean).join(' ');
          localStorage.setItem('profileName', full);
        }

        console.log('✅ Stored userData and profileDetails:', resolvedUser);
      } else {
        console.log('⚠️ No user data to store');
      }

      setSuccessMessage('Login successful! Redirecting to home...');
      setTimeout(() => navigate('/home', { replace: true }), 1000);

    } catch (error) {
      console.error('Login error:', error);
      alert(error.message || 'An error occurred during login.');
    } finally {
      setIsLoading(false);
    }
  };

  const baseInputClasses =
    'w-full px-4 py-2.5 sm:py-3 bg-[rgba(255,255,255,0.05)] text-white placeholder-white/50 rounded-xl border focus:outline-none transition-all duration-150';

  const getInputClasses = (hasError, extra = '') =>
    `${baseInputClasses} ${hasError
      ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/40'
      : 'border-white/10 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/30'
    } ${extra}`;

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      console.log('Google Login Success (Signin):', credentialResponse);
      const idToken = credentialResponse.credential;

      // Send token to backend
      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.AUTH_GOOGLE}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: idToken
        }),
      });

      if (!response.ok) {
        throw new Error(`Google auth failed: ${response.status}`);
      }

      const data = await response.json();
      console.log('Backend response:', data);

      // Store auth data
      const authToken = data.access_token || data.token;
      const refreshToken = data.refresh_token;

      if (authToken) {
        localStorage.setItem('authToken', authToken);
        localStorage.removeItem('isGuestMode'); // Clear guest mode
      }
      if (refreshToken) {
        localStorage.setItem('refresh_token', refreshToken);
      }

      const resolvedUser = data.user || data.profile || data;
      if (resolvedUser) {
        localStorage.setItem('userData', JSON.stringify(resolvedUser));
        localStorage.setItem('profileDetails', JSON.stringify(resolvedUser));

        const fName = resolvedUser.firstName || resolvedUser.first_name;
        if (fName) {
          const lName = resolvedUser.lastName || resolvedUser.last_name || '';
          const full = [fName, lName].filter(Boolean).join(' ');
          localStorage.setItem('profileName', full);
        }
      }

      setSuccessMessage('Google Login successful! Redirecting...');
      setTimeout(() => navigate('/home', { replace: true }), 1000);
    } catch (error) {
      console.error('Google Login Error:', error);
      alert(error.message || 'Google Login Failed. Please try again.');
    }
  };

  const handleGoogleError = () => {
    console.error('Google Login Failed');
    alert('Google Login Failed. Please try again.');
  };

  const handleCustomButtonClick = () => {
    // Trigger the hidden Google button
    const googleButton = googleButtonRef.current?.querySelector('div[role="button"]');
    if (googleButton) {
      googleButton.click();
    }
  };

  return (
    <div className="flex min-h-screen bg-[#050505] lg:overflow-hidden cursor-default select-none">
      {/* Left Side Panel - 40% on large screens */}
      <div className="hidden lg:flex lg:w-[30%] bg-linear-to-b from-[#050505] to-[#15191D] flex-col justify-center items-center p-[20px] text-center">
        {/* Logo + Text Horizontal Layout */}
        <div className="flex items-center gap-0 mb-8">
          <img
            src={inai_logo}
            alt="INAI Logo"
            className="object-contain w-[80px] h-[80px]"
          />
          <h1 className="text-white text-[32px] font-bold tracking-wide p-0 m-0">
            INAI News
          </h1>
        </div>

        <img
          src={newspaper_logo}
          alt="Newspaper"
          className="w-120 h-80 mb-8 object-contain ml-16"
        />
        <h1
          className="text-white text-center text-[29px] font-bold leading-[100%] mb-4"
          style={{
            fontFamily: '"Bricolage Grotesque", sans-serif',
            letterSpacing: '0%',
            verticalAlign: 'middle',
          }}
        >
          News crafted with <br /> responsibility delivered <br /> with integrity.
        </h1>
        <p className="text-gray-400 text-base text-[16px] max-w-xs">
          Stay Informed with Trusted News, Anytime.
        </p>
      </div>

      {/* Right Side Signin Form - 60% on large screens */}
      <div className="w-full lg:w-[70%] bg-[#050505] flex flex-col justify-center px-5 sm:px-10 lg:px-20 py-6 sm:py-9 lg:py-0">
        <div className="max-w-md mx-auto w-full">


          {/* Form Header */}
          <div className="text-center mb-5 sm:mb-8 space-y-2.5">
            <h3 className="text-white text-2xl sm:text-3xl font-bold flex items-center justify-center leading-tight">
              Welcome Back!
              <img
                src={hand_emoji}
                alt="Hand emoji"
                className="w-8 h-8 ml-2 object-contain"
              />
            </h3>
            <p className="text-gray-400 text-xs sm:text-sm leading-snug">
              Enter your email and password to access your account
            </p>
          </div>

          {/* Signin Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-3 sm:space-y-4 md:space-y-5">
            {/* Email Field */}
            <div>
              <input
                id="signin-email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter Your Email"
                className={getInputClasses(Boolean(errors.email))}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'signin-email-error' : undefined}
              />
              {errors.email && (
                <p id="signin-email-error" className="mt-1 text-sm text-red-400">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <div className="relative">
                <input
                  id="signin-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter Your Password"
                  className={getInputClasses(Boolean(errors.password), 'pr-12')}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'signin-password-error' : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 transform text-gray-400 hover:text-white transition-colors"
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && (
                <p id="signin-password-error" className="mt-1 text-sm text-red-400">
                  {errors.password}
                </p>
              )}
            </div>

            {/* Remember Me and Forgot Password */}
            <div className="flex items-center justify-between">
              <label className="flex items-center text-gray-400 text-sm">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="mr-2 w-4 h-4 bg-gray-900 border-gray-700 rounded focus:border-blue-500 focus:outline-none"
                />
                Remember Me
              </label>
              <a href="#" className="text-gray-400 text-sm hover:text-white transition-colors">
                Forgot Password?
              </a>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-3 bg-linear-to-b from-[#050505] to-[#15191D] text-white font-semibold rounded-lg border-t-2 border-gray-600 hover:from-[#15191D] hover:to-[#050505] transition-all duration-300 relative overflow-hidden group disabled:opacity-50 ${isLoading ? 'cursor-wait' : 'cursor-pointer'}`}
            >
              {isLoading ? (
                <span className="relative z-10 flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Signing In...
                </span>
              ) : (
                <span className="relative z-10">Sign In</span>
              )}
              <div className="absolute inset-0 bg-linear-to-b from-transparent via-white to-transparent opacity-0 group-hover:opacity-20 transform -skew-y-12 -translate-y-full group-hover:translate-y-full transition-all duration-700"></div>
            </button>
            {successMessage && (
              <p className="mt-3 sm:mt-4 text-sm sm:text-base font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-4 py-2 text-center shadow-[0_0_20px_rgba(16,185,129,0.08)]">
                {successMessage}
              </p>
            )}
          </form>

          {/* Divider */}
          <div className="relative my-[25px] flex w-full items-center justify-center gap-3 text-white/75">
            <span
              className="h-[2px] flex-1 max-w-[220px] rounded-full bg-[linear-gradient(90deg,rgba(255,255,255,0.6)_0%,rgba(255,255,255,0.25)_55%,rgba(255,255,255,0)_100%)]"
              aria-hidden="true"
            />
            <span className="whitespace-nowrap text-sm font-medium tracking-wide">
              Or Continue with
            </span>
            <span
              className="h-[2px] flex-1 max-w-[220px] rounded-full bg-[linear-gradient(90deg,rgba(255,255,255,0)_0%,rgba(255,255,255,0.25)_45%,rgba(255,255,255,0.6)_100%)]"
              aria-hidden="true"
            />
          </div>

          {/* Google Button */}
          <div className="relative">
            {/* Hidden Google Login Component */}
            <div ref={googleButtonRef} className="absolute opacity-0 pointer-events-none">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                useOneTap={false}
              />
            </div>

            {/* Custom Styled Button */}
            <button
              type="button"
              onClick={handleCustomButtonClick}
              className="w-full py-3 bg-linear-to-b from-[#050505] to-[#15191D] text-white font-semibold rounded-full border-t-2 border-gray-600 hover:from-[#15191D] hover:to-[#050505] transition-all duration-300 relative overflow-hidden group flex items-center justify-center cursor-pointer"
            >
              <span className="relative z-10 flex items-center space-x-3">
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                <span>Continue with Google</span>
              </span>
              <div className="absolute inset-0 bg-linear-to-b from-transparent via-white to-transparent opacity-0 group-hover:opacity-20 transform -skew-y-12 -translate-y-full group-hover:translate-y-full transition-all duration-700"></div>
            </button>
          </div>

          {/* Bottom Link */}
          <div className="text-center mt-4 sm:mt-6">
            <p className="text-gray-400">
              Not A Member Yet?
              <Link to="/signup" className="text-white hover:text-blue-400 transition-colors ml-1">
                Sign Up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signin;