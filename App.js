import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, BackHandler, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import * as NavigationBar from 'expo-navigation-bar';

import { colors } from './src/theme';
import { fetchEuWarnings, fetchRecall, fetchRecalls } from './src/api';
import { cupboardMatches } from './src/logic';
import { newId, usePrefs } from './src/storage';
import { FREE_CUPBOARD_LIMIT, canAddToCupboard, isPremium, planChangesFromPlay } from './src/plans';
import { canBuy, checkPremium, watchPurchases } from './src/billing';
import HomeScreen from './src/screens/HomeScreen';
import BrowseScreen from './src/screens/BrowseScreen';
import CupboardScreen from './src/screens/CupboardScreen';
import AlertsScreen from './src/screens/AlertsScreen';
import DetailScreen from './src/screens/DetailScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import PremiumScreen from './src/screens/PremiumScreen';
import ScanScreen from './src/screens/ScanScreen';
import ReceiptScreen from './src/screens/ReceiptScreen';
import RefundScreen from './src/screens/RefundScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import SecondHandScreen from './src/screens/SecondHandScreen';
import HouseholdScreen from './src/screens/HouseholdScreen';
import { sharedItemsFrom, sharingNotice } from './src/household';
import { flagFor, reopenFlag, sortFlag } from './src/refund';
import WhyScreen from './src/screens/WhyScreen';
import { alertPermission, deleteAccount, enableNotifications, ensureAccount, getSession, householdItems, isExpoGo, myHousehold, refreshAlertRegistration, sendTestAlert, setHouseholdPremium, syncToAccount } from './src/account';

const TABS = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'browse', label: 'Browse', icon: 'search' },
  { key: 'cupboard', label: 'Cupboard', icon: 'file-tray-stacked' },
  { key: 'alerts', label: 'My alerts', icon: 'options' },
];

function Main() {
  const insets = useSafeAreaInsets();
  const [prefs, update, ready, reset] = usePrefs();
  const [account, setAccount] = useState({ status: 'unknown', permission: null, note: null, preview: isExpoGo() });
  const [tab, setTab] = useState('home');
  const [open, setOpen] = useState(null); // the recall being viewed, if any
  const [premium, setPremium] = useState(null); // { reason } while the plans screen is open
  const [scan, setScan] = useState(null); // { mode } while the barcode scanner is open
  const [why, setWhy] = useState(false); // the "Why it matters" screen
  const [receipt, setReceipt] = useState(false); // the receipt scanner (Premium)
  const [refundFor, setRefundFor] = useState(null); // recall id in the refund helper (Premium)
  const [history, setHistory] = useState(false); // the recall history (Premium)
  const [secondhand, setSecondhand] = useState(false); // the second-hand checker (Premium)
  const [householdOpen, setHouseholdOpen] = useState(false); // household sharing
  const [sharedRows, setSharedRows] = useState([]); // cupboard items the rest of the household added
  const [recalls, setRecalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    // UK recalls first; EU warnings are loaded alongside but never replace them.
    Promise.all([fetchRecalls(), fetchEuWarnings().catch(() => [])])
      .then(([uk, eu]) => setRecalls([...uk, ...eu]))
      .catch((e) => setError(e.message || 'Something went wrong'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  // Is there already an account on this phone? If so, check notifications are still allowed
  // and keep this phone's alert registration fresh.
  useEffect(() => {
    getSession()
      .then(async (s) => {
        if (!s) { setAccount((a) => ({ ...a, status: 'none' })); return; }
        const permission = await alertPermission();
        setAccount((a) => ({ ...a, status: 'ready', permission, userId: s.userId }));
        if (permission) refreshAlertRegistration().catch(() => {});
      })
      .catch(() => setAccount((a) => ({ ...a, status: 'none' })));
  }, []);

  // Keep the account's copy of choices and cupboard up to date (a moment after each change).
  useEffect(() => {
    if (!ready || account.status !== 'ready') return undefined;
    const timer = setTimeout(() => { syncToAccount(prefs).catch(() => {}); }, 1500);
    return () => clearTimeout(timer);
  }, [prefs, ready, account.status]);

  // Household sharing: who's in this person's household, and the items the others added.
  // Checked when the app opens, at most every 5 minutes when it comes back, and after any change.
  const refreshHousehold = useCallback(async () => {
    const session = await getSession().catch(() => null);
    if (!session) return;
    setAccount((a) => (a.status === 'ready' ? a : { ...a, status: 'ready', userId: session.userId }));
    try {
      const h = await myHousehold();
      update({ household: h || null });
      setSharedRows(h ? await householdItems() : []);
    } catch (e) { /* offline: keep what we had */ }
  }, [update]);
  useEffect(() => {
    if (!ready || account.status !== 'ready') return undefined;
    let last = 0;
    const check = () => {
      if (Date.now() - last < 5 * 60 * 1000) return;
      last = Date.now();
      refreshHousehold();
    };
    check();
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') check(); });
    return () => sub.remove();
  }, [ready, account.status, refreshHousehold]);

  // The person who started a household keeps the server told whether they have Premium, so
  // everyone in it gets Premium and shares the cupboard. Each "yes" counts for 30 days, so it's
  // re-confirmed at least twice a day while the app is used; a "no" starts the 7 days' warning.
  const premiumNow = isPremium(prefs);
  const lastReport = useRef({ value: null, at: 0 });
  useEffect(() => {
    const h = prefs.household;
    if (!h || !h.isOwner) return;
    const last = lastReport.current;
    if (last.value === premiumNow && Date.now() - last.at < 12 * 60 * 60 * 1000) return;
    lastReport.current = { value: premiumNow, at: Date.now() };
    setHouseholdPremium(premiumNow)
      .then(() => refreshHousehold())
      .catch(() => { lastReport.current = { value: null, at: 0 }; });
  }, [prefs.household, premiumNow, refreshHousehold]);

  // Paid Premium comes from Google Play: check when the app opens (and at most hourly when
  // it comes back to the front), and switch it on the moment a purchase goes through.
  useEffect(() => {
    if (!ready || !canBuy()) return undefined;
    let last = 0;
    const check = () => {
      if (Date.now() - last < 60 * 60 * 1000) return;
      last = Date.now();
      checkPremium().then((s) => update((p) => planChangesFromPlay(p, s))).catch(() => {});
    };
    check();
    const stop = watchPurchases((s) => { if (s.active) update((p) => planChangesFromPlay(p, s)); });
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') check(); });
    return () => { stop(); sub.remove(); };
  }, [ready, update]);

  /** Creates the private account and turns on notifications. Never throws. */
  const enableAlerts = useCallback(async () => {
    try {
      const session = await ensureAccount();
      const r = await enableNotifications();
      setAccount((a) => ({ ...a, status: 'ready', permission: r.permission, note: r.note, userId: session.userId }));
      return { ok: r.permission, note: r.note };
    } catch (e) {
      const note = `We couldn't turn on alerts just now (${e.message}). You can try again in My alerts.`;
      setAccount((a) => ({ ...a, note }));
      return { ok: false, note };
    }
  }, []);

  const testAlert = useCallback(async () => {
    try {
      const r = await enableNotifications().catch(() => ({ permission: false }));
      if (r.permission === false) {
        Alert.alert('Notifications are off', 'Allow notifications for this app in your phone settings, then try again.');
        return;
      }
      await sendTestAlert(recalls.length ? recalls[0].id : null);
    } catch (e) {
      Alert.alert('Couldn\'t send a test alert', e.message);
    }
  }, [recalls]);

  /** Deletes the account and everything on this phone, then starts again from the welcome screens. Throws on failure. */
  const deleteMyData = useCallback(async () => {
    await deleteAccount();
    setAccount({ status: 'none', permission: null, note: null, preview: isExpoGo() });
    setOpen(null);
    setPremium(null);
    setTab('home');
    setSharedRows([]);
    setHouseholdOpen(false);
    reset();
  }, [reset]);

  // Tapping a recall alert opens that recall.
  const tapped = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const data = tapped && tapped.notification && tapped.notification.request.content.data;
    const id = data && data.recallId;
    if (!id) return;
    const show = (recall) => { if (recall) { setPremium(null); setScan(null); setOpen(recall); } };
    const known = recalls.find((r) => r.id === id);
    if (known) show(known);
    else fetchRecall(id).then(show).catch(() => {});
  }, [tapped]); // eslint-disable-line react-hooks/exhaustive-deps

  // Android back button closes a recall before leaving the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (premium) { setPremium(null); return true; }
      if (scan) { setScan(null); return true; }
      if (receipt) { setReceipt(false); return true; }
      if (refundFor) { setRefundFor(null); return true; }
      if (history) { setHistory(false); return true; }
      if (secondhand) { setSecondhand(false); return true; }
      if (householdOpen) { setHouseholdOpen(false); return true; }
      if (why) { setWhy(false); return true; }
      if (open) { setOpen(null); return true; }
      if (tab !== 'home') { setTab('home'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [open, tab, premium, scan, why, receipt, refundFor, history, secondhand, householdOpen]);

  // The household's items count as part of this phone's cupboard (read only).
  const sharedItems = useMemo(() => sharedItemsFrom(sharedRows, prefs.household, prefs.sharedDismissed || {}),
    [sharedRows, prefs.household, prefs.sharedDismissed]);
  const matches = useMemo(() => cupboardMatches([...prefs.cupboard, ...sharedItems], recalls), [prefs.cupboard, sharedItems, recalls]);
  const recallsById = useMemo(() => Object.fromEntries(recalls.map((r) => [r.id, r])), [recalls]);

  const openRecall = useCallback((recall) => setOpen(recall), []);
  const goTo = useCallback((key) => { setOpen(null); setTab(key); }, []);
  const openPremium = useCallback((reason) => setPremium({ reason: typeof reason === 'string' ? reason : null }), []);
  const openScan = useCallback((mode) => setScan({ mode: mode === 'add' ? 'add' : 'check' }), []);
  const openWhy = useCallback(() => setWhy(true), []);
  const openReceipt = useCallback(() => setReceipt(true), []);
  const refundMessage = 'The refund helper and recall history are part of Premium: clear steps for each recall, a ready-written message for the shop, and a record of the money you get back.';
  const openRefund = useCallback((recallId) => {
    if (isPremium(prefs)) setRefundFor(recallId); else openPremium(refundMessage);
  }, [prefs, openPremium]);
  const openHistory = useCallback(() => {
    if (isPremium(prefs)) setHistory(true); else openPremium(refundMessage);
  }, [prefs, openPremium]);
  const openSecondhand = useCallback(() => {
    if (isPremium(prefs)) setSecondhand(true);
    else openPremium('The second-hand checker is part of Premium: check a pram, car seat, toy or charger for recalls before you buy it, with a list of what to look out for.');
  }, [prefs, openPremium]);
  // When the Premium paying for the household ends: say so once, when the 7 days' warning
  // starts and again when sharing pauses. The person who pays can renew from here.
  useEffect(() => {
    if (!ready || !prefs.onboarded) return;
    const notice = sharingNotice(prefs.household);
    if (!notice || prefs.householdNoticeSeen === notice.key) return;
    update({ householdNoticeSeen: notice.key });
    Alert.alert(notice.title, notice.text, notice.renew
      ? [{ text: 'Not now', style: 'cancel' }, { text: 'Renew Premium', onPress: () => openPremium('Renew Premium to keep sharing your cupboard with your household. One subscription covers up to 6 people.') }]
      : [{ text: 'OK' }]);
  }, [ready, prefs.onboarded, prefs.household, prefs.householdNoticeSeen, update, openPremium]);

  const watchItem = useCallback((item) => {
    update((p) => ({ cupboard: [{ id: newId(), dismissed: [], addedAt: new Date().toISOString(), ...item }, ...p.cupboard] }));
  }, [update]);
  const addFromReceipt = useCallback((items) => {
    const at = new Date().toISOString();
    update((p) => ({ cupboard: [...items.map((item) => ({ id: newId(), dismissed: [], addedAt: at, ...item })), ...p.cupboard] }));
    setReceipt(false);
    setOpen(null);
    setTab('cupboard');
  }, [update]);
  const addScanned = useCallback((item) => {
    update((p) => ({ cupboard: [{ id: newId(), dismissed: [], addedAt: new Date().toISOString(), ...item }, ...p.cupboard] }));
  }, [update]);

  const haveIt = (recall) => {
    update((p) => {
      const flagged = p.flagged || [];
      if (flagged.some((f) => f.recallId === recall.id)) return {};
      const m = matches.find((x) => x.recall.id === recall.id);
      return { flagged: [flagFor(recall, m ? m.item.name : null), ...flagged] };
    });
    setOpen(null);
    setTab('cupboard');
  };

  const notMine = (recall) => {
    const sharedHits = matches.filter((m) => m.recall.id === recall.id && m.item.shared);
    update((p) => {
      const changes = {
        cupboard: p.cupboard.map((i) => (matches.some((m) => m.item.id === i.id && m.recall.id === recall.id)
          ? { ...i, dismissed: [...(i.dismissed || []), recall.id] }
          : i)),
      };
      if (sharedHits.length) {
        const dismissed = { ...(p.sharedDismissed || {}) };
        for (const m of sharedHits) dismissed[m.item.id] = [...(dismissed[m.item.id] || []), recall.id];
        changes.sharedDismissed = dismissed;
      }
      return changes;
    });
    setOpen(null);
  };

  const shared = { recalls, prefs, update, matches, recallsById, openRecall, goTo, account, onEnableAlerts: enableAlerts, onTestAlert: testAlert, onDeleteData: deleteMyData, openPremium, openScan, openWhy, openReceipt, openRefund, openHistory, openSecondhand, openHousehold: () => setHouseholdOpen(true), sharedItems };

  if (!ready) {
    return (
      <View style={[styles.root, { paddingTop: insets.top, justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  if (!prefs.onboarded) {
    return (
      <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <StatusBar style="dark" />
        <OnboardingScreen prefs={prefs} update={update} onEnableAlerts={enableAlerts} onFinish={() => update((p) => ({ onboarded: true, joinedAt: p.joinedAt || new Date().toISOString() }))} />
      </View>
    );
  }

  let screen;
  if (premium) {
    screen = <PremiumScreen prefs={prefs} update={update} reason={premium.reason} onClose={() => setPremium(null)} />;
  } else if (scan) {
    screen = (
      <ScanScreen
        mode={scan.mode}
        recalls={recalls}
        canAdd={canAddToCupboard(prefs)}
        onAdd={addScanned}
        onFull={() => openPremium(`Your free cupboard holds ${FREE_CUPBOARD_LIMIT} items. Premium gives you an unlimited cupboard.`)}
        openRecall={(r) => { setScan(null); setOpen(r); }}
        onClose={() => setScan(null)}
      />
    );
  } else if (refundFor && (prefs.flagged || []).some((f) => f.recallId === refundFor)) {
    const flag = prefs.flagged.find((f) => f.recallId === refundFor);
    screen = (
      <RefundScreen
        flag={flag}
        recall={recallsById[refundFor] || null}
        onBack={() => setRefundFor(null)}
        openRecall={(r) => { setRefundFor(null); setHistory(false); setOpen(r); }}
        onSorted={(id, outcome, amount) => { update((p) => sortFlag(p, id, outcome, amount)); setRefundFor(null); setHistory(true); }}
      />
    );
  } else if (householdOpen) {
    screen = (
      <HouseholdScreen
        household={prefs.household}
        premium={isPremium(prefs)}
        alertsOn={!!account.permission}
        onChanged={refreshHousehold}
        onClose={() => setHouseholdOpen(false)}
        openPremium={(reason) => { setHouseholdOpen(false); openPremium(reason); }}
        onEnableAlerts={enableAlerts}
      />
    );
  } else if (secondhand) {
    screen = (
      <SecondHandScreen
        onClose={() => setSecondhand(false)}
        openRecall={(r) => { setSecondhand(false); setOpen(r); }}
        onWatch={watchItem}
      />
    );
  } else if (history) {
    screen = (
      <HistoryScreen
        prefs={prefs}
        recallsById={recallsById}
        onBack={() => setHistory(false)}
        openRefund={openRefund}
        onReopen={(id) => update((p) => reopenFlag(p, id))}
      />
    );
  } else if (receipt) {
    screen = <ReceiptScreen cupboard={prefs.cupboard} onAddMany={addFromReceipt} onClose={() => setReceipt(false)} />;
  } else if (why) {
    screen = <WhyScreen recalls={recalls} prefs={prefs} matches={matches} onClose={() => setWhy(false)} />;
  } else if (open) {
    const match = matches.find((m) => m.recall.id === open.id) || null;
    screen = <DetailScreen recall={open} match={match} onBack={() => setOpen(null)} onHaveIt={haveIt} onNotMine={notMine} />;
  } else if (tab === 'browse') {
    screen = <BrowseScreen {...shared} />;
  } else if (tab === 'cupboard') {
    screen = <CupboardScreen {...shared} />;
  } else if (tab === 'alerts') {
    screen = <AlertsScreen {...shared} />;
  } else {
    screen = <HomeScreen {...shared} loading={loading} error={error} onRefresh={load} />;
  }

  // Full-screen pages (a recall, plans, scanner, "Why it matters") hide the tab bar, so keep
  // their bottom buttons clear of the phone's own navigation bar.
  const showTabs = !open && !premium && !scan && !why && !receipt && !refundFor && !history && !secondhand && !householdOpen;

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: showTabs ? 0 : insets.bottom }]}>
      <StatusBar style="dark" />
      <View style={{ flex: 1 }}>{screen}</View>
      {showTabs ? (
        <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]} accessibilityRole="tablist">
          {TABS.map((t) => {
            const on = tab === t.key;
            const badge = t.key === 'cupboard' && matches.length > 0;
            return (
              <Pressable key={t.key} onPress={() => setTab(t.key)} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label}>
                <View>
                  <Ionicons name={on ? t.icon : `${t.icon}-outline`} size={22} color={on ? colors.accent : colors.muted} />
                  {badge ? <View style={styles.dot} /> : null}
                </View>
                <Text style={[styles.tabText, on && { color: colors.accent, fontWeight: '600' }]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

/**
 * Hides Android's navigation bar so the app fills the whole screen. Swiping up from the
 * bottom edge slides it back over the app for a moment, then it hides again.
 * Android can bring the bar back when the app returns from the background, so hide it again then.
 */
function useFullScreen() {
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const hide = () => {
      Promise.resolve().then(() => NavigationBar.setVisibilityAsync('hidden')).catch(() => {});
      // Older Android versions need telling that a swipe should only show the bar briefly.
      Promise.resolve().then(() => NavigationBar.setBehaviorAsync('overlay-swipe')).catch(() => {});
    };
    hide();
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') hide(); });
    return () => sub.remove();
  }, []);
}

export default function App() {
  useFullScreen();
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  tabBar: { flexDirection: 'row', backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 48 },
  tabText: { fontSize: 12, color: colors.muted, fontWeight: '500' },
  dot: { position: 'absolute', top: -2, right: -4, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.accent, borderWidth: 1.5, borderColor: colors.surface },
});
