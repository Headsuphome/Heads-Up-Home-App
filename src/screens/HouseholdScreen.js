import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, space, type } from '../theme';
import { Button } from '../components';
import { FAMILY_POINTS } from '../plans';
import { createHousehold, joinHousehold, leaveHousehold, removeHouseholdMember } from '../account';
import { HOUSEHOLD_LIMIT, WARNING_DAYS, cleanCode, householdError, inviteMessage, membersLine, sharingNotice, sharingState, showCode } from '../household';

// Household sharing (Premium): share one cupboard with up to 6 people. Starting a household needs
// Premium; anyone can join with its code, and gets Premium while the household has it. If the
// Premium paying for it ends, sharing carries on for 7 days, then pauses until it's renewed.

function Field({ label, value, onChange, placeholder, autoCapitalize = 'words', maxLength }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#6B7280"
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        maxLength={maxLength}
        style={styles.input}
        accessibilityLabel={label}
      />
    </View>
  );
}

export default function HouseholdScreen({ household, premium, alertsOn, onChanged, onClose, openPremium, onEnableAlerts }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(null); // 'start' | 'join' | 'leave' | userId
  const [note, setNote] = useState(null);

  const run = async (what, fn) => {
    setBusy(what);
    setNote(null);
    try {
      await fn();
      await onChanged();
    } catch (e) {
      setNote(householdError(e));
    } finally {
      setBusy(null);
    }
  };

  const start = () => {
    if (!premium) { openPremium('Starting a household is part of Premium. One subscription covers up to 6 people, who all share your cupboard and get the alerts.'); return; }
    run('start', () => createHousehold(name.trim() || 'Me'));
  };

  const join = () => {
    const c = cleanCode(code);
    if (c.length !== 6) { setNote('The code has 6 letters and numbers. Ask whoever started the household for it.'); return; }
    run('join', () => joinHousehold(c, name.trim() || 'Someone'));
  };

  const leave = () => {
    const owner = household && household.isOwner;
    Alert.alert(
      owner ? 'Close your household?' : 'Leave this household?',
      owner
        ? 'Everyone will be removed. They\'ll stop seeing your items, and stop getting Premium through you.'
        : 'You\'ll stop seeing their items, and stop getting Premium through the household. Your own items stay with you.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: owner ? 'Close it' : 'Leave', style: 'destructive', onPress: () => run('leave', leaveHousehold) },
      ],
    );
  };

  const remove = (member) => {
    Alert.alert(`Remove ${member.name}?`, 'They\'ll stop seeing the household\'s items and stop getting Premium through you.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => run(member.userId, () => removeHouseholdMember(member.userId)) },
    ]);
  };

  const invite = () => {
    Share.share({ message: inviteMessage(household.code), title: 'Join my Heads Up Home household' }).catch(() => {});
  };

  const members = (household && household.members) || [];
  const state = sharingState(household);
  const notice = sharingNotice(household);

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.topBar}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={styles.roundButton}>
          <Ionicons name="close" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Household</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {household ? (
          <>
            <View style={styles.codeCard}>
              <Text style={styles.codeLabel}>{household.isOwner ? 'Your household code' : 'Household code'}</Text>
              <Text style={styles.code} accessibilityLabel={`Code ${household.code.split('').join(' ')}`}>{showCode(household.code)}</Text>
              <Text style={styles.codeHelp}>
                {`${membersLine(household)}. Up to ${HOUSEHOLD_LIMIT} people can share one cupboard.`}
              </Text>
              {members.length < HOUSEHOLD_LIMIT && state !== 'paused' ? <Button label="Invite someone" icon="share-social-outline" onPress={invite} /> : null}
            </View>

            {notice ? (
              <View style={styles.warn} accessibilityRole="summary">
                <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                  <Ionicons name={state === 'paused' ? 'pause-circle' : 'time-outline'} size={20} color={colors.accentInk} />
                  <Text style={[styles.cardTitle, { flex: 1, fontSize: 16 }]}>{notice.title}</Text>
                </View>
                <Text style={[type.body, { lineHeight: 21 }]}>{notice.text}</Text>
                {notice.renew ? (
                  <Button label="Renew Premium" icon="sparkles-outline" onPress={() => openPremium('Renew Premium to keep sharing your cupboard with your household. One subscription covers up to 6 people.')} />
                ) : null}
              </View>
            ) : household.premium ? (
              <View style={styles.good}>
                <Ionicons name="sparkles" size={18} color={colors.okInk} />
                <Text style={[type.body, { flex: 1, color: colors.okInk }]}>
                  {household.isOwner ? 'Everyone in your household gets Premium through you.' : 'You get Premium through this household.'}
                </Text>
              </View>
            ) : null}

            <View style={{ gap: space.sm }}>
              <Text style={type.label}>Who's in it</Text>
              <View style={styles.list}>
                {members.map((m, i) => (
                  <View key={m.userId} style={[styles.row, i > 0 && styles.divider]}>
                    <View style={styles.avatar}><Text style={styles.avatarText}>{(m.name || '?').slice(0, 1).toUpperCase()}</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowTitle}>{m.isMe ? `${m.name} (you)` : m.name}</Text>
                      {m.isOwner ? <Text style={styles.rowMeta}>Started the household</Text> : null}
                    </View>
                    {household.isOwner && !m.isMe ? (
                      busy === m.userId ? <ActivityIndicator color={colors.accent} /> : (
                        <Pressable onPress={() => remove(m)} accessibilityRole="button" accessibilityLabel={`Remove ${m.name}`} style={styles.smallButton}>
                          <Text style={styles.smallButtonText}>Remove</Text>
                        </Pressable>
                      )
                    ) : null}
                  </View>
                ))}
              </View>
            </View>

            {!alertsOn ? (
              <View style={styles.card}>
                <Text style={[type.body, { lineHeight: 21 }]}>Turn on alerts so this phone hears about recalls for anything in the shared cupboard.</Text>
                <Button label="Turn on alerts" kind="secondary" icon="notifications-outline" onPress={onEnableAlerts} />
              </View>
            ) : null}

            <Text style={[type.small, { lineHeight: 19 }]}>
              Everyone sees the items everyone adds, and gets alerts about them. Each person can only remove their own items. Allergy and category choices stay your own.
              {` If the Premium paying for the household ends, sharing carries on for ${WARNING_DAYS} days, then everyone goes back to their own cupboard and alerts until it's renewed.`}
            </Text>
            {note ? <Text style={[type.small, { color: colors.accentInk }]}>{note}</Text> : null}
            {busy === 'leave' ? <ActivityIndicator color={colors.accent} /> : (
              <Button label={household.isOwner ? 'Close the household' : 'Leave the household'} kind="secondary" icon="exit-outline" onPress={leave} />
            )}
          </>
        ) : (
          <>
            <Text style={[type.body, { lineHeight: 22 }]}>Share one cupboard with the people you live with. When anything in it is recalled, everyone hears about it.</Text>
            <View style={{ gap: 8 }}>
              {FAMILY_POINTS.map((t) => (
                <View key={t} style={styles.tick}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.ok} />
                  <Text style={[type.body, { flex: 1 }]}>{t}</Text>
                </View>
              ))}
            </View>

            <Field label="Your name (so your household knows who added what)" value={name} onChange={setName} placeholder="e.g. Connor" maxLength={30} />

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Start a household</Text>
              <Text style={[type.small, { lineHeight: 19 }]}>
                {premium ? 'You\'ll get a code to share. Everyone who joins gets Premium through you.' : 'Needs Premium. One subscription covers everyone who joins.'}
              </Text>
              {busy === 'start' ? <ActivityIndicator color={colors.accent} /> : (
                <Button label={premium ? 'Start a household' : 'Start a household with Premium'} icon="home-outline" onPress={start} />
              )}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Join a household</Text>
              <Text style={[type.small, { lineHeight: 19 }]}>Got a code from someone? Free to join.</Text>
              <Field label="Household code" value={code} onChange={(t) => setCode(cleanCode(t))} placeholder="e.g. ABC234" autoCapitalize="characters" maxLength={7} />
              {busy === 'join' ? <ActivityIndicator color={colors.accent} /> : (
                <Button label="Join" kind="secondary" icon="enter-outline" onPress={join} />
              )}
            </View>
            {note ? <Text style={[type.small, { color: colors.accentInk }]}>{note}</Text> : null}
            <Text style={[type.small, { lineHeight: 19 }]}>
              Your household sees your name and the items in your cupboard. Allergy and category choices stay private.
            </Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: space.sm },
  topTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  roundButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: space.xl, paddingBottom: 40, gap: space.lg },
  codeCard: { backgroundColor: '#0E1A2B', borderRadius: radius.lg + 4, padding: space.xl, gap: space.md, alignItems: 'stretch' },
  codeLabel: { color: '#CBD5E1', fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  code: { color: '#FFFFFF', fontSize: 40, fontWeight: '800', letterSpacing: 6 },
  codeHelp: { color: '#CBD5E1', fontSize: 14, lineHeight: 20 },
  warn: { padding: space.lg, gap: space.md, borderRadius: radius.lg, backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: colors.line },
  good: { flexDirection: 'row', gap: 10, alignItems: 'center', padding: 14, borderRadius: radius.md, backgroundColor: colors.okSoft },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: space.lg, gap: space.md },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  list: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 56 },
  divider: { borderTopWidth: 1, borderTopColor: '#EEF1F4' },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16, fontWeight: '800', color: colors.accentInk },
  rowTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
  rowMeta: { fontSize: 13, color: colors.muted },
  smallButton: { minHeight: 36, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: colors.lineStrong, justifyContent: 'center' },
  smallButtonText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink },
  input: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong, paddingHorizontal: 12, fontSize: 16, color: colors.ink, backgroundColor: colors.surface },
  tick: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
});
