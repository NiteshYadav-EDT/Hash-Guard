# Production Deployment Guide

## Overview
This guide covers deploying HashGuard Sentinel to a production environment with enterprise-grade security, monitoring, and scalability.

## Prerequisites

### Infrastructure Requirements
- **Node.js**: 18.x or higher
- **PostgreSQL**: 13.x or higher
- **Redis**: 6.x or higher
- **Nginx**: For reverse proxy and SSL termination
- **SSL Certificate**: For HTTPS
- **Domain**: hashguard.cyberedt.com (or your domain)

### System Requirements
- **Minimum**: 2 CPU cores, 4GB RAM, 20GB SSD
- **Recommended**: 4 CPU cores, 8GB RAM, 50GB SSD
- **High Availability**: Load balancer + multiple app instances

## Environment Setup

### 1. Database Configuration
```bash
# Create production database
sudo -u postgres createdb hashguard_prod
sudo -u postgres createuser hashguard_user

# Set secure password
sudo -u postgres psql
ALTER USER hashguard_user PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE hashguard_prod TO hashguard_user;
```

### 2. Redis Configuration
```bash
# Install and configure Redis
sudo apt-get install redis-server

# Configure Redis in /etc/redis/redis.conf
bind 127.0.0.1
port 6379
requirepass your_redis_password
maxmemory 256mb
maxmemory-policy allkeys-lru
```

### 3. Environment Variables
Copy and configure the production environment file:
```bash
cp .env.production .env
```

Update the following critical values:
- `DATABASE_URL` - Production PostgreSQL connection
- `REDIS_URL` - Production Redis connection
- `JWT_SECRET` - Generate a secure 32+ character secret
- `ALLOWED_ORIGINS` - Your production domain
- `VIRUSTOTAL_API_KEY` - Production VirusTotal API key

### 4. SSL Configuration
```bash
# Generate SSL certificate (Let's Encrypt recommended)
sudo certbot --nginx -d hashguard.cyberedt.com
```

## Application Deployment

### 1. Build and Deploy
```bash
# Install dependencies
npm ci --production

# Build the application
npm run build

# Create logs directory
mkdir -p logs

# Set proper permissions
chmod 755 logs
```

### 2. Process Management (PM2)
```bash
# Install PM2 globally
npm install -g pm2

# Create PM2 ecosystem file
cat > ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: 'hashguard-api',
    script: './dist/index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    max_memory_restart: '1G',
    node_args: '--max-old-space-size=1024'
  }]
};
EOF

# Start the application
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### 3. Nginx Configuration
```nginx
# /etc/nginx/sites-available/hashguard
server {
    listen 80;
    server_name hashguard.cyberedt.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name hashguard.cyberedt.com;

    ssl_certificate /etc/letsencrypt/live/hashguard.cyberedt.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/hashguard.cyberedt.com/privkey.pem;
    
    # SSL configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req zone=api burst=20 nodelay;

    # API proxy
    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # Frontend
    location / {
        root /var/www/hashguard/frontend/dist;
        try_files $uri $uri/ /index.html;
        
        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }

    # Health check
    location /api/health {
        proxy_pass http://127.0.0.1:5000/api/health;
        access_log off;
    }
}
```

## Monitoring and Observability

### 1. Application Monitoring
The application includes comprehensive monitoring:

- **Health Checks**: `/api/health`, `/api/ready`, `/api/live`
- **Metrics**: `/api/monitoring/metrics` (Prometheus format)
- **Dashboard**: Built-in metrics collection
- **Logging**: Structured JSON logs with analytics

### 2. System Monitoring Setup
```bash
# Install monitoring tools
sudo apt-get install prometheus grafana

# Configure Prometheus to scrape metrics
cat >> /etc/prometheus/prometheus.yml << EOF
scrape_configs:
  - job_name: 'hashguard'
    static_configs:
      - targets: ['localhost:5000']
    metrics_path: '/api/monitoring/metrics/prometheus'
    scrape_interval: 15s
EOF
```

### 3. Log Management
```bash
# Configure log rotation
sudo cat > /etc/logrotate.d/hashguard << EOF
/var/www/hashguard/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 www-data www-data
    postrotate
        pm2 reload hashguard-api
    endscript
}
EOF
```

## Security Hardening

### 1. Firewall Configuration
```bash
# Configure UFW
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

### 2. Application Security
- **Input Validation**: All inputs validated and sanitized
- **Rate Limiting**: Multiple tiers of rate limiting
- **CORS**: Restricted to allowed origins only
- **Security Headers**: Comprehensive security headers
- **JWT**: Short-lived tokens with refresh rotation

### 3. Database Security
```sql
-- Create read-only user for analytics
CREATE USER hashguard_readonly WITH PASSWORD 'readonly_password';
GRANT CONNECT ON DATABASE hashguard_prod TO hashguard_readonly;
GRANT USAGE ON SCHEMA public TO hashguard_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO hashguard_readonly;
```

## Backup and Recovery

### 1. Automated Backups
```bash
# Add to crontab
crontab -e

# Daily backup at 2 AM
0 2 * * * /usr/bin/node /var/www/hashguard/dist/scripts/backup.js

# Weekly backup cleanup
0 3 * * 0 /usr/bin/node /var/www/hashguard/dist/scripts/cleanup-backups.js
```

### 2. Disaster Recovery
- **Checkpoints**: System state snapshots
- **Point-in-Time Recovery**: Database restore capabilities
- **Health Verification**: Post-recovery health checks

## Performance Optimization

### 1. Database Optimization
```sql
-- Create indexes for performance
CREATE INDEX CONCURRENTLY idx_lookup_history_hash_created 
ON lookup_history(hash, created_at DESC);

CREATE INDEX CONCURRENTLY idx_lookup_history_user_created 
ON lookup_history(user_id, created_at DESC) 
WHERE user_id IS NOT NULL;
```

### 2. Caching Strategy
- **Redis**: Multi-tier caching (L1: Memory, L2: Redis)
- **Application**: Intelligent cache invalidation
- **CDN**: Static asset caching via Nginx

### 3. Connection Pooling
```javascript
// In .env.production
DB_POOL_MIN=5
DB_POOL_MAX=20
DB_CONNECTION_TIMEOUT=30000
```

## Scaling and High Availability

### 1. Horizontal Scaling
```bash
# Scale with PM2
pm2 scale hashguard-api 4

# Load balancer configuration
upstream hashguard_backend {
    server 127.0.0.1:5000;
    server 127.0.0.1:5001;
    server 127.0.0.1:5002;
    server 127.0.0.1:5003;
}
```

### 2. Database Replication
```sql
-- Set up read replica for analytics
-- This would be done at the PostgreSQL level
```

## Maintenance

### 1. Regular Tasks
- **Log Rotation**: Automated via logrotate
- **Backup Verification**: Weekly backup integrity checks
- **Security Updates**: Monthly OS and dependency updates
- **Performance Monitoring**: Daily metric review

### 2. Troubleshooting
```bash
# Check application status
pm2 status
pm2 logs hashguard-api

# Check system resources
htop
df -h
free -h

# Check database connections
sudo -u postgres psql -c "SELECT count(*) FROM pg_stat_activity;"

# Check Redis
redis-cli ping
redis-cli info memory
```

## API Documentation
Once deployed, API documentation is available at:
- **Swagger UI**: `https://hashguard.cyberedt.com/api-docs`
- **OpenAPI Spec**: `https://hashguard.cyberedt.com/api-docs.json`

## Support and Monitoring
- **Health Endpoint**: `/api/health`
- **Metrics**: `/api/monitoring/metrics`
- **Logs**: Check `/var/www/hashguard/logs/`
- **Alerts**: Configure via monitoring system

## Compliance
- **GDPR**: Data protection and privacy
- **SOC 2**: Security controls and monitoring
- **ISO 27001**: Information security management

This deployment guide ensures enterprise-grade security, monitoring, and scalability for HashGuard Sentinel in production environments.
