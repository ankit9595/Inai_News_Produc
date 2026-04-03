import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

const PrivateRoute = () => {
    const isAuthenticated = localStorage.getItem('authToken');
    const isGuestMode = localStorage.getItem('isGuestMode') === 'true';
    const location = useLocation();

    return isAuthenticated || isGuestMode ? (
        <Outlet />
    ) : (
        <Navigate to="/signin" state={{ from: location }} replace />
    );
};

export default PrivateRoute;
