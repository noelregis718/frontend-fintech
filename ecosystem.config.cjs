module.exports = {
  apps: [{
    name: 'ankfin-webapp-2.0',
    // Use npm as the script runner so PM2 can correctly resolve the local vite binary
    script: 'npm',
    args: 'run start',
    env: {
      PORT: 3002,
      NODE_ENV: 'production'
    },
    instances: 1,
    exec_mode: 'fork',
    watch: false,
    // PM2 expects numeric values: bytes for memory and milliseconds for time
    max_memory_restart: 1024 * 1024 * 1024, // 1 GB
    error_file: './logs/pm2-error.log',
    out_file: './logs/pm2-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    max_restarts: 10,
    min_uptime: 10 * 1000 // 10 seconds
  }]
};