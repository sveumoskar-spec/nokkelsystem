# Cetho Nøkkelregister - Oppsettguide

## Steg 1: Supabase-prosjekt

1. Gå til [app.supabase.com](https://app.supabase.com) og opprett en gratis konto
2. Klikk **New project**, gi det navn "cetho-nokkelregister"
3. Velg en region nær deg (f.eks. Frankfurt)
4. Gå til **SQL Editor** og lim inn hele innholdet fra `supabase_setup.sql` - kjør det
5. Gå til **Project Settings > API**
   - Kopier **Project URL** (ser ut som `https://xxxx.supabase.co`)
   - Kopier **anon public** nøkkelen

## Steg 2: Miljøvariabler

Opprett filen `.env` i prosjektmappen (samme mappe som `package.json`):

```
VITE_SUPABASE_URL=https://din-prosjekt-id.supabase.co
VITE_SUPABASE_ANON_KEY=din-anon-nøkkel-her
```

## Steg 3: Legg til brukere

1. I Supabase, gå til **Authentication > Users**
2. Klikk **Invite user** og legg til e-postadressene til de ansatte
3. De får en e-post med lenke for å sette passord

## Steg 4: Kjør lokalt

```bash
npm run dev
```
Åpne [http://localhost:5173](http://localhost:5173)

## Steg 5: Deploy til Vercel (valgfritt)

1. Opprett en gratis konto på [vercel.com](https://vercel.com)
2. Installer Vercel CLI: `npm install -g vercel`
3. Kjør `vercel` i prosjektmappen og følg instruksjonene
4. Legg til miljøvariablene i Vercel-dashboardet under **Settings > Environment Variables**

---

## Filstruktur

```
src/
  pages/
    DashboardPage.jsx   - Oversikt og varsler
    KeysPage.jsx        - Nøkkeloversikt med søk/filter
    PropertiesPage.jsx  - Eiendommsoversikt
    LoanPage.jsx        - Utlånsskjema med signatur
    ReturnPage.jsx      - Innleveringsskjema
    LogPage.jsx         - Full utlånslogg
  components/
    Layout.jsx          - Sidebar og navigasjon
  supabase.js           - Supabase-klient
supabase_setup.sql      - Database-oppsett (kjøres én gang i Supabase)
```
