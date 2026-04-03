import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { signup, login, API_BASE_URL, API_ENDPOINTS } from '../../services/api';
import inai_logo from '../../assets/logo/Inai_logo.PNG';
import newspaper_logo from '../../assets/images/Newspaper_logo.png';
import Loading from '../Loading/Loading';

// import PhoneInput from 'react-phone-input-2';
// import 'react-phone-input-2/lib/bootstrap.css';

const Dropdown = ({
  name,
  placeholder,
  value,
  options,
  onChange,
  disabled = false,
  error,
}) => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (disabled) {
      setOpen(false);
    }
  }, [disabled]);

  const selectedOption = options.find((opt) => opt.value === value);
  const buttonClasses = `w-full flex items-center justify-between rounded-xl border px-4 py-2.5 sm:py-3 text-left transition-all duration-150 ${error
    ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/40'
    : 'border-white/10 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/30'
    } ${disabled ? 'cursor-not-allowed opacity-60 bg-white/5' : 'bg-white/5 cursor-pointer'} text-white`;

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => !disabled && setOpen((prev) => !prev)}
        disabled={disabled}
        className={buttonClasses}
      >
        <span className={`text-sm ${selectedOption ? 'text-white' : 'text-white/50'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <svg
          className={`w-4 h-4 text-white/70 transition-transform ${open ? 'rotate-180' : ''}`}
          viewBox="0 0 12 8"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M1 1.5L6 6.5L11 1.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {open && (
        <div className="absolute left-0 right-0 mt-2 max-h-56 overflow-auto rounded-xl border border-white/10 bg-[#05090D] shadow-[0_20px_45px_rgba(5,5,5,0.7)] z-20">
          {options.length ? (
            options.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange(name, option.value);
                  setOpen(false);
                }}
                className={`w-full text-left px-4 py-2 text-sm transition-colors ${value === option.value
                  ? 'bg-white/10 text-white'
                  : 'text-white/70 hover:bg-white/5 hover:text-white'
                  }`}
              >
                {option.label}
              </button>
            ))
          ) : (
            <p className="px-4 py-3 text-sm text-white/50">No options available</p>
          )}
        </div>
      )}
      {error && <p className="mt-1 text-sm text-red-400">{error}</p>}
    </div>
  );
};

const Signup = () => {
  const navigate = useNavigate();
  const googleButtonRef = useRef(null);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [successMessage, setSuccessMessage] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  // Clear form data on page refresh
  useEffect(() => {
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: ''
    });
    setShowPassword(false);
    setShowConfirmPassword(false);
    setErrors({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: ''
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

  /* const handlePhoneChange = (value) => {
    setFormData((prev) => ({
      ...prev,
      phoneNumber: value
    }));

    setErrors((prev) => ({
      ...prev,
      phoneNumber: ''
    }));

    if (successMessage) {
      setSuccessMessage('');
    }
  }; */

  const persistAuthSession = (payload) => {
    if (!payload || typeof payload !== 'object') {
      console.log('⚠️ persistAuthSession: Invalid payload', payload);
      return;
    }

    const authToken = payload.access_token || payload.token;
    const refreshToken = payload.refresh_token || payload.refreshToken;

    if (authToken) {
      localStorage.setItem('authToken', authToken);
      localStorage.removeItem('isGuestMode'); // Clear guest mode
      console.log('✅ Stored authToken');
    } else {
      console.log('⚠️ No authToken in response');
    }

    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken);
      console.log('✅ Stored refreshToken');
    }

    const resolvedUser = payload.user || payload.profile || (payload.email
      ? {
        email: payload.email,
        name: payload.email.includes('@') ? payload.email.split('@')[0] : payload.email,
      }
      : {
        email: formData.email,
        name: formData.email.includes('@') ? formData.email.split('@')[0] : formData.email,
      });

    if (resolvedUser) {
      const enrichedProfile = {
        ...resolvedUser,
        firstName: formData.firstName || resolvedUser.firstName,
        lastName: formData.lastName || resolvedUser.lastName,
        // phoneNumber: formData.phoneNumber || resolvedUser.phoneNumber,
      };

      localStorage.setItem('userData', JSON.stringify(enrichedProfile));
      localStorage.setItem('profileDetails', JSON.stringify(enrichedProfile));

      if (enrichedProfile.firstName) {
        const fullName = [enrichedProfile.firstName, enrichedProfile.lastName].filter(Boolean).join(' ');
        localStorage.setItem('profileName', fullName);
      }

      console.log('✅ Stored userData and profileDetails:', enrichedProfile);
    } else {
      console.log('⚠️ No user data to store');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    setSuccessMessage('');

    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required.';
    }

    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required.';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address.';
    }



    if (!formData.password.trim()) {
      newErrors.password = 'Password is required.';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters.';
    }

    if (!formData.confirmPassword.trim()) {
      newErrors.confirmPassword = 'Confirm password is required.';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: ''
    });

    setIsLoading(true);

    try {
      console.log('Sending request to signup...');

      console.log('Request data:', {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        confirmPassword: formData.confirmPassword
      });

      const data = await signup({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        confirmPassword: formData.confirmPassword
      });

      console.log('Signup successful:', data);

      persistAuthSession(data);

      if (!localStorage.getItem('authToken')) {
        try {
          const loginData = await login(formData.email, formData.password);
          if (loginData) {
            persistAuthSession(loginData);
          }
        } catch (autoLoginError) {
          console.error('Auto-login error after signup:', autoLoginError);
        }
      }

      if (localStorage.getItem('authToken')) {
        setSuccessMessage('Account created! Let’s pick your preferred language.');
        setIsNavigating(true);
        setTimeout(() => navigate('/language', { replace: true, state: { next: '/home' } }), 3000);
      } else {
        setSuccessMessage('Account created successfully! Redirecting you to sign in and continue.');
        setIsNavigating(true);
        setTimeout(() => navigate('/signin', { replace: true }), 3000);
      }

    } catch (error) {
      console.error('Signup error:', error);
      alert(error.message || 'An error occurred during signup.');
    } finally {
      setIsLoading(false);
    }
  };

  const baseInputClasses =
    'w-full px-4 py-3 bg-[rgba(255,255,255,0.05)] text-white placeholder-white/50 rounded-xl border focus:outline-none transition-all duration-150';

  const getInputClasses = (hasError, extra = '') =>
    `${baseInputClasses} ${hasError
      ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/40'
      : 'border-white/10 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/30'
    } ${extra}`;

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      console.log('Google Login Success (Signup):', credentialResponse);
      const idToken = credentialResponse.credential;

      const apiUrl = `${API_BASE_URL}${API_ENDPOINTS.AUTH_GOOGLE}`;
      console.log('Sending request to:', apiUrl);

      // Send token to backend
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: idToken
        }),
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Backend error response:', errorText);
        throw new Error(`Google auth failed: ${response.status} - ${errorText}`);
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
      setTimeout(() => navigate('/language', { replace: true }), 1000);
    } catch (error) {
      console.error('Google Login Error:', error);
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      alert(`Google Login Failed: ${error.message}\n\nPlease check:\n1. Backend is running on ${API_BASE_URL}\n2. Network connection is stable\n3. CORS is properly configured`);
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
    <>
      {isNavigating && (
        <div className="fixed inset-0 z-50 bg-[#050505] flex items-center justify-center">
          <Loading />
        </div>
      )}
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
              <h3 className="text-white text-xl sm:text-2xl font-bold leading-tight">
                Become An Exclusive Members
              </h3>
              <p className="text-gray-400 text-xs sm:text-sm leading-snug">
                Let's get you set up so you can start creating your first onboarding experience.
              </p>
            </div>

            {/* Signup Form */}
            <form onSubmit={handleSubmit} noValidate className="space-y-3 sm:space-y-4 md:space-y-5">
              {/* First Name and Last Name Fields */}
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <div className="flex-1">
                  <input
                    id="signup-firstname"
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    placeholder="Enter Your First Name"
                    className={getInputClasses(Boolean(errors.firstName), 'py-2 sm:py-2.5 text-sm sm:text-base')}
                    aria-invalid={Boolean(errors.firstName)}
                    aria-describedby={errors.firstName ? 'signup-firstname-error' : undefined}
                  />
                  {errors.firstName && (
                    <p id="signup-firstname-error" className="mt-1 text-sm text-red-400">
                      {errors.firstName}
                    </p>
                  )}
                </div>
                <div className="flex-1">
                  <input
                    id="signup-lastname"
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    placeholder="Enter Your Last Name"
                    className={getInputClasses(Boolean(errors.lastName), 'py-2 sm:py-2.5 text-sm sm:text-base')}
                    aria-invalid={Boolean(errors.lastName)}
                    aria-describedby={errors.lastName ? 'signup-lastname-error' : undefined}
                  />
                  {errors.lastName && (
                    <p id="signup-lastname-error" className="mt-1 text-sm text-red-400">
                      {errors.lastName}
                    </p>
                  )}
                </div>
              </div>

              {/* Email Field */}
              <div>
                <input
                  id="signup-email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter Your Email"
                  className={getInputClasses(Boolean(errors.email), 'py-2 sm:py-2.5 text-sm sm:text-base')}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'signup-email-error' : undefined}
                />
                {errors.email && (
                  <p id="signup-email-error" className="mt-1 text-sm text-red-400">
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Phone Number Field */}
              {/* <div>
              <div className="w-full">
                <PhoneInput
                  specialLabel=""
                  country={'in'}
                  value={formData.phoneNumber}
                  onChange={handlePhoneChange}
                  enableSearch
                  countryCodeEditable={false}
                  placeholder="00000-00000"
                  inputProps={{
                    name: 'phoneNumber',
                    id: 'signup-phone',
                    required: true,
                    autoComplete: 'tel'
                  }}
                  containerClass={`!flex!flex - row!items - stretch!gap - 1 relative!w - full!bg - transparent!border - none!p - 0 ${ errors.phoneNumber ? '[&_.react-tel-input_input]:!border-red-500 [&_.flag-dropdown]:!border-red-500' : '' } `}
                  buttonClass={`!relative!m - 0!inset - auto!transform - none!w - [90px]!h - [47px]!min - h - [47px]!px - 3!py - [10px]!gap - 2!rounded - [7px]!bg - [#0b1016]!border ${ errors.phoneNumber ? '!border-red-500' : '!border-white/[0.12]' } !flex items - center justify - center! - order - 1 transition - all duration - 200 hover: !border - white / [0.3] hover: !bg - [#151a21][&.open]: !border - white / [0.3][&.open]: !bg - [#151a21] after: !hidden[& _.selected - flag]: !w - full[& _.selected - flag]: !h - full[& _.selected - flag]: !p - 0[& _.selected - flag]: !bg - transparent[& _.selected - flag]: !flex[& _.selected - flag]: !flex - row[& _.selected - flag]: !items - center[& _.selected - flag]: !justify - between[& _.flag]: !static[& _.flag]: !scale - 110[& _.flag]: !m - 0[& _.arrow]: !static[& _.arrow]: !m - 0[& _.arrow]: !w - [10px][& _.arrow]: !h - [10px][& _.arrow]: !border - l - 0[& _.arrow]: !border - t - 0[& _.arrow]: !border - r - [2px][& _.arrow]: !border - b - [2px][& _.arrow]: !border - white[& _.arrow]: rotate - 45[& _.arrow]: !-mt - [3px][& _.arrow]: !left - auto[& _.arrow]: !top - auto[& _.arrow]: !right - [20px][& _.arrow]: transition - transform[& _.arrow]: duration - 200[&.open_.arrow]: rotate - [225deg][&.open_.arrow]: !mt - [4px][&.open_.arrow]: !border - r - [2px][&.open_.arrow]: !border - b - [2px][&.open_.arrow]: !border - white`}
                  dropdownClass="!bg-[#05090d] !border !border-white/10 !rounded-xl !shadow-2xl !mt-2 !z-[100] !overflow-hidden [&_.country]:!bg-transparent [&_.country]:!text-white/70 [&_.country]:transition-colors [&_.country]:duration-150 [&_.country:hover]:!bg-white/10 [&_.country:hover]:!text-white [&_.country.highlight]:!bg-white/10 [&_.country.highlight]:!text-white [&_.country_.dial-code]:!text-white/40"
                  inputClass={`!flex - 1!w - auto!bg - [#0b1016]!border ${ errors.phoneNumber ? '!border-red-500' : '!border-white/[0.12]' } !rounded - [7px]!text - white!text - base!px - 4!py - 3!pl - 4!ml - 0 outline - none!h - [47px] transition - all duration - 200 focus: !border - blue - 500 focus: !ring - 2 focus: !ring - blue - 500 / 30 placeholder: text - white / 30`}
                  searchClass="!bg-[#0b1016] !text-white !border !border-white/10 !m-2 !w-[calc(100%-16px)]"
                  countrySelectProps={{ unicodeFlags: false }}
                  enableAreaCodes={true}
                  disableCountryCode={false}
                  aria-label="Phone number with country code"
                />
              </div>
              {errors.phoneNumber && (
                <p id="signup-phone-error" className="mt-1 text-sm text-red-400">
                  {errors.phoneNumber}
                </p>
              )}
            </div> */}

              {/* Password Field */}
              <div>
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter Your Password"
                    className={getInputClasses(Boolean(errors.password), 'py-2 sm:py-2.5 pr-12 text-sm sm:text-base')}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'signup-password-error' : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 transform text-gray-400 hover:text-white transition-colors"
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268-2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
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
                  <p id="signup-password-error" className="mt-1 text-sm text-red-400">
                    {errors.password}
                  </p>
                )}
              </div>

              {/* Confirm Password Field */}
              <div>
                <div className="relative">
                  <input
                    id="signup-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Enter Your Confirm password"
                    className={getInputClasses(Boolean(errors.confirmPassword), 'py-2 sm:py-2.5 pr-12 text-sm sm:text-base')}
                    aria-invalid={Boolean(errors.confirmPassword)}
                    aria-describedby={errors.confirmPassword ? 'signup-confirm-password-error' : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 transform text-gray-400 hover:text-white transition-colors"
                  >
                    {showConfirmPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268-2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268-2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p id="signup-confirm-password-error" className="mt-1 text-sm text-red-400">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>

              {/* Sign Up Button */}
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
                    Creating Account...
                  </span>
                ) : (
                  <span className="relative z-10">Sign Up</span>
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
                className="w-full py-3 bg-linear-to-b from-[#050505] to-[#15191D] text-white font-semibold rounded-lg border-t-2 border-gray-600 hover:from-[#15191D] hover:to-[#050505] transition-all duration-300 relative overflow-hidden group flex items-center justify-center cursor-pointer"
              >
                <span className="relative z-10 flex items-center space-x-3">
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18 v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  <span>Continue With Google</span>
                </span>
                <div className="absolute inset-0 bg-linear-to-b from-transparent via-white to-transparent opacity-0 group-hover:opacity-20 transform -skew-y-12 -translate-y-full group-hover:translate-y-full transition-all duration-700"></div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                // Set guest mode flag
                localStorage.setItem('isGuestMode', 'true');
                // Navigate to language selection page
                navigate('/language', { state: { isGuest: true, next: '/state' } });
              }}
              className="w-full mt-4 py-3 bg-linear-to-b from-[#050505] to-[#15191D] text-white font-semibold rounded-lg border-t-2 border-gray-600 hover:from-[#15191D] hover:to-[#050505] transition-all duration-300 relative overflow-hidden group flex items-center justify-center cursor-pointer"
            >
              <span className="relative z-10 flex items-center space-x-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span>Continue as Guest</span>
              </span>
              <div className="absolute inset-0 bg-linear-to-b from-transparent via-white to-transparent opacity-0 group-hover:opacity-20 transform -skew-y-12 -translate-y-full group-hover:translate-y-full transition-all duration-700"></div>
            </button>

            {/* Bottom Link */}
            <div className="text-center mt-4 sm:mt-6">
              <p className="text-gray-400">
                Already a member?
                <Link to="/signin" className="text-white hover:text-blue-400 transition-colors ml-1">
                  Sign In
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Signup;