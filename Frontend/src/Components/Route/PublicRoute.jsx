import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

const PublicRoute = () => {
    // We allow viewing the signup/signin pages even if logged in, 
    // or strictly rely on the user to logout.
    // For now, removing the auto-redirect as per user request to "see input first".
    return <Outlet />;
};

export default PublicRoute;
