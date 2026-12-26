/* ==========================================================================
   FarmGate Market — supabase-config.js
   Your Supabase project's address and public key. Supabase Auth checks
   passwords, sends confirmation and reset emails, and runs
   "Continue with Google" for the whole site.

   Set-up (full steps with screenshots-free instructions: README.md → Supabase):
   1. https://supabase.com/dashboard → New project
   2. Project Settings → API Keys: copy the Project URL and the
      "publishable" key (or the legacy "anon public" key) below
   3. Authentication → URL Configuration: set the Site URL and add your
      pages to Redirect URLs, e.g.
        http://127.0.0.1:5500/**   and   https://YOUR-SITE/**
   4. Authentication → Sign In / Providers → Google: switch it on and paste
      the Client ID and secret from Google Cloud (README explains)
   5. SQL Editor → run supabase/setup.sql (lets members delete their account)

   The publishable key is meant to be public and is safe to publish: Supabase
   protects accounts on its servers. Never put the secret / service_role key
   here. While url is still "YOUR_SUPABASE_URL" the site keeps the accounts
   saved in this browser, and the Google button explains it isn't set up.
   ========================================================================== */

"use strict";


const SUPABASE_URL = "https://biqjywfsrkaqbcvyyhgs.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_1fTochUG7syowxkmgQxBmQ_jbsy_n7L";
