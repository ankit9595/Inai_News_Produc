import { useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import SignUp from './Components/SignUp/Signup';
import SignIn from './Components/SignIn/Signin';
import Language from './Components/language/Language';
import State from './Components/State/State';
import City from './Components/City/City';
import Home from './pages/Home';
import Profile from './Components/profile/Profile';
import TopNews from './Components/News/News';
import NewsDetail from './Components/News/Newsdetail';
import Video from './Components/Video/Video';
import CategoryPage from './pages/Category';
import Chatbot from './Components/Chatbot/Chatbot';
import Veeds from './Components/Veeds/Veeds';
import NotFound from './Components/404/404';
import NetworkError from './Components/network_error/network_error';
import PrivateRoute from './Components/Route/PrivateRoute';
import PublicRoute from './Components/Route/PublicRoute';
import GlobalNotification from './Components/GlobalNotification';

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleOnline = () => {
      const lastPath = sessionStorage.getItem('lastPath');
      if (lastPath && lastPath !== '/NetworkError') {
        navigate(lastPath);
        sessionStorage.removeItem('lastPath');
      } else {
        // If no lastPath, go home or stay put? Let's check if we are currently on NetworkError
        if (window.location.pathname === '/NetworkError') {
          navigate('/home');
        }
      }
    };

    const handleOffline = () => {
      if (window.location.pathname !== '/NetworkError') {
        sessionStorage.setItem('lastPath', window.location.pathname);
        navigate('/NetworkError');
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check
    if (!navigator.onLine && window.location.pathname !== '/NetworkError') {
      handleOffline();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [navigate]);

  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to="/signup" replace />} />

        {/* Public Routes (Guest Only) */}
        <Route element={<PublicRoute />}>
          <Route path="/signup" element={<SignUp />} />
          <Route path="/signin" element={<SignIn />} />
        </Route>

        {/* Private Routes (Protected) */}
        <Route element={<PrivateRoute />}>
          <Route path="/language" element={<><GlobalNotification /><Language /></>} />
          <Route path="/state" element={<><GlobalNotification /><State /></>} />
          <Route path="/city" element={<><GlobalNotification /><City /></>} />
          <Route path="/home" element={<><GlobalNotification /><Home /></>} />
          <Route path="/video" element={<><GlobalNotification /><Video /></>} />
          <Route path="/profile" element={<><GlobalNotification /><Profile /></>} />
          <Route path="/news-detail" element={<><GlobalNotification /><NewsDetail /></>} />
          <Route path="/category/:category" element={<><GlobalNotification /><CategoryPage /></>} />
          <Route path="/chatbot" element={<><GlobalNotification /><Chatbot /></>} />
          <Route path="/veeds" element={<><GlobalNotification /><Veeds /></>} />
        </Route>

        {/* Generic Routes */}
        <Route path="/NetworkError" element={<NetworkError />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default App;
