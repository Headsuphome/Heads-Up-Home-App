import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, space, type } from '../theme';
import { Button, RecallCard } from '../components';
import { searchAllWords } from '../api';
import { ITEM_TYPES, checksFor, itemType, sortResults, wordsFrom } from '../secondhand';

// Second-hand checker (Premium): before buying a pram, car seat, toy or charger second-hand,
// search every recall we hold for it, and show what to check for that kind of item.

export default function SecondHandScreen({ onClose, openRecall, onWatch }) {
  const [kind, setKind] = useState(null);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { exact, related, brand, model, kind }
  const [note, setNote] = useState(null);
  const [watched, setWatched] = useState(false);

  const check = async () => {
    const brandWords = wordsFrom(brand);
    const modelWords = wordsFrom(model).filter((w) => !brandWords.includes(w));
    if (!kind) { setNote('Choose what you\'re buying first.'); return; }
    if (!brandWords.length) { setNote('Type the brand. It\'s usually on a label or the box.'); return; }
    setNote(null);
    setBusy(true);
    setWatched(false);
    try {
      const [withModel, brandOnly] = await Promise.all([
        modelWords.length ? searchAllWords([...brandWords, ...modelWords].slice(0, 4)) : Promise.resolve([]),
        searchAllWords(brandWords),
      ]);
      const sorted = sortResults([...withModel, ...brandOnly], { key: kind, brandWords, modelWords });
      setResult({ ...sorted, brand: brand.trim(), model: model.trim(), kind });
    } catch (e) {
      setNote('We couldn\'t reach the recall list just now. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const reset = () => { setResult(null); setWatched(false); setNote(null); };

  const watch = () => {
    if (!result || watched) return;
    const t = itemType(result.kind);
    onWatch({ name: result.model || t.label, brand: result.brand || null, barcode: null });
    setWatched(true);
  };

  const what = result ? [result.brand, result.model].filter(Boolean).join(' ') : '';

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.topBar}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={styles.roundButton}>
          <Ionicons name="close" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Second-hand checker</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!result ? (
          <>
            <Text style={[type.body, { lineHeight: 22 }]}>
              Buying a pram, car seat, toy or charger second-hand? Check it hasn't been recalled before you hand over any money.
            </Text>

            <View style={{ gap: space.sm }}>
              <Text style={type.label}>What are you buying?</Text>
              <View style={styles.kinds}>
                {ITEM_TYPES.map((t) => {
                  const on = kind === t.key;
                  return (
                    <Pressable
                      key={t.key}
                      onPress={() => { setKind(t.key); setNote(null); }}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      style={[styles.kind, on && styles.kindOn]}
                    >
                      <Ionicons name={t.icon} size={20} color={on ? colors.accent : colors.muted} />
                      <Text style={[styles.kindText, on && { color: colors.accentInk, fontWeight: '700' }]}>{t.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.card}>
              <View style={{ gap: 4 }}>
                <Text style={styles.label}>Brand</Text>
                <TextInput value={brand} onChangeText={setBrand} placeholder="e.g. Silver Cross" placeholderTextColor="#6B7280" style={styles.input} accessibilityLabel="Brand" autoCorrect={false} />
              </View>
              <View style={{ gap: 4 }}>
                <Text style={styles.label}>Model (if you know it)</Text>
                <TextInput value={model} onChangeText={setModel} placeholder="e.g. Pop 2" placeholderTextColor="#6B7280" style={styles.input} accessibilityLabel="Model" autoCorrect={false} returnKeyType="search" onSubmitEditing={check} />
              </View>
              {note ? <Text style={[type.small, { color: colors.accentInk }]}>{note}</Text> : null}
              {busy ? (
                <View style={styles.busy}><ActivityIndicator color={colors.accent} /><Text style={type.small}>Checking every recall…</Text></View>
              ) : (
                <Button label="Check for recalls" icon="search" onPress={check} />
              )}
            </View>
            <Text style={[type.small, { lineHeight: 19 }]}>
              We search UK recalls and EU safety warnings going back up to two years.
            </Text>
          </>
        ) : (
          <>
            {result.exact.length ? (
              <View style={[styles.verdict, styles.verdictBad]}>
                <Ionicons name="warning" size={24} color="#991B1B" />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.verdictTitle, { color: '#991B1B' }]}>{`${result.exact.length === 1 ? 'A recall' : `${result.exact.length} recalls`} found for ${what}`}</Text>
                  <Text style={[type.body, { color: '#7F1D1D' }]}>Check the model number and batch on the item against each notice. If it matches, don't buy it unless the seller can show it's been fixed.</Text>
                </View>
              </View>
            ) : (
              <View style={[styles.verdict, styles.verdictGood]}>
                <Ionicons name="checkmark-circle" size={24} color={colors.ok} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.verdictTitle, { color: colors.okInk }]}>{`No recalls found for ${what}`}</Text>
                  <Text style={[type.body, { color: colors.okInk }]}>
                    {result.model
                      ? 'That\'s a good sign. Recalls are sometimes listed under a slightly different name, so check the label too.'
                      : 'Add the model for a closer check. It\'s usually on a label underneath or inside.'}
                  </Text>
                </View>
              </View>
            )}

            {result.exact.map((r) => <RecallCard key={r.id} recall={r} onPress={() => openRecall(r)} />)}

            {result.related.length ? (
              <View style={{ gap: space.sm }}>
                <Text style={type.label}>{`Other ${itemType(result.kind).label.toLowerCase()} recalls from ${result.brand}`}</Text>
                <Text style={type.small}>Probably a different product, but worth a look.</Text>
                {result.related.slice(0, 8).map((r) => <RecallCard key={r.id} recall={r} onPress={() => openRecall(r)} />)}
              </View>
            ) : null}

            <View style={{ gap: space.sm }}>
              <Text style={type.label}>Before you buy</Text>
              <View style={styles.card}>
                {checksFor(result.kind).map((c, i) => (
                  <View key={c} style={styles.step}>
                    <View style={styles.stepNumber}><Text style={styles.stepNumberText}>{i + 1}</Text></View>
                    <Text style={[type.body, { flex: 1, lineHeight: 21 }]}>{c}</Text>
                  </View>
                ))}
              </View>
            </View>

            {watched ? (
              <View style={[styles.verdict, styles.verdictGood]}>
                <Ionicons name="checkmark-circle" size={22} color={colors.ok} />
                <Text style={[type.body, { flex: 1, color: colors.okInk }]}>Added to your cupboard. We'll tell you if it's ever recalled.</Text>
              </View>
            ) : (
              <Button label="Bought it? Add it to your cupboard" icon="add-circle-outline" onPress={watch} />
            )}
            <Button label="Check something else" kind="secondary" icon="search" onPress={reset} />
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
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface },
  kindOn: { borderColor: colors.accent, borderWidth: 2, backgroundColor: '#FFF7ED' },
  kindText: { fontSize: 14, color: colors.ink },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: space.lg, gap: space.md },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink },
  input: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong, paddingHorizontal: 12, fontSize: 16, color: colors.ink, backgroundColor: colors.bg },
  busy: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  verdict: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', padding: space.lg, borderRadius: radius.lg },
  verdictBad: { backgroundColor: '#FEE2E2' },
  verdictGood: { backgroundColor: colors.okSoft },
  verdictTitle: { fontSize: 17, fontWeight: '800' },
  step: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  stepNumber: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  stepNumberText: { fontSize: 13, fontWeight: '800', color: colors.accentInk },
});
