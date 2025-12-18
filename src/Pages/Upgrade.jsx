import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import PageWrapper from '../components/layout/PageWrapper';

export default function Upgrade() {
	return (
		<PageWrapper contentClassName="flex items-center justify-center">
			<Card className="max-w-lg w-full border border-gray-200 bg-white shadow-sm">
				<CardHeader>
					<CardTitle className="text-gray-900">Upgrade Required</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					<p className="text-gray-700">This feature is available for premium subscribers. Upgrade to unlock AI autopilot, advanced forecasting, and more.</p>
					<div className="h-2" />
					<a href="https://checkout.ankfin.com/upgrade" target="_blank" rel="noreferrer">
						<Button className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white w-full">Upgrade Now</Button>
					</a>
				</CardContent>
			</Card>
		</PageWrapper>
	);
}


