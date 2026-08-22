import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

export default function ProtectedRoute() {
  const token = localStorage.getItem('token');
  
  if (!token) {
    // Redirect to login page if no token exists
    return <Navigate to="/login" replace />;
  }
  
  return <Outlet />;
}
