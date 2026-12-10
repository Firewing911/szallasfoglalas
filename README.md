# Szállásfoglalás API

Szállásfoglaló REST API utazóknak és a szálláskínálatot kezelő adminisztrátoroknak.

## Indítás

1. Függőségek telepítése:

   ```bash
   npm install
   ```

2. Környezeti változók: a `.env.example` fájlt másold `.env` néven, és töltsd ki.

   ```bash
   cp .env.example .env
   ```

3. Az adatbázis és a Redis indítása:

   ```bash
   docker compose up -d --wait
   ```

4. Az alkalmazás indítása:

   ```bash
   npm run dev      # fejlesztés, fájlfigyeléssel
   npm start        # lefordítja, majd elindítja a dist/server.js fájlt
   ```
Az API a `http://localhost:3000/api/v1` címen érhető el.
