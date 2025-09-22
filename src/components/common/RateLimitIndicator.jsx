import React from 'react';
import { useRateLimit } from '../../hooks/useRateLimit';
import { Card, CardContent } from '../ui/card';
import { Progress } from '../ui/progress';
import { Badge } from '../ui/badge';
import { AlertTriangle, Clock, CheckCircle, XCircle } from 'lucide-react';

const RateLimitIndicator = ({ showDetails = false }) => {
  const {
    requestCount,
    maxRequests,
    timeUntilReset,
    progressPercentage,
    isRateLimited,
    formatTimeRemaining,
  } = useRateLimit();

  // Don't show if no requests made
  if (requestCount === 0) return null;

  const getStatusColor = () => {
    if (isRateLimited()) return 'destructive';
    if (progressPercentage > 80) return 'warning';
    return 'default';
  };

  const getStatusIcon = () => {
    if (isRateLimited()) return <XCircle className="h-4 w-4" />;
    if (progressPercentage > 80) return <AlertTriangle className="h-4 w-4" />;
    return <CheckCircle className="h-4 w-4" />;
  };

  const getStatusText = () => {
    if (isRateLimited()) return 'Rate Limited';
    if (progressPercentage > 80) return 'High Usage';
    return 'Normal';
  };

  return (
    <Card className="w-full max-w-md">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {getStatusIcon()}
            <span className="text-sm font-medium">API Rate Limit</span>
          </div>
          <Badge variant={getStatusColor()}>
            {getStatusText()}
          </Badge>
        </div>

        <div className="space-y-3">
          {/* Progress Bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Requests: {requestCount}/{maxRequests}</span>
              <span>{Math.round(progressPercentage)}%</span>
            </div>
            <Progress value={progressPercentage} className="h-2" />
          </div>

          {/* Time Remaining */}
          {timeUntilReset > 0 && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>Resets in {formatTimeRemaining(timeUntilReset)}</span>
            </div>
          )}

          {/* Detailed Info */}
          {showDetails && (
            <div className="text-xs text-muted-foreground space-y-1">
              <div>Window: 1 minute</div>
              <div>Max requests: {maxRequests}</div>
              <div>Current usage: {requestCount}</div>
              {isRateLimited() && (
                <div className="text-destructive">
                  ⚠️ Rate limit exceeded. Please wait before making more requests.
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default RateLimitIndicator;
