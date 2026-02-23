# VillanyPro - Telepítési Útmutató VPS-re

## Rendszerkövetelmények

- **OS**: Ubuntu 20.04/22.04 LTS vagy Debian 11+
- **RAM**: Minimum 2GB (ajánlott 4GB)
- **CPU**: 2 vCPU
- **Tárhely**: Minimum 20GB SSD
- **Node.js**: 18.x vagy újabb
- **Python**: 3.10 vagy újabb
- **MongoDB**: 6.0 vagy újabb

---

## 1. Szerver Előkészítése

```bash
# Rendszer frissítése
sudo apt update && sudo apt upgrade -y

# Szükséges csomagok telepítése
sudo apt install -y curl wget git build-essential software-properties-common
```

---

## 2. Node.js Telepítése

```bash
# Node.js 18.x repository hozzáadása
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -

# Node.js telepítése
sudo apt install -y nodejs

# Yarn telepítése
sudo npm install -g yarn

# Ellenőrzés
node --version
yarn --version
```

---

## 3. Python Telepítése

```bash
# Python 3.10+ telepítése
sudo apt install -y python3 python3-pip python3-venv

# Ellenőrzés
python3 --version
pip3 --version
```

---

## 4. MongoDB Telepítése

```bash
# MongoDB GPG kulcs importálása
curl -fsSL https://pgp.mongodb.com/server-6.0.asc | sudo gpg -o /usr/share/keyrings/mongodb-server-6.0.gpg --dearmor

# Repository hozzáadása (Ubuntu 22.04)
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-6.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list

# Telepítés
sudo apt update
sudo apt install -y mongodb-org

# MongoDB indítása és engedélyezése
sudo systemctl start mongod
sudo systemctl enable mongod

# Ellenőrzés
sudo systemctl status mongod
```

---

## 5. Alkalmazás Letöltése

```bash
# Alkalmazás könyvtár létrehozása
sudo mkdir -p /var/www/villanypro
sudo chown $USER:$USER /var/www/villanypro
cd /var/www/villanypro

# Ha Git repository-ból töltöd le:
# git clone <repository-url> .

# VAGY manuálisan másold fel a fájlokat SCP-vel:
# scp -r /app/* user@your-server:/var/www/villanypro/
```

---

## 6. Backend Beállítása

```bash
cd /var/www/villanypro/backend

# Python virtuális környezet létrehozása
python3 -m venv venv
source venv/bin/activate

# Függőségek telepítése
pip install --upgrade pip
pip install -r requirements.txt

# Emergent integrations telepítése (AI funkcióhoz)
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/

# .env fájl létrehozása
cat > .env << 'EOF'
MONGO_URL="mongodb://localhost:27017"
DB_NAME="villanypro"
CORS_ORIGINS="https://yourdomain.com,http://localhost:3000"
JWT_SECRET="CSERELD_KI_EGY_BIZTONSAGOS_KULCSRA_MIN_32_KARAKTER"
JWT_ALGORITHM="HS256"
JWT_EXPIRATION_HOURS=24
EMERGENT_LLM_KEY="sk-emergent-XXXXXXXXXXXXXXXX"
EOF

# FONTOS: Szerkeszd a .env fájlt és állítsd be:
# - CORS_ORIGINS: A frontend URL-je
# - JWT_SECRET: Egyedi, biztonságos kulcs (generálj egyet: openssl rand -hex 32)
# - EMERGENT_LLM_KEY: AI funkcióhoz szükséges kulcs
nano .env
```

---

## 7. Frontend Beállítása

```bash
cd /var/www/villanypro/frontend

# Függőségek telepítése
yarn install

# .env fájl létrehozása
cat > .env << 'EOF'
REACT_APP_BACKEND_URL=https://api.yourdomain.com
EOF

# FONTOS: Állítsd be a backend URL-t
nano .env

# Production build készítése
yarn build
```

---

## 8. Nginx Telepítése és Beállítása

```bash
# Nginx telepítése
sudo apt install -y nginx

# Nginx konfiguráció létrehozása
sudo nano /etc/nginx/sites-available/villanypro
```

**Nginx konfiguráció tartalma:**

```nginx
# Frontend (React)
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    
    root /var/www/villanypro/frontend/build;
    index index.html;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    location /api {
        proxy_pass http://127.0.0.1:8001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Konfiguráció engedélyezése
sudo ln -s /etc/nginx/sites-available/villanypro /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default

# Nginx konfiguráció tesztelése
sudo nginx -t

# Nginx újraindítása
sudo systemctl restart nginx
sudo systemctl enable nginx
```

---

## 9. Backend Szolgáltatás Létrehozása (Systemd)

```bash
# Systemd service fájl létrehozása
sudo nano /etc/systemd/system/villanypro-backend.service
```

**Service fájl tartalma:**

```ini
[Unit]
Description=VillanyPro Backend API
After=network.target mongod.service

[Service]
User=www-data
Group=www-data
WorkingDirectory=/var/www/villanypro/backend
Environment="PATH=/var/www/villanypro/backend/venv/bin"
ExecStart=/var/www/villanypro/backend/venv/bin/uvicorn server:app --host 127.0.0.1 --port 8001
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
# Jogosultságok beállítása
sudo chown -R www-data:www-data /var/www/villanypro

# Service engedélyezése és indítása
sudo systemctl daemon-reload
sudo systemctl start villanypro-backend
sudo systemctl enable villanypro-backend

# Állapot ellenőrzése
sudo systemctl status villanypro-backend
```

---

## 10. SSL Tanúsítvány (Let's Encrypt)

```bash
# Certbot telepítése
sudo apt install -y certbot python3-certbot-nginx

# SSL tanúsítvány beszerzése
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Automatikus megújítás tesztelése
sudo certbot renew --dry-run
```

---

## 11. Tűzfal Beállítása

```bash
# UFW engedélyezése
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable

# Állapot ellenőrzése
sudo ufw status
```

---

## 12. Ellenőrzés

```bash
# Backend állapot
sudo systemctl status villanypro-backend

# Nginx állapot
sudo systemctl status nginx

# MongoDB állapot
sudo systemctl status mongod

# Backend log megtekintése
sudo journalctl -u villanypro-backend -f

# API teszt
curl http://localhost:8001/api/
```

---

## Hasznos Parancsok

```bash
# Backend újraindítása
sudo systemctl restart villanypro-backend

# Nginx újraindítása
sudo systemctl restart nginx

# Backend logok
sudo journalctl -u villanypro-backend -n 100

# MongoDB shell
mongosh

# Frontend újraépítése
cd /var/www/villanypro/frontend && yarn build
```

---

## Hibaelhárítás

### Backend nem indul
```bash
# Ellenőrizd a logokat
sudo journalctl -u villanypro-backend -n 50

# Manuális indítás teszteléshez
cd /var/www/villanypro/backend
source venv/bin/activate
uvicorn server:app --host 127.0.0.1 --port 8001
```

### MongoDB kapcsolódási hiba
```bash
# MongoDB státusz
sudo systemctl status mongod

# MongoDB újraindítása
sudo systemctl restart mongod
```

### 502 Bad Gateway
```bash
# Ellenőrizd, hogy a backend fut-e
sudo systemctl status villanypro-backend

# Ellenőrizd az Nginx konfigurációt
sudo nginx -t
```

---

## Biztonsági Javaslatok

1. **Változtasd meg a JWT_SECRET-et** - Használj erős, egyedi kulcsot
2. **Korlátozd a MongoDB hozzáférést** - Csak localhost-ról legyen elérhető
3. **Rendszeres biztonsági mentés** - MongoDB adatbázisról
4. **Frissítések** - Rendszeresen frissítsd a csomagokat
5. **Fail2ban** - Telepítsd a brute-force támadások ellen

```bash
# Fail2ban telepítése
sudo apt install -y fail2ban
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

---

## Támogatás

Ha kérdésed van a telepítéssel kapcsolatban, ellenőrizd:
1. A logfájlokat (`journalctl`)
2. Az Nginx error logot (`/var/log/nginx/error.log`)
3. A MongoDB logot (`/var/log/mongodb/mongod.log`)
