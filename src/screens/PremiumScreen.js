import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, space, type } from '../theme';
import { Button } from '../components';
import {
  FAMILY_POINTS, FREE_CUPBOARD_LIMIT, PLANS, PREMIUM_BENEFITS, TRIAL_DAYS,
  perMonth, planChangesFromPlay, planLabel, startTrial, trialDaysLeft, yearlySaving,
} from '../plans';
import { buyPremium, canBuy, checkPremium, loadPremium, manageSubscription } from '../billing';

const NAVY = '#0E1A2B';
const GLOW = '#FDBA74';
const TRADE = '#0369A1';
const SITE = 'https://headsuphome.co.uk';

const FREE_POINTS = [
  'Every UK recall: food, products, medicines and pets',
  'Alerts for your categories and allergens',
  'Barcode scanning to check products',
  `A cupboard of up to ${FREE_CUPBOARD_LIMIT} items`,
];

function SoonTag() {
  return (
    <View style={styles.soon}>
      <Text style={styles.soonText}>Coming soon</Text>
    </View>
  );
}

function Benefit({ item }) {
  return (
    <View style={styles.benefit}>
      <View style={[styles.benefitIcon, !item.ready && { backgroundColor: '#F1F5F9' }]}>
        <Ionicons name={item.icon} size={20} color={item.ready ? colors.accent : colors.muted} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <View style={styles.benefitTop}>
          <Text style={styles.benefitTitle}>{item.title}</Text>
          {item.ready ? null : <SoonTag />}
        </View>
        <Text style={[type.small, { lineHeight: 19 }]}>{item.text}</Text>
      </View>
    </View>
  );
}

function Tick({ text, color = colors.ok }) {
  return (
    <View style={styles.tick}>
      <Ionicons name="checkmark-circle" size={18} color={color} />
      <Text style={[type.body, { flex: 1 }]}>{text}</Text>
    </View>
  );
}

function Option({ option, selected, onPress, title, note, badge }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${title}, ${option.price}${note ? `, ${note}` : ''}`}
      style={[styles.option, selected && styles.optionOn]}
    >
      <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={22} color={selected ? colors.accent : colors.muted} />
      <View style={{ flex: 1 }}>
        <Text style={styles.optionTitle}>{title}</Text>
        {note ? <Text style={type.small}>{note}</Text> : null}
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        {badge ? <View style={styles.saveTag}><Text style={styles.saveText}>{badge}</Text></View> : null}
        <Text style={styles.optionPrice}>{option.price}</Text>
      </View>
    </Pressable>
  );
}

const TONES = {
  ok: { bg: colors.okSoft, fg: colors.okInk, icon: 'checkmark-circle', iconColor: colors.ok },
  info: { bg: '#E0E7FF', fg: '#1E3A8A', icon: 'information-circle', iconColor: '#1E3A8A' },
  error: { bg: '#FEE2E2', fg: '#991B1B', icon: 'alert-circle', iconColor: '#991B1B' },
};

function Note({ tone = 'info', text }) {
  const t = TONES[tone];
  return (
    <View style={[styles.note, { backgroundColor: t.bg }]}>
      <Ionicons name={t.icon} size={20} color={t.iconColor} />
      <Text style={[type.body, { flex: 1, color: t.fg }]}>{text}</Text>
    </View>
  );
}

export default function PremiumScreen({ prefs, update, onClose, reason }) {
  const [options, setOptions] = useState(null); // null while loading; {} when not on sale
  const [choice, setChoice] = useState('yearly');
  const [busy, setBusy] = useState(null); // 'buying' | 'restoring'
  const [message, setMessage] = useState(null); // { tone, text }

  const paid = prefs.plan === 'premium';
  const days = trialDaysLeft(prefs);
  const onTrial = !paid && days > 0;
  const canTrial = !paid && !prefs.trialUsed;

  useEffect(() => {
    let live = true;
    if (!canBuy()) { setOptions({}); return undefined; }
    loadPremium()
      .then((o) => { if (live) { setOptions(o); if (!o.yearly && o.monthly) setChoice('monthly'); } })
      .catch(() => { if (live) setOptions({}); });
    return () => { live = false; };
  }, []);

  const onSale = !!(options && (options.yearly || options.monthly));
  const picked = options && (options[choice] || options.yearly || options.monthly);
  const saving = yearlySaving(options);

  const trial = () => {
    const changes = startTrial(prefs);
    if (!changes) return;
    update(changes);
    setMessage({ tone: 'ok', text: `Premium is on for ${TRIAL_DAYS} days. Enjoy the unlimited cupboard.` });
  };

  const buy = async () => {
    if (!picked || busy) return;
    setBusy('buying');
    setMessage(null);
    try {
      const r = await buyPremium(picked);
      if (r.active) {
        update((p) => planChangesFromPlay(p, r));
        setMessage({ tone: 'ok', text: 'Thank you! Premium is on, and your cupboard is now unlimited.' });
      } else if (r.pending) {
        setMessage({ tone: 'info', text: 'Your payment is still going through. Premium switches on as soon as Google Play confirms it.' });
      }
    } catch (e) {
      setMessage({ tone: 'error', text: `Google Play couldn't finish the purchase${e && e.message ? ` (${e.message})` : ''}. Please try again in a moment.` });
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    if (busy) return;
    setBusy('restoring');
    setMessage(null);
    try {
      const s = await checkPremium();
      update((p) => planChangesFromPlay(p, s));
      if (s.active) setMessage({ tone: 'ok', text: 'Found it. Premium is on for this phone.' });
      else if (s.pending) setMessage({ tone: 'info', text: 'Your payment is still going through. Premium switches on as soon as Google Play confirms it.' });
      else setMessage({ tone: 'info', text: 'We couldn\'t find a Premium subscription for the Google account this phone uses for Google Play.' });
    } catch (e) {
      setMessage({ tone: 'error', text: 'We couldn\'t reach Google Play just now. Check your connection and try again.' });
    } finally {
      setBusy(null);
    }
  };

  const manage = () => { manageSubscription().catch(() => {}); };
  const open = (path) => { Linking.openURL(`${SITE}/${path}`).catch(() => {}); };

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.topBar}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={styles.roundButton}>
          <Ionicons name="close" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.planNow}>{planLabel(prefs)}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.heroTag}>
            <Ionicons name="sparkles" size={14} color={GLOW} />
            <Text style={styles.heroTagText}>PREMIUM</Text>
          </View>
          <Text style={styles.heroTitle}>More peace of mind for your whole household</Text>
          <Text style={styles.heroText}>
            Recall alerts that keep you safe are always free. Premium adds the extras that make looking after a busy home easier.
          </Text>
          <Text style={styles.heroPrice}>
            {`From ${perMonth(options && options.yearly) || '£1.25'} a month, paid yearly`}
          </Text>
        </View>

        {reason ? <Note tone="info" text={reason} /> : null}

        {paid ? (
          <View style={styles.status}>
            <View style={styles.tick}>
              <Ionicons name="checkmark-circle" size={22} color={colors.ok} />
              <Text style={[type.heading, { fontSize: 17, flex: 1 }]}>You're on Premium</Text>
            </View>
            <Text style={[type.small, { lineHeight: 19 }]}>Thank you for supporting Heads Up Home. You can change or cancel your subscription in Google Play at any time.</Text>
            {canBuy() ? <Button label="Manage subscription" kind="secondary" icon="settings-outline" onPress={manage} /> : null}
          </View>
        ) : onTrial ? (
          <Note tone="ok" text={`Your free trial has ${days} ${days === 1 ? 'day' : 'days'} left. Subscribe below to keep Premium when it ends.`} />
        ) : null}

        {message ? <Note tone={message.tone} text={message.text} /> : null}

        <View style={{ gap: space.sm }}>
          <Text style={type.label}>What you get</Text>
          <View style={styles.card}>
            {PREMIUM_BENEFITS.map((b, i) => (
              <View key={b.title}>
                {i ? <View style={styles.rule} /> : null}
                <Benefit item={b} />
              </View>
            ))}
          </View>
          <Text style={[type.small, { lineHeight: 19 }]}>Features marked "Coming soon" are added to Premium as they're ready, at no extra cost.</Text>
        </View>

        <View style={{ gap: space.sm }}>
          <Text style={type.label}>Made for families</Text>
          <View style={styles.card}>
            <View style={styles.benefitTop}>
              <Ionicons name="home" size={22} color={colors.accent} />
              <Text style={[styles.benefitTitle, { flex: 1 }]}>One Premium, the whole household</Text>
              <SoonTag />
            </View>
            <View style={{ gap: 8 }}>
              {FAMILY_POINTS.map((t) => <Tick key={t} text={t} />)}
            </View>
          </View>
        </View>

        {paid ? null : (
          <View style={{ gap: space.sm }}>
            <Text style={type.label}>Choose how to pay</Text>
            {options === null ? (
              <View style={[styles.card, styles.loading]}>
                <ActivityIndicator color={colors.accent} />
                <Text style={type.small}>Getting prices from Google Play…</Text>
              </View>
            ) : onSale ? (
              <View style={{ gap: space.sm }}>
                {options.yearly ? (
                  <Option
                    option={options.yearly}
                    title="Yearly"
                    note={perMonth(options.yearly) ? `Just ${perMonth(options.yearly)} a month` : null}
                    badge={saving}
                    selected={picked === options.yearly}
                    onPress={() => setChoice('yearly')}
                  />
                ) : null}
                {options.monthly ? (
                  <Option
                    option={options.monthly}
                    title="Monthly"
                    note="Cancel any time"
                    selected={picked === options.monthly}
                    onPress={() => setChoice('monthly')}
                  />
                ) : null}
                <Button
                  label={busy === 'buying' ? 'Opening Google Play…' : `Subscribe for ${picked.price} a ${picked.basePlan === 'yearly' ? 'year' : 'month'}`}
                  icon="sparkles-outline"
                  onPress={buy}
                />
                {canTrial ? (
                  <Button label={`Or try it free for ${TRIAL_DAYS} days first`} kind="secondary" onPress={trial} />
                ) : null}
                {canTrial ? <Text style={[type.small, { textAlign: 'center' }]}>The free trial needs no payment details.</Text> : null}
              </View>
            ) : (
              <View style={{ gap: space.sm }}>
                <Note tone="info" text={canBuy() ? 'Premium subscriptions open in the app soon. We\'ll tell you here when they do.' : 'Premium subscriptions are bought through Google Play, which isn\'t available on this phone.'} />
                {canTrial ? <Button label={`Try Premium free for ${TRIAL_DAYS} days`} icon="sparkles-outline" onPress={trial} /> : null}
              </View>
            )}

            {canBuy() ? (
              <Pressable onPress={restore} accessibilityRole="button" style={styles.textButton}>
                {busy === 'restoring' ? <ActivityIndicator size="small" color={colors.accent} /> : null}
                <Text style={styles.textButtonText}>Already subscribed? Restore your purchase</Text>
              </Pressable>
            ) : null}

            {onSale ? (
              <Text style={[type.small, { lineHeight: 19 }]}>
                Payment is taken by Google Play when you confirm. Your subscription renews automatically at the same price
                each month or year until you cancel. You can cancel any time in Google Play (Payments and subscriptions,
                then Subscriptions) and keep Premium until the end of the time you've paid for.
              </Text>
            ) : null}
          </View>
        )}

        <View style={{ gap: space.sm }}>
          <Text style={type.label}>Always free</Text>
          <View style={styles.card}>
            <Text style={[type.small, { lineHeight: 19 }]}>Safety comes first, so these stay free for everyone, for good:</Text>
            <View style={{ gap: 8 }}>
              {FREE_POINTS.map((t) => <Tick key={t} text={t} color={colors.muted} />)}
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.benefitTop}>
            <Ionicons name="briefcase" size={20} color={TRADE} />
            <Text style={[styles.benefitTitle, { color: TRADE, flex: 1 }]}>Trade</Text>
            <SoonTag />
          </View>
          <Text style={[type.small, { lineHeight: 19 }]}>{`${PLANS[2].tagline}. Log products by job or property, and get alerts with the customer affected.`}</Text>
          <Button
            label="I'm interested in Trade"
            kind="secondary"
            onPress={() => setMessage({ tone: 'ok', text: 'Thanks! Trade is in development. Email support@headsuphome.co.uk and we\'ll let you know first.' })}
          />
        </View>

        <View style={styles.links}>
          <Pressable onPress={() => open('terms.html')} accessibilityRole="link"><Text style={styles.link}>Terms of service</Text></Pressable>
          <Text style={type.small}>·</Text>
          <Pressable onPress={() => open('privacy.html')} accessibilityRole="link"><Text style={styles.link}>Privacy policy</Text></Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: space.sm },
  roundButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  planNow: { fontSize: 13, fontWeight: '600', color: colors.muted },
  content: { paddingHorizontal: space.xl, paddingBottom: 40, gap: space.xl },
  hero: { backgroundColor: NAVY, borderRadius: radius.lg + 4, padding: space.xl, gap: space.md },
  heroTag: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: 'rgba(253,186,116,0.14)' },
  heroTagText: { color: GLOW, fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { color: '#FFFFFF', fontSize: 26, fontWeight: '800', letterSpacing: -0.5, lineHeight: 31 },
  heroText: { color: '#CBD5E1', fontSize: 15, lineHeight: 21 },
  heroPrice: { color: GLOW, fontSize: 15, fontWeight: '700' },
  status: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.ok, padding: space.lg, gap: space.md },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: space.lg, gap: space.md },
  rule: { height: 1, backgroundColor: colors.line, marginBottom: space.md },
  benefit: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  benefitIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  benefitTop: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  benefitTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  soon: { borderRadius: radius.pill, backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 2 },
  soonText: { fontSize: 11, fontWeight: '700', color: colors.muted },
  tick: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  loading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.lineStrong, padding: space.lg },
  optionOn: { borderColor: colors.accent, borderWidth: 2, backgroundColor: '#FFF7ED' },
  optionTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  optionPrice: { fontSize: 17, fontWeight: '800', color: colors.ink },
  saveTag: { borderRadius: radius.pill, backgroundColor: colors.ok, paddingHorizontal: 8, paddingVertical: 2 },
  saveText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  note: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: radius.md },
  textButton: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  textButtonText: { color: colors.accent, fontSize: 15, fontWeight: '600' },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  link: { fontSize: 13, color: colors.muted, textDecorationLine: 'underline' },
});
