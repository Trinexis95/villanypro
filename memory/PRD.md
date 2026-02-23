# VillanyPro - Villanyszerelő Cégirányítási Rendszer

## Eredeti Követelmény
Villanyszerelő vállalkozásnak cégirányítási rendszer készítése a következő funkciókkal:
- Munkák/projektek kezelése
- Ügyfélkezelés
- Időpont foglalás/naptár
- Számlázás és ajánlatkészítés
- Raktárkészlet kezelés
- Dolgozók kezelése és munkaidő nyilvántartás
- AI integráció (automatikus ajánlat generálás)
- JWT alapú bejelentkezés
- Szerepkörök: Admin + dolgozók + ügyfelek
- Sötét téma

## Felhasználói Szerepkörök (Personas)
1. **Adminisztrátor** - Teljes hozzáférés minden funkcióhoz
2. **Dolgozó (Villanyszerelő)** - Munkák, ügyfelek, ajánlatok, számlák, raktár, munkaidő kezelés
3. **Ügyfél** - Saját munkák, ajánlatok és számlák megtekintése

## Technológiai Stack
- **Frontend**: React.js + Tailwind CSS + Shadcn UI
- **Backend**: Python FastAPI
- **Adatbázis**: MongoDB
- **AI**: OpenAI GPT-4o (Emergent LLM Key)
- **Autentikáció**: JWT

## Implementált Funkciók (2026-02-23)

### Autentikáció
- ✅ JWT alapú regisztráció és bejelentkezés
- ✅ Szerepkör alapú hozzáférés-szabályozás
- ✅ Token kezelés és session perzisztencia

### Dashboard
- ✅ KPI statisztikák (összes munka, folyamatban, bevétel, stb.)
- ✅ Havi bevétel grafikon (admin)
- ✅ Legutóbbi munkák lista
- ✅ Ügyfél dashboard (korlátozott nézet)

### Munkák Kezelése
- ✅ CRUD műveletek
- ✅ Státusz kezelés (függőben, ütemezve, folyamatban, befejezve, törölve)
- ✅ Prioritás beállítás
- ✅ Dolgozó hozzárendelés
- ✅ Ütemezés dátum/időpont

### Ügyfélkezelés
- ✅ CRUD műveletek
- ✅ Keresés és szűrés
- ✅ Címek és elérhetőségek kezelése

### Ajánlatok
- ✅ CRUD műveletek
- ✅ **AI ajánlat generálás (GPT-4o)** - Magyar nyelvű, részletes anyaglistával
- ✅ Tételek kezelése (anyagok, munkadíj)
- ✅ Státusz követés (piszkozat, elküldve, elfogadva, elutasítva)

### Számlázás
- ✅ Számla létrehozás ajánlatból
- ✅ Automatikus számla számozás
- ✅ Fizetési státusz kezelés
- ✅ Tételek kezelése

### Raktárkezelés
- ✅ CRUD műveletek
- ✅ Kategóriák (kábelek, kapcsolók, világítás, stb.)
- ✅ Alacsony készlet figyelmeztetés
- ✅ Készletérték számítás

### Dolgozók Kezelése
- ✅ Dolgozók felvétele és törlése
- ✅ Csak admin jogosultsággal

### Munkaidő Nyilvántartás
- ✅ Munkaidő rögzítése munkához rendelve
- ✅ Heti és összes óra statisztika
- ✅ Megjegyzések hozzáadása

### Naptár
- ✅ Havi nézet
- ✅ Ütemezett munkák megjelenítése
- ✅ Napi események részletei

## UI/UX Design
- **Téma**: E1 Industrial - Sötét téma
- **Színek**: #09090B háttér, #EAB308 sárga akcentek
- **Betűtípusok**: Barlow Condensed (fejlécek), Inter (szöveg), JetBrains Mono (adatok)
- **Nyelv**: Magyar

## API Végpontok
- `/api/auth/*` - Autentikáció
- `/api/customers/*` - Ügyfelek
- `/api/jobs/*` - Munkák
- `/api/quotes/*` - Ajánlatok
- `/api/quotes/generate-ai` - AI ajánlat generálás
- `/api/invoices/*` - Számlák
- `/api/inventory/*` - Raktár
- `/api/workers/*` - Dolgozók
- `/api/time-entries/*` - Munkaidő
- `/api/calendar/*` - Naptár események
- `/api/dashboard/*` - Dashboard statisztikák

## Következő Fejlesztési Lehetőségek (P1)
1. PDF számla és ajánlat exportálás
2. Email értesítések (új munka, számla emlékeztető)
3. Mobilbarát PWA verzió
4. Ügyfél portál bővítése (online foglalás)
5. Riportok és statisztikák exportálása
6. Integráció NAV Online Számla rendszerrel

## Telepítési Információk
- A rendszer letölthető és telepíthető saját VPS-re
- Szükséges: Node.js, Python 3.10+, MongoDB
- Backend: FastAPI (uvicorn)
- Frontend: React (yarn start/build)
