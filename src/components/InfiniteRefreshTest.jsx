import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { 
  RefreshCw, 
  CheckCircle, 
  AlertCircle, 
  Clock, 
  Play, 
  Pause, 
  RotateCcw,
  Activity
} from 'lucide-react';
import tokenRefreshService from '../services/auth/tokenRefreshService';
import { useAuth } from '../services/auth/AuthContext';

const InfiniteRefreshTest = () => {
  const { user, isAuthenticated } = useAuth();
  const [refreshStatus, setRefreshStatus] = useState(null);
  const [refreshHistory, setRefreshHistory] = useState([]);

  // Update status every 5 seconds
  useEffect(() => {
    if (!isAuthenticated) return;

    const updateStatus = () => {
      const status = tokenRefreshService.getRefreshStatus();
      setRefreshStatus(status);
    };

    updateStatus();
    const interval = setInterval(updateStatus, 5000);

    return () => clearInterval(interval);
  }, [isAuthenticated]);

  // Listen for refresh events
  useEffect(() => {
    if (!isAuthenticated) return;

    const unsubscribe = tokenRefreshService.subscribe((tokenData) => {
      if (tokenData.access_token) {
        const refreshEvent = {
          timestamp: new Date().toLocaleTimeString(),
          type: 'Token Refreshed',
          accessTokenLength: tokenData.access_token.length,
          hasRefreshToken: !!tokenData.refresh_token,
          user: tokenData.user?.email || 'Unknown'
        };
        
        setRefreshHistory(prev => [refreshEvent, ...prev.slice(0, 9)]); // Keep last 10
      } else if (tokenData.logout) {
        const logoutEvent = {
          timestamp: new Date().toLocaleTimeString(),
          type: 'Logout Triggered',
          reason: tokenData.reason,
          accessTokenLength: 0,
          hasRefreshToken: false,
          user: 'Logged Out'
        };
        
        setRefreshHistory(prev => [logoutEvent, ...prev.slice(0, 9)]);
      }
    });

    return unsubscribe;
  }, [isAuthenticated]);

  const startInfiniteRefresh = () => {
    console.log('🔄 Starting infinite refresh cycle...');
    tokenRefreshService.startAutomaticRefresh();
  };

  const stopInfiniteRefresh = () => {
    console.log('🛑 Stopping infinite refresh cycle...');
    tokenRefreshService.stopAutomaticRefresh();
  };

  const manualRefresh = async () => {
    console.log('🔄 Manual refresh requested...');
    await tokenRefreshService.refreshNow();
  };

  const resetService = () => {
    console.log('🔄 Resetting refresh service...');
    tokenRefreshService.resetTimer();
  };

  if (!isAuthenticated) {
    return (
      <Card className="w-full max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-orange-500" />
            Infinite Refresh Test
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600">Please log in to test the infinite refresh functionality.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-blue-500" />
          Infinite Token Refresh System Test
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Status */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-3 bg-blue-50 rounded-lg">
            <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              Access Token
            </h3>
            {refreshStatus?.hasAccessToken ? (
              <div className="space-y-2">
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Present
                </Badge>
                <p className="text-sm text-gray-600">
                  Expires: {refreshStatus.accessTokenExpiration ? 
                    new Date(refreshStatus.accessTokenExpiration).toLocaleTimeString() : 'Unknown'}
                </p>
              </div>
            ) : (
              <Badge className="bg-red-100 text-red-800">
                <AlertCircle className="w-3 h-3 mr-1" />
                Missing
              </Badge>
            )}
          </div>

          <div className="p-3 bg-green-50 rounded-lg">
            <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Refresh Token
            </h3>
            {refreshStatus?.hasRefreshToken ? (
              <div className="space-y-2">
                <Badge className={`${refreshStatus.isRefreshTokenValid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                  <CheckCircle className="w-3 h-3 mr-1" />
                  {refreshStatus.isRefreshTokenValid ? 'Valid' : 'Expired'}
                </Badge>
                <p className="text-sm text-gray-600">
                  Expires: {refreshStatus.refreshTokenExpiration ? 
                    new Date(refreshStatus.refreshTokenExpiration).toLocaleString() : 'Unknown'}
                </p>
              </div>
            ) : (
              <Badge className="bg-red-100 text-red-800">
                <AlertCircle className="w-3 h-3 mr-1" />
                Missing
              </Badge>
            )}
          </div>

          <div className="p-3 bg-purple-50 rounded-lg">
            <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Timer Status
            </h3>
            {refreshStatus?.isTimerActive ? (
              <div className="space-y-2">
                <Badge className="bg-green-100 text-green-800">
                  <Play className="w-3 h-3 mr-1" />
                  Active
                </Badge>
                <p className="text-sm text-gray-600">
                  Next refresh: {refreshStatus.nextRefreshIn ? 
                    `${Math.round(refreshStatus.nextRefreshIn / 1000 / 60)} min` : 'Unknown'}
                </p>
              </div>
            ) : (
              <Badge className="bg-red-100 text-red-800">
                <Pause className="w-3 h-3 mr-1" />
                Stopped
              </Badge>
            )}
          </div>

          <div className="p-3 bg-orange-50 rounded-lg">
            <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <Activity className="w-4 h-4" />
              System Status
            </h3>
            <div className="space-y-2">
              <Badge className={`${refreshStatus?.isRefreshing ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-800'}`}>
                {refreshStatus?.isRefreshing ? 'Refreshing...' : 'Idle'}
              </Badge>
              <p className="text-sm text-gray-600">
                Infinite cycle: {refreshStatus?.isTimerActive ? 'Running' : 'Stopped'}
              </p>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-4">
          <h3 className="font-semibold text-gray-800">Infinite Refresh Controls</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <Button onClick={startInfiniteRefresh} variant="outline" size="sm" disabled={refreshStatus?.isTimerActive}>
              <Play className="w-4 h-4 mr-1" />
              Start Infinite
            </Button>
            <Button onClick={stopInfiniteRefresh} variant="outline" size="sm" disabled={!refreshStatus?.isTimerActive}>
              <Pause className="w-4 h-4 mr-1" />
              Stop Infinite
            </Button>
            <Button onClick={manualRefresh} variant="outline" size="sm" disabled={refreshStatus?.isRefreshing}>
              <RefreshCw className="w-4 h-4 mr-1" />
              Manual Refresh
            </Button>
            <Button onClick={resetService} variant="outline" size="sm">
              <RotateCcw className="w-4 h-4 mr-1" />
              Reset Service
            </Button>
          </div>
        </div>

        {/* Refresh History */}
        <div className="space-y-4">
          <h3 className="font-semibold text-gray-800">Refresh History (Last 10 Events)</h3>
          <div className="max-h-64 overflow-y-auto space-y-2">
            {refreshHistory.length > 0 ? (
              refreshHistory.map((event, index) => (
                <div key={index} className="p-3 bg-gray-50 rounded-lg text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{event.type}</span>
                    <span className="text-gray-500">{event.timestamp}</span>
                  </div>
                  <div className="mt-1 text-gray-600">
                    {event.type === 'Token Refreshed' ? (
                      <>
                        Access Token: {event.accessTokenLength} chars | 
                        Refresh Token: {event.hasRefreshToken ? 'Updated' : 'Same'} | 
                        User: {event.user}
                      </>
                    ) : (
                      <>Reason: {event.reason}</>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center py-4">No refresh events yet</p>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="p-3 bg-yellow-50 rounded-lg">
          <h3 className="font-semibold text-gray-800 mb-2">How Infinite Refresh Works</h3>
          <ol className="text-sm text-gray-600 space-y-1 list-decimal list-inside">
            <li>Click "Start Infinite" to begin the infinite refresh cycle</li>
            <li>Tokens will refresh automatically every ~12 minutes (3 minutes before expiration)</li>
            <li>Each refresh gives you a new access token AND a new refresh token</li>
            <li>The cycle continues indefinitely until you manually stop it or log out</li>
            <li>Watch the "Refresh History" to see each automatic refresh event</li>
            <li>Only stops when refresh token expires (typically 7-30 days) or user logs out</li>
          </ol>
        </div>

        {/* User Info */}
        <div className="p-3 bg-gray-50 rounded-lg">
          <h3 className="font-semibold text-gray-800 mb-2">User Information</h3>
          <p className="text-sm text-gray-600">Email: {user?.email || 'Unknown'}</p>
          <p className="text-sm text-gray-600">Name: {user?.full_name || 'Unknown'}</p>
          <p className="text-sm text-gray-600">Authenticated: {isAuthenticated ? 'Yes' : 'No'}</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default InfiniteRefreshTest;
