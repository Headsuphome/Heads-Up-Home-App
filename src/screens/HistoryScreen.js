import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, space, type } from '../theme';
import { EmptyState } from '../components';
import { friendlyDate } from '../logic';
import { OUTCOMES, historyTotals, outcomeLabel, pounds } from '../refund';

// Recall history (Premium): recalls you've said you have, what's left to sort out, and how each
// one was sorted, with the money you've had back. Kept on this phone.

export default function HistoryScreen({ prefs, recallsById, onBack, openRefund, onReopen }) {
  const open = prefs.flagged || [];
  const history = prefs.history || [];
  const totals = historyTotals(history);

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.topBar}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" style={styles.roundButton}>
          <Ionicons name="arrow-back" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Recall history</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={styles.statNumber}>{open.length}</Text>
            <Text style={styles.statLabel}>to sort out</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statNumber}>{totals.sorted}</Text>
            <Text style={styles.statLabel}>sorted</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statNumber}>{pounds(totals.moneyBack)}</Text>
            <Text style={styles.statLabel}>money back</Text>
          </View>
        </View>

        {open.length ? (
          <View style={{ gap: space.sm }}>
            <Text style={type.label}>To sort out</Text>
            <View style={styles.list}>
              {open.map((f, i) => {
                const recall = recallsById[f.recallId];
                return (
                  <Pressable key={f.recallId} onPress={() => openRefund(f.recallId)} accessibilityRole="button" style={[styles.row, i > 0 && styles.divider]}>
                    <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}>
                      <Ionicons name="alert-circle-outline" size={22} color={colors.accent} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.rowTitle} numberOfLines={2}>{recall ? recall.title : f.title}</Text>
                      <Text style={[styles.rowMeta, { color: colors.accentInk }]}>Get refund help</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {history.length ? (
          <View style={{ gap: space.sm }}>
            <Text style={type.label}>Sorted</Text>
            <View style={styles.list}>
              {history.map((h, i) => {
                const o = OUTCOMES.find((x) => x.key === h.outcome);
                return (
                  <View key={h.recallId} style={[styles.row, i > 0 && styles.divider]}>
                    <View style={[styles.icon, { backgroundColor: colors.okSoft }]}>
                      <Ionicons name={o ? o.icon : 'checkmark-done-outline'} size={20} color={colors.ok} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.rowTitle} numberOfLines={2}>{h.title}</Text>
                      <Text style={styles.rowMeta}>
                        {[outcomeLabel(h.outcome), h.amount ? pounds(h.amount) : null, h.sortedAt ? friendlyDate(h.sortedAt) : null].filter(Boolean).join(' · ')}
                      </Text>
                    </View>
                    <Pressable onPress={() => onReopen(h.recallId)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Put ${h.title} back on the to sort out list`} style={styles.undo}>
                      <Text style={styles.undoText}>Undo</Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        {!open.length && !history.length ? (
          <EmptyState
            icon="time-outline"
            title="Nothing here yet"
            body={'When a recall affects you, tap "I have this" on it. It appears here with step-by-step help to get your money back.'}
          />
        ) : (
          <Text style={[type.small, { textAlign: 'center', lineHeight: 19 }]}>
            Your recall history is kept on this phone. Deleting your data clears it.
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: space.sm },
  topTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  roundButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: space.xl, paddingBottom: 40, gap: space.xl },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, paddingVertical: 14, alignItems: 'center', gap: 2 },
  statNumber: { fontSize: 22, fontWeight: '800', color: colors.ink },
  statLabel: { fontSize: 12, color: colors.muted },
  list: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 56 },
  divider: { borderTopWidth: 1, borderTopColor: '#EEF1F4' },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 15, color: colors.ink, fontWeight: '600' },
  rowMeta: { fontSize: 13, color: colors.muted },
  undo: { minHeight: 36, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: colors.lineStrong, justifyContent: 'center' },
  undoText: { fontSize: 13, fontWeight: '600', color: colors.ink },
});
