// The person's private account, created automatically (no email or password).
// It lets the recall engine know what to watch for and where to send alerts.
//
// Uses Supabase's anonymous sign-in. In the Supabase dashboard this must be switched on:
// Authentication → Sign In / Providers → "Allow anonymous sign-ins".

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { SUPABASE_URL, SUPABASE_KEY } from './config';

const SESSION_KEY = 'heads-up-home:session';

// Show alerts even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function authRequest(path, body) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json.msg || json.message || json.error_description || `error ${res.status}`;
    throw new Error(/anonymous/i.test(msg) ? 'Accounts are switched off in Supabase (anonymous sign-ins).' : msg);
  }
  return json;
}

function toSession(json) {
  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresAt: Date.now() + (json.expires_in || 3600) * 1000,
    userId: json.user && json.user.id,
  };
}

async function save(session) {
  try { await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch (e) { /* keep going */ }
  return session;
}

/** The saved account, refreshed if needed, or null if there isn't one yet. */
export async function getSession() {
  let session = null;
  try { session = JSON.parse((await AsyncStorage.getItem(SESSION_KEY)) || 'null'); } catch (e) { session = null; }
  if (!session) return null;
  if (Date.now() < session.expiresAt - 60000) return session;
  const fresh = toSession(await authRequest('token?grant_type=refresh_token', { refresh_token: session.refreshToken }));
  return save({ ...fresh, userId: fresh.userId || session.userId });
}

/** Creates the private account the first time, or returns the existing one. */
export async function ensureAccount() {
  const existing = await getSession().catch(() => null);
  if (existing) return existing;
  return save(toSession(await authRequest('signup', { data: {} })));
}

async function rest(session, method, path, body, prefer) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${session.accessToken}`,
      'Content-Type': 'application/json',
      Prefer: prefer || 'return=minimal',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Couldn't save (${res.status})`);
}

/**
 * Copies the person's choices and cupboard to their account, so the recall engine
 * can alert them even when the app is closed.
 */
export async function syncToAccount(prefs) {
  const session = await getSession();
  if (!session) return false;
  const uid = session.userId;
  await rest(session, 'POST', 'profiles?on_conflict=user_id', {
    user_id: uid,
    categories: prefs.categories,
    allergens: prefs.allergens,
    alert_timing: prefs.timing === 'daily' ? 'daily' : 'instant',
  }, 'resolution=merge-duplicates,return=minimal');
  await rest(session, 'DELETE', `cupboard_items?user_id=eq.${uid}`);
  if (prefs.cupboard.length) {
    await rest(session, 'POST', 'cupboard_items', prefs.cupboard.map((i) => ({
      user_id: uid,
      name: i.name,
      brand: i.brand || null,
      barcode: i.barcode || null,
      added_via: i.via === 'receipt' ? 'receipt' : i.barcode ? 'barcode' : 'manual',
      dismissed_recalls: i.dismissed || [],
    })));
  }
  return true;
}

const PREVIEW_NOTE = 'Alerts are ready. They start arriving once the app is installed from a test build, as previews like this one can\'t receive them.';

/** True when running inside Expo Go (a preview), not the installed Heads Up Home app. */
export function isExpoGo() {
  return Constants.executionEnvironment === 'storeClient' || Constants.appOwnership === 'expo';
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('recalls', {
    name: 'Recall alerts',
    importance: Notifications.AndroidImportance.MAX,
  }).catch(() => {});
}

/** Gets this phone's alert address from Expo and saves it to the person's account. */
async function registerToken(session) {
  const projectId = (Constants.expoConfig && Constants.expoConfig.extra && Constants.expoConfig.extra.eas && Constants.expoConfig.extra.eas.projectId)
    || (Constants.easConfig && Constants.easConfig.projectId);
  const token = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
  await rest(session, 'POST', 'push_tokens?on_conflict=token', {
    token,
    user_id: session.userId,
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    updated_at: new Date().toISOString(),
  }, 'resolution=merge-duplicates,return=minimal');
  return token;
}

/** Whether this app is currently allowed to show notifications. Never asks. */
export async function alertPermission() {
  try {
    return (await Notifications.getPermissionsAsync()).status === 'granted';
  } catch (e) {
    return false;
  }
}

/**
 * Asks permission for notifications and registers this phone for alerts.
 * Returns { permission, token, note } so the screen can explain what happened.
 */
export async function enableNotifications() {
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return { permission: false, token: null, note: 'Notifications are turned off for this app in your phone settings.' };

  // Previews in Expo Go (the Snack link) can't receive real alerts on Android, and their
  // address belongs to Expo Go rather than Heads Up Home, so only the installed app registers.
  if (isExpoGo()) return { permission: true, token: null, note: PREVIEW_NOTE };

  try {
    const session = await ensureAccount();
    const token = await registerToken(session);
    return { permission: true, token, note: null };
  } catch (e) {
    return { permission: true, token: null, note: `We couldn't register this phone for alerts just now (${e.message}). Try again in a moment.` };
  }
}

/**
 * Keeps this phone's alert registration up to date each time the app opens, as Expo can
 * occasionally change a phone's address. Never asks for permission; does nothing if alerts are off.
 */
export async function refreshAlertRegistration() {
  if (isExpoGo() || !(await alertPermission())) return false;
  const session = await getSession();
  if (!session) return false;
  await ensureChannel();
  await registerToken(session);
  return true;
}

/**
 * Deletes the person's account and everything linked to it on our server (choices,
 * cupboard, alerts and this phone's alert registration), then forgets it on this phone.
 * Throws if the server couldn't be reached, so nothing is wiped half-way.
 */
export async function deleteAccount() {
  let session = null;
  try {
    session = await getSession();
  } catch (e) {
    throw new Error(`we couldn't reach your account (${e.message})`);
  }
  if (session) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/delete_my_account`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${session.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
    if (!res.ok) throw new Error(`the server said no (${res.status})`);
  }
  try { await AsyncStorage.removeItem(SESSION_KEY); } catch (e) { /* nothing saved */ }
}

/** Shows a sample alert on this phone straight away. Tapping it opens the given recall. */
export async function sendTestAlert(recallId) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Possible recall in your cupboard',
      body: 'This is a test. Real alerts look like this and open the recall when tapped.',
      data: recallId ? { recallId } : {},
    },
    trigger: null,
  });
}

// ───────────── Household sharing (Premium) ─────────────
// A household shares one cupboard: everyone sees the items everyone adds and gets alerts about
// them. The server keeps who's in which household; these call its household functions.

async function rpc(session, fn, args = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${session.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch (e) { json = null; }
  if (!res.ok) {
    const err = new Error((json && json.message) || `error ${res.status}`);
    err.code = json && json.message;
    throw err;
  }
  return json;
}

async function asMe(fn, args) {
  const session = await ensureAccount();
  return rpc(session, fn, args);
}

/** This person's household ({ code, isOwner, premium, members }), or null. Null without an account. */
export async function myHousehold() {
  const session = await getSession();
  return session ? rpc(session, 'my_household') : null;
}

/** Starts a household (creating the account if needed). Returns its join code. */
export const createHousehold = (name) => asMe('create_household', { p_name: name });
export const joinHousehold = (code, name) => asMe('join_household', { p_code: code, p_name: name });
export const leaveHousehold = () => asMe('leave_household');
export const removeHouseholdMember = (userId) => asMe('remove_household_member', { p_user_id: userId });

/** Called by the app of the person who started the household, so members get Premium too. */
export async function setHouseholdPremium(premium) {
  const session = await getSession();
  if (session) await rpc(session, 'set_household_premium', { p_premium: !!premium });
}

/** The cupboard items the rest of the household has added (read only). */
export async function householdItems() {
  const session = await getSession();
  if (!session) return [];
  const res = await fetch(`${SUPABASE_URL}/rest/v1/cupboard_items?select=id,user_id,name,brand,barcode&user_id=neq.${session.userId}&order=created_at.desc&limit=500`, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.accessToken}` },
  });
  if (!res.ok) throw new Error(`Couldn't load household items (${res.status})`);
  return res.json();
}
