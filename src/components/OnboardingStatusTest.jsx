import React, { useState } from 'react';
import { useAuth } from '../services/auth/AuthContext';
import { hasCompletedOnboarding, markOnboardingCompleted, clearOnboardingStatus } from '../services/storage/onboardingStorage';
import userService from '../services/api/userService';
import { Button } from './ui/button';

export default function OnboardingStatusTest() {
	const { user, isAuthenticated } = useAuth();
	const [status, setStatus] = useState('idle');

	const refreshStatus = () => {
		// Force re-render to show current status
		setStatus(`updated-${Date.now()}`);
	};

	const handleMarkCompleted = () => {
		if (user) {
			const userId = user.id || user._id || user.email;
			markOnboardingCompleted(userId);
			refreshStatus();
		}
	};

	const handleClearStatus = () => {
		if (user) {
			const userId = user.id || user._id || user.email;
			clearOnboardingStatus(userId);
			refreshStatus();
		}
	};

	const handleBackendComplete = async () => {
		if (user) {
			setStatus('loading');
			const userId = user.id || user._id || user.email;
			try {
				await userService.completeOnboarding(userId);
				setStatus('backend-success');
				refreshStatus();
			} catch (error) {
				setStatus('backend-error');
				console.error('Backend completion failed:', error);
			}
		}
	};

	if (!isAuthenticated) {
		return (
			<div className="p-4 bg-gray-100 rounded-lg">
				<h3 className="text-lg font-semibold mb-2">Onboarding Status Test</h3>
				<p className="text-gray-600">Please log in to test onboarding status functionality.</p>
			</div>
		);
	}

	const userId = user?.id || user?._id || user?.email;
	const localOnboardingCompleted = hasCompletedOnboarding(user);
	const backendOnboardingCompleted = user?.onboardingCompleted || user?.onboarding_completed;

	return (
		<div className="p-4 bg-white border rounded-lg shadow-sm">
			<h3 className="text-lg font-semibold mb-4">🎯 Onboarding Status Test Panel</h3>
			
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
				<div className="space-y-2">
					<h4 className="font-medium">User Information</h4>
					<div className="text-sm space-y-1">
						<div>User ID: {userId || 'N/A'}</div>
						<div>Email: {user?.email || 'N/A'}</div>
						<div>Name: {user?.full_name || user?.firstName + ' ' + user?.lastName || 'N/A'}</div>
					</div>
				</div>

				<div className="space-y-2">
					<h4 className="font-medium">Onboarding Status</h4>
					<div className="text-sm space-y-1">
						<div>Local Storage: <span className={localOnboardingCompleted ? 'text-green-600' : 'text-red-600'}>
							{localOnboardingCompleted ? '✅ Completed' : '❌ Not Completed'}
						</span></div>
						<div>Backend/Context: <span className={backendOnboardingCompleted ? 'text-green-600' : 'text-red-600'}>
							{backendOnboardingCompleted ? '✅ Completed' : '❌ Not Completed'}
						</span></div>
						<div>Combined Status: <span className={localOnboardingCompleted || backendOnboardingCompleted ? 'text-green-600' : 'text-red-600'}>
							{localOnboardingCompleted || backendOnboardingCompleted ? '✅ Completed' : '❌ Not Completed'}
						</span></div>
					</div>
				</div>
			</div>

			<div className="space-y-3">
				<h4 className="font-medium">Test Actions</h4>
				<div className="flex gap-2 flex-wrap">
					<Button
						onClick={handleMarkCompleted}
						className="bg-green-600 hover:bg-green-700"
					>
						✅ Mark Completed (Local)
					</Button>

					<Button
						onClick={handleClearStatus}
						className="bg-red-600 hover:bg-red-700"
					>
						❌ Clear Status (Local)
					</Button>

					<Button
						onClick={handleBackendComplete}
						disabled={status === 'loading'}
						className="bg-blue-600 hover:bg-blue-700"
					>
						{status === 'loading' ? '🔄 Loading...' : '🔄 Complete (Backend)'}
					</Button>

					<Button
						onClick={refreshStatus}
						variant="outline"
						className="border-gray-600 text-gray-600 hover:bg-gray-50"
					>
						🔄 Refresh Status
					</Button>
				</div>

				{status.includes('backend-success') && (
					<div className="text-sm p-2 rounded bg-green-100 text-green-800">
						✅ Backend completion successful!
					</div>
				)}

				{status.includes('backend-error') && (
					<div className="text-sm p-2 rounded bg-red-100 text-red-800">
						❌ Backend completion failed (using local storage fallback)
					</div>
				)}
			</div>

			<div className="mt-4 p-3 bg-blue-50 rounded text-sm">
				<h5 className="font-medium mb-1">💡 How to test:</h5>
				<ul className="space-y-1 text-blue-700">
					<li>• <strong>New Signup</strong>: Create a new account → Should go through onboarding</li>
					<li>• <strong>Complete Onboarding</strong>: Go through all 7 steps → Should mark as completed</li>
					<li>• <strong>Returning Login</strong>: Log in with completed account → Should skip onboarding</li>
					<li>• <strong>Clear Status</strong>: Use button above → Next login should show onboarding again</li>
					<li>• <strong>Test Both Flows</strong>: Try signup vs login to see the difference</li>
				</ul>
			</div>

			<div className="mt-3 p-3 bg-yellow-50 rounded text-sm">
				<h5 className="font-medium mb-1">🔍 Expected Behavior:</h5>
				<ul className="space-y-1 text-yellow-700">
					<li>• <strong>First-time signup</strong>: Always goes to /onboarding/step-1</li>
					<li>• <strong>Returning user login</strong>: Goes directly to /app (dashboard)</li>
					<li>• <strong>Incomplete onboarding</strong>: Goes to /onboarding/step-1 to complete</li>
				</ul>
			</div>
		</div>
	);
}
