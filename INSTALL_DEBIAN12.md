# VillanyPro - Telepítési Útmutató
## Debian 12 Bookworm

**A te környezeted:**
- ✅ Debian 12 Bookworm
- ✅ Node.js 20.20.0
- ✅ Python 3.11.2
- ✅ Nginx 1.22.1
- ❌ MongoDB (telepíteni kell)

---

## 1. MongoDB Telepítése Debian 12-re

```bash
# Szükséges csomagok
sudo apt update
sudo apt install -y gnupg curl

# MongoDB GPG kulcs importálása
curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | sudo gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor

# MongoDB repository hozzáadása Debian 12-höz (Bookworm)
echo "deb [ signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] http://repo.mongodb.org/apt/debian bookworm/mongodb-org/7.0 main" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list

# Telepítés
sudo apt update
sudo apt install -y mongodb-org

# MongoDB indítása és engedélyezése
sudo systemctl start mongod
sudo systemctl enable mongod

# Ellenőrzés - várj "active (running)" státuszt
sudo systemctl status mongod
```

---

## 2. Yarn Telepítése (ha nincs)

```bash
# Yarn telepítése npm-mel
sudo npm install -g yarn

# Ellenőrzés
yarn --version
```

---

## 3. Alkalmazás Feltöltése

```bash
# Könyvtár létrehozása
sudo mkdir -p /var/www/villanypro
sudo chown $USER:$USER /var/www/villanypro

# Fájlok feltöltése a saját gépedről (futtasd a SAJÁT gépeden):
# scp -r ./backend ./frontend user@SZERVER_IP:/var/www/villanypro/
```

---

## 4. Backend Beállítása

```bash
cd /var/www/villanypro/backend

# Python virtuális környezet
python3 -m venv venv
source venv/bin/activate

# Függőségek telepítése
pip install --upgrade pip
pip install -r requirements.txt

# Emergent integrations (AI funkcióhoz)
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/

# .env fájl létrehozása
cat > .env << 'EOF'
MONGO_URL="mongodb://localhost:27017"
DB_NAME="villanypro"
CORS_ORIGINS="https://DOMAIN.hu,http://localhost:3000"
JWT_SECRET="CSERELD_LE_EGYEDI_KULCSRA"
JWT_ALGORITHM="HS256"
JWT_EXPIRATION_HOURS=24
EMERGENT_LLM_KEY="sk-emergent-XXXXXXXX"
EOF

# Generálj egyedi JWT kulcsot:
openssl rand -hex 32

# Szerkeszd a .env fájlt a saját adataiddal:
nano .env
```

---

## 5. Frontend Beállítása

```bash
cd /var/www/villanypro/frontend

# Függőségek telepítése
yarn install

# .env fájl létrehozása
echo "REACT_APP_BACKEND_URL=https://DOMAIN.hu" > .env

# Szerkeszd a domain nevedet:
nano .env

# Production build
yarn build
```

---

## 6. Nginx Konfiguráció

```bash
# Konfiguráció létrehozása
sudo nano /etc/nginx/sites-available/villanypro
```

**Másold be ezt (DOMAIN.hu helyett a saját domained):**

```nginx
server {
    listen 80;
    server_name DOMAIN.hu www.DOMAIN.hu;
    
    # Frontend
    root /var/www/villanypro/frontend/build;
    index index.html;
    
    # React routing
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # Backend API proxy
    location /api {
        proxy_pass http://127.0.0.1:8001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

```bash
# Engedélyezés és default törlése
sudo ln -s /etc/nginx/sites-available/villanypro /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Teszt és újraindítás
sudo nginx -t
sudo systemctl restart nginx
```

---

## 7. Backend Service (Systemd)

```bash
# Service fájl létrehozása
sudo nano /etc/systemd/system/villanypro.service
```

**Másold be:**

```ini
[Unit]
Description=VillanyPro Backend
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
# Jogosultságok
sudo chown -R www-data:www-data /var/www/villanypro

# Service indítása
sudo systemctl daemon-reload
sudo systemctl start villanypro
sudo systemctl enable villanypro

# Ellenőrzés
sudo systemctl status villanypro
```

---

## 8. SSL Tanúsítvány (Let's Encrypt)

```bash
# Certbot telepítése
sudo apt install -y certbot python3-certbot-nginx

# SSL tanúsítvány (domain neved kell)
sudo certbot --nginx -d DOMAIN.hu -d www.DOMAIN.hu

# Automatikus megújítás tesztelése
sudo certbot renew --dry-run
```

---

## 9. Tűzfal (opcionális, de ajánlott)

```bash
sudo apt install -y ufw
sudo ufw allow ssh
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

---

## Ellenőrzés

```bash
# Minden szolgáltatás fut?
sudo systemctl status mongod
sudo systemctl status villanypro
sudo systemctl status nginx

# API teszt
curl http://localhost:8001/api/dashboard/stats

# Ha hiba van, nézd a logokat:
sudo journalctl -u villanypro -n 50
```

---

## Gyors Parancsok

```bash
# Backend újraindítása
sudo systemctl restart villanypro

# Backend logok figyelése
sudo journalctl -u villanypro -f

# Nginx újraindítása
sudo systemctl restart nginx

# Frontend újraépítése (ha változtatsz)
cd /var/www/villanypro/frontend && yarn build
```

---

## Hibaelhárítás

**502 Bad Gateway:**
```bash
sudo systemctl status villanypro
sudo journalctl -u villanypro -n 30
```

**MongoDB nem kapcsolódik:**
```bash
sudo systemctl status mongod
sudo systemctl restart mongod
```

**Permission denied:**
```bash
sudo chown -R www-data:www-data /var/www/villanypro
```
