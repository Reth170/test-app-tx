import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  // Show loading skeleton while checking authentication
  if (isLoading) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          padding: 3,
        }}
      >
        <Skeleton
          variant="circular"
          width={64}
          height={64}
          sx={{ mb: 2 }}
          animation="wave"
        />
        <Skeleton
          variant="rectangular"
          width={200}
          height={40}
          sx={{ mb: 2 }}
          animation="wave"
        />
        <Skeleton
          variant="rectangular"
          width={400}
          height={300}
          animation="wave"
        />
      </Box>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Render children if authenticated
  return <>{children}</>;
}
