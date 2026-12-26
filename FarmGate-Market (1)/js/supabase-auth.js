/* ==========================================================================
   FarmGate Market — supabase-auth.js
   Supabase Auth for the whole site: email + password and Google.
   1. Status: is Supabase set up, and can this page use it?
   2. Loading supabase-js (only when it is first needed) and where the
      session is kept: this device ("Keep me logged in") or this tab only
   3. Log in, Google, create account, verification and reset emails, the
      link in those emails, log out, and the session after coming back from
      Google or an email link
   4. The member's FarmGate profile, saved on their Supabase account so it
      follows them to other devices
   5. Account security: change password, delete account
   6. Friendly error messages
   Supabase proves who someone is. Their FarmGate profile (role, hub, farm
   or stall) is linked to their Supabase user id in account.js.
   Depends on: supabase-config.js
   ========================================================================== */

"use strict";

const FarmGateAuth = (function () {
  const SDK_VERSION = "2.120.1";
  const SDK_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@" + SDK_VERSION + "/+esm";
  const STORAGE_KEY = "fg-supabase-auth";
  const REMEMBER_KEY = "fg-auth-remember";
  const BAD_LOGIN = ["invalid_credentials", "invalid_grant", "user_not_found"];
  const OFFLINE = ["sdk-load-failed", "timeout", "network"];
  let loading = null;
  let recovery = false;       // came back from a "reset your password" email
  let googleEnabled = null;   // from the project's public settings

  function noop() { /* nothing to do */ }

  function makeError(code, message) {
    const error = new Error(message || code);
    error.code = code;
    return error;
  }

  /** Reject if a promise takes longer than `ms` (so the page never hangs). */
  function withTimeout(promise, ms) {
    return Promise.race([promise, new Promise(function (resolve, reject) {
      setTimeout(function () { reject(makeError("timeout")); }, ms);
    })]);
  }

  /** supabase-js answers { data, error } instead of throwing: turn errors into rejections. */
  function unwrap(result) {
    if (result && result.error) throw normalise(result.error);
    return result ? result.data : null;
  }

  /** Give every error a `code` this file understands. */
  function normalise(error) {
    if (!error) return makeError("unknown");
    const message = String(error.message || "");
    if (!error.code || error.code === "unexpected_failure") {
      if (error.name === "AuthRetryableFetchError" || error.status === 0 || /failed to fetch|networkerror|load failed/i.test(message)) error.code = "network";
      else if (/invalid login credentials/i.test(message)) error.code = "invalid_credentials";
      else if (/email not confirmed/i.test(message)) error.code = "email_not_confirmed";
      else if (/already registered|already exists/i.test(message)) error.code = "user_already_exists";
      else if (/invalid api key|no api key/i.test(message)) error.code = "invalid_api_key";
      else if (!error.code) error.code = "unknown";
    }
    return error;
  }

  /* 1. STATUS ------------------------------------------------------------ */

  /**
   * The project address and key from js/supabase-config.js. Both styles work:
   *   const SUPABASE_CONFIG = { url: "…", publishableKey: "…" };
   *   const SUPABASE_URL = "…";  const SUPABASE_ANON_KEY = "…";
   */
  function config() {
    const c = typeof SUPABASE_CONFIG === "object" && SUPABASE_CONFIG ? SUPABASE_CONFIG : {};
    const url = c.url || (typeof SUPABASE_URL === "string" ? SUPABASE_URL : "");
    const key = c.publishableKey || c.anonKey ||
      (typeof SUPABASE_PUBLISHABLE_KEY === "string" ? SUPABASE_PUBLISHABLE_KEY : typeof SUPABASE_ANON_KEY === "string" ? SUPABASE_ANON_KEY : "");
    return { url: String(url).trim().replace(/\/+$/, ""), key: String(key).trim() };
  }

  function isConfigured() {
    const c = config();
    return /^https:\/\/\S+$/.test(c.url) && c.key.length > 20 && !/^YOUR_/.test(c.key);
  }

  /** null when this page can use Supabase, otherwise the reason it can't. */
  function unavailableReason() {
    if (!isConfigured()) return "not-configured";
    if (!/^https?:$/.test(location.protocol)) return "file-page";
    return null;
  }

  function isAvailable() {
    return unavailableReason() === null;
  }

  /* 2. SDK AND SESSION STORAGE ------------------------------------------- */

  function remembers() {
    try { return localStorage.getItem(REMEMBER_KEY) !== "0"; } catch (e) { return true; }
  }

  /** Keep the next session on this device (true) or only in this tab (false). */
  function setRemember(on) {
    try { localStorage.setItem(REMEMBER_KEY, on ? "1" : "0"); } catch (e) { /* storage blocked */ }
  }

  // Supabase reads and writes its session through this, so "Keep me logged in"
  // decides between localStorage (stays) and sessionStorage (ends with the tab).
  const sessionStore = {
    getItem: function (key) {
      try {
        const inTab = sessionStorage.getItem(key);
        return inTab !== null ? inTab : localStorage.getItem(key);
      } catch (e) { return null; }
    },
    setItem: function (key, value) {
      try {
        const keep = remembers();
        (keep ? localStorage : sessionStorage).setItem(key, value);
        (keep ? sessionStorage : localStorage).removeItem(key);
      } catch (e) { /* storage blocked */ }
    },
    removeItem: function (key) {
      try {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      } catch (e) { /* storage blocked */ }
    }
  };

  /** Import supabase-js from the jsDelivr CDN once, then reuse the client. */
  function load() {
    if (!loading) {
      loading = import(SDK_URL).then(function (sdk) {
        const c = config();
        const client = sdk.createClient(c.url, c.key, {
          auth: {
            flowType: "pkce",          // secure code exchange after Google and email links
            storage: sessionStore,
            storageKey: STORAGE_KEY,
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true   // finish signing in when we come back with ?code=
          }
        });
        client.auth.onAuthStateChange(function (event) {
          if (event === "PASSWORD_RECOVERY") recovery = true;
        });
        return { client: client, url: c.url, key: c.key };
      }).catch(function (error) {
        loading = null; // try again next time (e.g. after going back online)
        throw error && error.code ? error : makeError("sdk-load-failed");
      });
    }
    return loading;
  }

  function ready() {
    const reason = unavailableReason();
    return reason ? Promise.reject(makeError(reason)) : load();
  }

  /** Start loading early (the log-in page does this). */
  function preload() {
    if (isAvailable()) load().catch(noop);
  }

  /** The parts of a Supabase user FarmGate needs. */
  function describe(user) {
    const meta = user.user_metadata || {};
    const app = user.app_metadata || {};
    const providers = Array.isArray(app.providers) ? app.providers : app.provider ? [app.provider] : [];
    return {
      uid: user.id,
      email: String(user.email || "").toLowerCase(),
      name: meta.full_name || meta.name || "",
      photo: meta.avatar_url || meta.picture || null,
      emailVerified: Boolean(user.email_confirmed_at),
      emailChecked: Boolean(meta.farmgate_email_checked),   // clicked our "Was this you?" email
      providers: providers,
      profile: meta.farmgate && meta.farmgate.role ? meta.farmgate : null
    };
  }

  /** Is "Continue with Google" switched on in the Supabase project? */
  function googleIsOn(sb) {
    if (googleEnabled !== null) return Promise.resolve(googleEnabled);
    return fetch(sb.url + "/auth/v1/settings", { headers: { apikey: sb.key } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (settings) {
        googleEnabled = settings && settings.external ? Boolean(settings.external.google) : true;
        return googleEnabled;
      })
      .catch(function () { return true; }); // can't tell: let Google answer
  }

  /* 3. SIGN IN / OUT ----------------------------------------------------- */

  /**
   * The signed-in user after the page has loaded, including after coming back
   * from Google or an email link. Resolves { user, recovery } or null.
   */
  function currentSession() {
    return ready().then(function (sb) {
      return sb.client.auth.getSession().then(unwrap).then(function (data) {
        // Supabase announces PASSWORD_RECOVERY just after start-up
        return new Promise(function (resolve) { setTimeout(resolve, 0); }).then(function () {
          return data && data.session ? { user: describe(data.session.user), recovery: recovery } : null;
        });
      });
    });
  }

  /** Go to Google's account chooser. The page leaves, then comes back to `returnTo`. */
  function signInWithGoogle(remember, returnTo) {
    return ready().then(function (sb) {
      return googleIsOn(sb).then(function (on) {
        if (!on) throw makeError("google_disabled");
        setRemember(remember);
        return sb.client.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: returnTo, queryParams: { prompt: "select_account" } }
        }).then(unwrap);
      });
    });
  }

  function signInWithEmail(email, password, remember) {
    return ready().then(function (sb) {
      setRemember(remember);
      return sb.client.auth.signInWithPassword({ email: email, password: password }).then(unwrap).then(function (data) {
        return describe(data.user);
      });
    });
  }

  /**
   * New email + password account. The FarmGate profile is saved on it too.
   * Resolves { user, confirmEmail } — confirmEmail is true when Supabase
   * wants the address confirmed before the first log-in.
   */
  function createAccount(email, password, name, profile, returnTo) {
    return ready().then(function (sb) {
      setRemember(true); // the email link may open in a new tab
      return sb.client.auth.signUp({
        email: email,
        password: password,
        // full_name and role are used by the welcome email (supabase/email-templates)
        options: { emailRedirectTo: returnTo, data: { full_name: name, role: profile && profile.role, farmgate: profile } }
      }).then(unwrap).then(function (data) {
        // With "Confirm email" on, an address that is already registered gets
        // a look-alike user with no identities instead of an error
        if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) throw makeError("user_already_exists");
        return { user: describe(data.user), confirmEmail: !data.session };
      });
    });
  }

  /**
   * The link in a FarmGate email (supabase/email-templates) carries a one-time
   * token_hash. Checking it here works on any device or browser, then signs
   * the member in. Resolves { user, recovery }.
   */
  function verifyEmailLink(tokenHash, type) {
    const kinds = ["email", "signup", "recovery", "invite", "magiclink", "email_change"];
    const kind = kinds.indexOf(type) !== -1 ? type : "email";
    return ready().then(function (sb) {
      setRemember(true);
      return sb.client.auth.verifyOtp({ token_hash: tokenHash, type: kind }).then(unwrap).then(function (data) {
        if (!data.user) throw makeError("otp_expired");
        if (kind === "recovery") recovery = true;
        return { user: describe(data.user), recovery: kind === "recovery" };
      });
    });
  }

  /**
   * "Was this you?" email after Continue with Google. The Google session is
   * signed out on this device first, then Supabase emails a one-time link
   * (its Magic Link email: supabase/email-templates/magic-link.html).
   * Clicking it signs the member in. Also used to send it again.
   */
  function sendVerifyLink(email, returnTo) {
    return signOut().then(ready).then(function (sb) {
      setRemember(true); // the link may open in a new tab
      return sb.client.auth.signInWithOtp({ email: email, options: { shouldCreateUser: false, emailRedirectTo: returnTo } }).then(unwrap);
    });
  }

  /** Remember on the account that this member clicked the "Was this you?" email. */
  function markEmailChecked() {
    return ready().then(function (sb) {
      return sb.client.auth.updateUser({ data: { farmgate_email_checked: new Date().toISOString() } }).then(unwrap);
    });
  }

  function resendConfirmation(email, returnTo) {
    return ready().then(function (sb) {
      return sb.client.auth.resend({ type: "signup", email: email, options: { emailRedirectTo: returnTo } }).then(unwrap);
    });
  }

  function sendPasswordReset(email, returnTo) {
    return ready().then(function (sb) {
      setRemember(true); // the email link may open in a new tab
      return sb.client.auth.resetPasswordForEmail(email, { redirectTo: returnTo }).then(unwrap);
    });
  }

  /** After a reset link: save the new password for the signed-in user. */
  function setNewPassword(password) {
    return ready().then(function (sb) {
      return sb.client.auth.updateUser({ password: password }).then(unwrap).then(function (data) {
        recovery = false;
        return describe(data.user);
      });
    });
  }

  /** Forget the session saved on this device (used when Supabase can't be reached). */
  function clearStoredSession() {
    [STORAGE_KEY, STORAGE_KEY + "-code-verifier", STORAGE_KEY + "-user"].forEach(sessionStore.removeItem);
  }

  /**
   * Sign out on this device. Always resolves within 4 seconds, and the saved
   * session is removed even if Supabase can't be reached.
   */
  function signOut() {
    if (!isAvailable()) return Promise.resolve();
    return withTimeout(load().then(function (sb) {
      return sb.client.auth.signOut({ scope: "local" }).then(function (result) {
        if (result && result.error) throw result.error;
      });
    }), 4000).catch(clearStoredSession);
  }

  /* 4. PROFILE ON THE ACCOUNT -------------------------------------------- */

  /** Save the FarmGate profile on the signed-in Supabase user (must be `uid`). */
  function saveProfile(uid, profile) {
    return ready().then(function (sb) {
      return sb.client.auth.getSession().then(unwrap).then(function (data) {
        if (!data.session || data.session.user.id !== uid) throw makeError("session_not_found");
        return sb.client.auth.updateUser({ data: { farmgate: profile, role: profile && profile.role } }).then(unwrap);
      });
    });
  }

  /* 5. ACCOUNT SECURITY -------------------------------------------------- */

  /**
   * Make sure the right person is at the keyboard before a sensitive change.
   * @param {object} who - { uid, email, password? } — without a password the
   *   current session must belong to `uid` (Google accounts).
   */
  function confirmIdentity(sb, who) {
    if (typeof who.password === "string") {
      return sb.client.auth.signInWithPassword({ email: who.email, password: who.password }).then(unwrap).then(function (data) {
        if (data.user.id !== who.uid) throw makeError("user_mismatch");
        return data.user;
      });
    }
    return sb.client.auth.getSession().then(unwrap).then(function (data) {
      const user = data.session ? data.session.user : null;
      if (!user) throw makeError("session_not_found");
      if (user.id !== who.uid) throw makeError("user_mismatch");
      return user;
    });
  }

  /** @param {object} who - { uid, email, password } (the current password) */
  function changePassword(who, newPassword) {
    return ready().then(function (sb) {
      return confirmIdentity(sb, who).then(function () {
        return sb.client.auth.updateUser({ password: newPassword }).then(unwrap);
      });
    });
  }

  /**
   * Delete the Supabase user with the delete_own_account() function from
   * supabase/setup.sql. If that hasn't been run yet, the FarmGate profile is
   * removed from the account instead. Resolves { signInRemoved }.
   */
  function deleteAccount(who) {
    return ready().then(function (sb) {
      return confirmIdentity(sb, who).then(function () {
        return sb.client.rpc("delete_own_account");
      }).then(function (result) {
        if (!result.error) return true;
        if (result.error.code === "PGRST202" || result.error.code === "42883") {
          if (window.console) console.warn("FarmGate: run supabase/setup.sql so members can delete their sign-in too.");
          return sb.client.auth.updateUser({ data: { farmgate: null } }).then(function () { return false; });
        }
        throw normalise(result.error);
      }).then(function (removed) {
        return sb.client.auth.signOut({ scope: "local" }).catch(noop).then(function () {
          return { signInRemoved: removed };
        });
      });
    });
  }

  /* 6. MESSAGES ---------------------------------------------------------- */

  const WRONG = "That email and password don't match an account. Check them and try again.";
  const MESSAGES = {
    invalid_credentials: WRONG,
    invalid_grant: WRONG,
    user_not_found: WRONG,
    email_not_confirmed: "Please confirm your email address first. Use the link we sent when you signed up.",
    user_already_exists: "An account with this email already exists. Log in instead.",
    email_exists: "An account with this email already exists. Log in instead.",
    email_address_invalid: "Enter a valid email, for example name@example.com.",
    weak_password: "Choose a stronger password: at least 8 characters, with a letter and a number.",
    same_password: "Choose a password that's different from your current one.",
    over_email_send_rate_limit: "We've sent several emails already. Wait a few minutes, then try again.",
    over_request_rate_limit: "Too many attempts. Wait a few minutes, then try again.",
    otp_disabled: "Email links aren't switched on yet. (Site owner: Supabase → Authentication → Sign In / Providers → Email.)",
    user_banned: "This account has been switched off. Contact the FarmGate team for help.",
    signup_disabled: "New accounts can't be created right now. Please try again later.",
    email_provider_disabled: "Email sign-in isn't switched on yet. (Site owner: Supabase → Authentication → Sign In / Providers → Email.)",
    google_disabled: "Google sign-in isn't switched on yet. (Site owner: Supabase → Authentication → Sign In / Providers → Google.)",
    otp_expired: "This email link has expired or was already used. Request a new one.",
    flow_state_expired: "This link has expired. Please try again.",
    flow_state_not_found: "Open the email link in the same browser you used to request it, or request a new one.",
    bad_code_verifier: "Open the email link in the same browser you used to request it, or request a new one.",
    session_not_found: "Your session has ended. Log in again, then retry.",
    refresh_token_not_found: "Your session has ended. Log in again, then retry.",
    reauthentication_needed: "For your security, log out, log in again and then retry.",
    user_mismatch: "That's a different account. Use the account you're signed in with.",
    invalid_api_key: "Sign-in isn't set up correctly. (Site owner: check the key in js/supabase-config.js.)",
    network: "We couldn't reach the sign-in service. Check your internet connection and try again.",
    "sdk-load-failed": "Secure sign-in didn't load. Check your internet connection and try again.",
    timeout: "Sign-in is taking too long. Check your internet connection and try again.",
    "not-configured": "Google sign-in is coming soon. For now, please use your email and password.",
    "file-page": "Google sign-in works when the site is opened from a web address (for example with Live Server), not from a file on your computer."
  };

  function codeOf(error) {
    return (error && error.code) || "";
  }

  function messageFor(error) {
    return MESSAGES[codeOf(error)] || "Something went wrong while signing you in. Please try again.";
  }

  /** Kept for the dashboard: Google sign-in is a page redirect, so nothing is "closed". */
  function isCancelled() {
    return false;
  }

  function isBadLogin(error) {
    return BAD_LOGIN.indexOf(codeOf(error)) !== -1;
  }

  function isOffline(error) {
    return OFFLINE.indexOf(codeOf(error)) !== -1;
  }

  // If a page isn't in the project's Redirect URLs, Supabase sends people to
  // the Site URL instead: finish signing in on the log-in page wherever they land.
  if (isAvailable() && !/login\.html$/.test(location.pathname)) {
    const query = new URLSearchParams(location.search);
    if (query.has("code") || query.has("token_hash") || query.has("error_description")) location.replace("login.html" + location.search);
  }

  if (!isConfigured() && /^https?:$/.test(location.protocol) && window.console) {
    console.info("FarmGate: Supabase isn't set up yet, so accounts are saved in this browser. Add your project's URL and publishable key to js/supabase-config.js.");
  }

  return {
    SDK_VERSION: SDK_VERSION,
    isConfigured: isConfigured,
    isAvailable: isAvailable,
    unavailableReason: unavailableReason,
    preload: preload,
    remembers: remembers,
    currentSession: currentSession,
    verifyEmailLink: verifyEmailLink,
    signInWithGoogle: signInWithGoogle,
    signInWithEmail: signInWithEmail,
    createAccount: createAccount,
    resendConfirmation: resendConfirmation,
    sendVerifyLink: sendVerifyLink,
    markEmailChecked: markEmailChecked,
    sendPasswordReset: sendPasswordReset,
    setNewPassword: setNewPassword,
    signOut: signOut,
    saveProfile: saveProfile,
    changePassword: changePassword,
    deleteAccount: deleteAccount,
    messageFor: messageFor,
    isCancelled: isCancelled,
    isBadLogin: isBadLogin,
    isOffline: isOffline
  };
})();
