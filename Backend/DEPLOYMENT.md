# 🚀 INAI News - AWS Production Deployment Guide

## ✅ Pre-Deployment Checklist

### 1. Environment Setup
- [ ] Copy `.env.example` to `.env`
- [ ] Update all placeholders with production values
- [ ] Set `ENVIRONMENT=production`
- [ ] Update `CORS_ORIGINS` with your production domain

### 2. Production Configuration

#### Update `.env` file:
```bash
# Production CORS
CORS_ORIGINS=https://yourproductiondomain.com,https://www.yourproductiondomain.com

# Environment
ENVIRONMENT=production
LOG_LEVEL=WARNING

# Background Processes (START WITH CONSERVATIVE SETTINGS)
ENABLE_NEWS_FETCH=true
ENABLE_VIDEO_FETCH=false  # Enable after testing
ENABLE_VIDEO_VALIDATION=false  # Enable later

# Security
SECURE_COOKIES=true
```

### 3. AWS Configuration

#### Option 1: EC2 Deployment

**Step 1: Launch EC2 Instance**
```bash
# Recommended: Ubuntu 22.04 LTS
# Instance Type: t3.medium (2 vCPU, 4GB RAM)
# Storage: 30GB SSD
```

**Step 2: Install Dependencies**
```bash
# SSH into EC2
ssh -i your-key.pem ubuntu@your-ec2-ip

# Update system
sudo apt update && sudo apt upgrade -y

# Install Python 3.11
sudo apt install python3.11 python3.11-venv python3-pip -y

# Install system dependencies
sudo apt install build-essential libssl-dev libffi-dev -y
```

**Step 3: Setup Application**
```bash
# Clone repository
git clone https://github.com/yourusername/INAI_NEWS.git
cd INAI_NEWS/Backend

# Create virtual environment
python3.11 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Setup environment
cp .env.example .env
nano .env  # Update with production values
```

**Step 4: Install Nginx (Reverse Proxy)**
```bash
sudo apt install nginx -y

# Create Nginx configuration
sudo nano /etc/nginx/sites-available/inainews
```

**Nginx Config:**
```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # WebSocket support
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/inainews /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

**Step 5: Install SSL Certificate (Let's Encrypt)**
```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

**Step 6: Setup Systemd Service**
```bash
sudo nano /etc/systemd/system/inainews.service
```

**Service Config:**
```ini
[Unit]
Description=INAI News API
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/home/ubuntu/INAI_NEWS/Backend
Environment="PATH=/home/ubuntu/INAI_NEWS/Backend/venv/bin"
ExecStart=/home/ubuntu/INAI_NEWS/Backend/venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000 --workers 2
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

```bash
# Start service
sudo systemctl daemon-reload
sudo systemctl enable inainews
sudo systemctl start inainews
sudo systemctl status inainews
```

#### Option 2: AWS Elastic Beanstalk

**Step 1: Install EB CLI**
```bash
pip install awsebcli
```

**Step 2: Initialize EB**
```bash
cd INAI_NEWS/Backend
eb init -p python-3.11 inainews-api --region us-east-1
```

**Step 3: Create `.ebextensions/python.config`**
```yaml
option_settings:
  aws:elasticbeanstalk:container:python:
    WSGIPath: main:app
  aws:elasticbeanstalk:application:environment:
    PYTHONPATH: "/var/app/current:$PYTHONPATH"
```

**Step 4: Deploy**
```bash
eb create inainews-prod-env
eb deploy
```

### 4. Post-Deployment Testing

**Step 1: Run Production Check**
```bash
# Update BASE_URL in production_check.py to your production URL
python production_check.py
```

**Step 2: Manual Testing**
- [ ] Test Google Login
- [ ] Test News Fetching
- [ ] Test Audio TTS
- [ ] Test Notifications
- [ ] Test Comments
- [ ] Monitor server logs

**Step 3: Enable Video Fetch (After 24 hours)**
```bash
# Update .env
ENABLE_VIDEO_FETCH=true

# Restart service
sudo systemctl restart inainews  # EC2
# OR
eb deploy  # Elastic Beanstalk
```

**Step 4: Monitor Performance**
```bash
# Check logs
sudo journalctl -u inainews -f  # EC2
eb logs  # Elastic Beanstalk

# Monitor resource usage
htop
```

### 5. Database Migration (if needed)

**Export from Development:**
```bash
mongodump --uri="mongodb+srv://user:pass@dev-cluster.mongodb.net/dev_db" --out=./dump
```

**Import to Production:**
```bash
mongorestore --uri="mongodb+srv://user:pass@prod-cluster.mongodb.net/prod_db" --dir=./dump/dev_db
```

### 6. Frontend Deployment

**Update Frontend `.env`:**
```env
VITE_API_BASE_URL=https://api.your-domain.com
VITE_VIDEO_API_BASE_URL=https://api.your-domain.com
VITE_CHATBOT_API_BASE_URL=https://api.your-domain.com
```

**Build and Deploy:**
```bash
cd ../Frontend
npm run build

# Deploy to Netlify/Vercel/S3+CloudFront
# Follow platform-specific instructions
```

### 7. Monitoring & Maintenance

**Setup CloudWatch Alarms (AWS):**
- CPU Utilization > 80%
- Memory Utilization > 90%
- HTTP 5xx Errors > 10/min
- Response Time > 2 seconds

**Regular Maintenance:**
- [ ] Weekly: Check logs for errors
- [ ] Weekly: Monitor disk usage
- [ ] Monthly: Update dependencies
- [ ] Monthly: Review performance metrics

### 8. Rollback Plan

**If deployment fails:**
```bash
# EC2
cd INAI_NEWS/Backend
git checkout previous-stable-tag
source venv/bin/activate
sudo systemctl restart inainews

# Elastic Beanstalk
eb deploy previous-version
```

### 9. Security Checklist

- [ ] Firewall configured (only ports 80, 443, 22)
- [ ] SSH key-based authentication only
- [ ] Environment variables not in git
- [ ] MongoDB IP whitelist configured
- [ ] SSL certificate installed and auto-renewing
- [ ] CORS limited to production domain
- [ ] Rate limiting enabled

### 10. Performance Optimization

**Optional (if needed):**
- [ ] Enable Redis for caching
- [ ] Setup CDN for static files
- [ ] Configure database indexes
- [ ] Enable gzip compression in Nginx
- [ ] Setup load balancer (for high traffic)

## 🎯 Quick Commands Reference

```bash
# Check service status
sudo systemctl status inainews

# View logs
sudo journalctl -u inainews -f

# Restart service
sudo systemctl restart inainews

# Check Nginx status
sudo systemctl status nginx

# Test Nginx config
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx

# Check SSL certificate
sudo certbot certificates

# Renew SSL (automatic via cron)
sudo certbot renew --dry-run
```

## 📞 Support

If you encounter issues:
1. Check logs: `sudo journalctl -u inainews -f`
2. Run production check: `python production_check.py`
3. Review this guide's troubleshooting section
4. Check MongoDB connection
5. Verify environment variables

## ✅ Success Criteria

Your deployment is successful when:
- [ ] All production_check.py tests pass
- [ ] Frontend can login and fetch news
- [ ] Audio TTS generates speech
- [ ] No errors in logs for 1 hour
- [ ] Response times < 500ms
- [ ] News fetch runs every 10 minutes
