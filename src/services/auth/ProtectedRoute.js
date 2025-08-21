import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function ProtectedRoute({ children, requiredSubscription = null }) {
	const { isAuthenticated, loading, user } = useAuth();
	const location = useLocation();

	if (loading) return null;
	if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
	if (requiredSubscription && user?.subscription_tier !== requiredSubscription) {
		return <Navigate to="/upgrade" replace />;
	}
	return children;
}


