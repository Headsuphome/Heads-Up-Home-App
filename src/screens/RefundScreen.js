import React, { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, space, type } from '../theme';
import { Button } from '../components';
import { friendlyDate, sourceName } from '../logic';
import { fetchRecall } from '../api';
import { OUTCOMES, parseAmount, refundMessage, refundSteps, withDetails } from '../refund';

// The refund helper (Premium): clear steps for one recall, a ready-written message for the shop
// or maker, and a place to say how it was sorted.

function Field({ label, value, onChange, placeholder, keyboardType }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#6B7280"
        keyboardType={keyboardType}
        style={styles.input}
        accessibilityLabel={label}
      />
    </View>
  );
}

export default function RefundScreen({ flag: saved, recall: known, onBack, onSorted, openRecall }) {
  const [recall, setRecall] = useState(known || null);
  const [shop, setShop] = useState('');
  const [bought, setBought] = useState('');
  const [batch, setBatch] = useState('');
  const [outcome, setOutcome] = useState(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState(null);

  // Flags saved by older versions only kept the title, so fetch the full notice if we need it.
  useEffect(() => {
    let live = true;
    if (!known && !saved.advice) fetchRecall(saved.recallId).then((r) => { if (live && r) setRecall(r); }).catch(() => {});
    return () => { live = false; };
  }, [saved.recallId]); // eslint-disable-line react-hooks/exhaustive-deps

  const flag = withDetails(saved, recall);
  const steps = refundSteps(flag);
  const message = refundMessage(flag, { shop, bought, batch });

  const share = () => {
    Share.share({ message, title: 'Recall refund request' }).catch(() => {});
  };

  const done = () => {
    if (!outcome) { setNote('Choose how it was sorted first.'); return; }
    const money = outcome === 'refund' && amount.trim() ? parseAmount(amount) : null;
    if (outcome === 'refund' && amount.trim() && money == null) { setNote('That amount doesn\'t look right. Try something like 2.50, or leave it blank.'); return; }
    onSorted(flag.recallId, outcome, money);
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.topBar}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" style={styles.roundButton}>
          <Ionicons name="arrow-back" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Refund helper</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.title}>{flag.title}</Text>
          <Text style={type.small}>
            {[flag.publishedAt ? friendlyDate(flag.publishedAt) : null, flag.source ? sourceName(flag.source) : null].filter(Boolean).join(' · ')}
          </Text>
          {flag.productName ? <Text style={type.body}>{`Your product: ${flag.productName}`}</Text> : null}
          {recall && openRecall ? (
            <Pressable onPress={() => openRecall(recall)} accessibilityRole="button" style={styles.linkRow}>
              <Text style={styles.link}>See the recall in full</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.accent} />
            </Pressable>
          ) : null}
        </View>

        <View style={{ gap: space.sm }}>
          <Text style={type.label}>Your steps</Text>
          <View style={styles.card}>
            {steps.map((s, i) => (
              <View key={s} style={styles.step}>
                <View style={styles.stepNumber}><Text style={styles.stepNumberText}>{i + 1}</Text></View>
                <Text style={[type.body, { flex: 1, lineHeight: 21 }]}>{s}</Text>
              </View>
            ))}
          </View>
        </View>

        {flag.advice ? (
          <View style={{ gap: space.sm }}>
            <Text style={type.label}>What the notice says</Text>
            <View style={styles.card}>
              <Text style={[type.body, { lineHeight: 21 }]}>{flag.advice}</Text>
              {flag.businesses && flag.businesses.length ? (
                <Text style={type.small}>{`Named in the notice: ${flag.businesses.join(', ')}`}</Text>
              ) : null}
            </View>
          </View>
        ) : null}

        <View style={{ gap: space.sm }}>
          <Text style={type.label}>Message for the shop or maker</Text>
          <View style={styles.card}>
            <Text style={[type.small, { lineHeight: 19 }]}>Fill in what you know. It's added to the message, ready to send by email or text.</Text>
            <Field label="Where did you buy it?" value={shop} onChange={setShop} placeholder="e.g. Tesco Leeds" />
            <Field label="When? (optional)" value={bought} onChange={setBought} placeholder="e.g. 6 December" />
            <Field label="Batch code (optional)" value={batch} onChange={setBatch} placeholder="On the pack, near the date" />
            <View style={styles.preview}>
              <Text style={styles.previewText}>{message}</Text>
            </View>
            <Button label="Send or copy the message" icon="share-outline" onPress={share} />
            {flag.sourceUrl ? (
              <Button label="Open the official notice" kind="secondary" icon="open-outline" onPress={() => Linking.openURL(flag.sourceUrl).catch(() => {})} />
            ) : null}
          </View>
        </View>

        <View style={{ gap: space.sm }}>
          <Text style={type.label}>All sorted?</Text>
          <View style={styles.card}>
            <View style={{ gap: 8 }}>
              {OUTCOMES.map((o) => {
                const on = outcome === o.key;
                return (
                  <Pressable
                    key={o.key}
                    onPress={() => { setOutcome(o.key); setNote(null); }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    style={[styles.choice, on && styles.choiceOn]}
                  >
                    <Ionicons name={o.icon} size={20} color={on ? colors.accent : colors.muted} />
                    <Text style={[type.body, { flex: 1, fontWeight: on ? '700' : '500' }]}>{o.label}</Text>
                    <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={20} color={on ? colors.accent : colors.muted} />
                  </Pressable>
                );
              })}
            </View>
            {outcome === 'refund' ? (
              <Field label="How much did you get back? (optional)" value={amount} onChange={setAmount} placeholder="e.g. 2.50" keyboardType="decimal-pad" />
            ) : null}
            {note ? <Text style={[type.small, { color: colors.accentInk }]}>{note}</Text> : null}
            <Button label="Mark as sorted" icon="checkmark-circle-outline" onPress={done} />
            <Text style={[type.small, { textAlign: 'center' }]}>It moves to your recall history, kept on this phone.</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: space.sm },
  topTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  roundButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: space.xl, paddingBottom: 40, gap: space.xl },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: space.lg, gap: space.md },
  title: { fontSize: 20, lineHeight: 25, fontWeight: '700', color: colors.ink },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32 },
  link: { color: colors.accent, fontSize: 15, fontWeight: '600' },
  step: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  stepNumber: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  stepNumberText: { fontSize: 13, fontWeight: '800', color: colors.accentInk },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink },
  input: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong, paddingHorizontal: 12, fontSize: 16, color: colors.ink, backgroundColor: colors.bg },
  preview: { borderRadius: 12, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line, padding: 12 },
  previewText: { fontSize: 14, lineHeight: 20, color: colors.ink },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong },
  choiceOn: { borderColor: colors.accent, borderWidth: 2, backgroundColor: '#FFF7ED' },
});
