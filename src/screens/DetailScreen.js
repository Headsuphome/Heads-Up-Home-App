import React, { useEffect, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import PhotoViewer from '../PhotoViewer';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, space, type } from '../theme';
import { Badge, Button } from '../components';
import { badgeFor, categoryLabel, firstBarcode, friendlyDate, sourceName } from '../logic';
import { foodPhotoForBarcode } from '../api';

/** The official photo if we have one; otherwise, for food with a barcode, Open Food Facts. */
function usePhoto(recall) {
  const [photo, setPhoto] = useState(recall.imageUrl ? { uri: recall.imageUrl, credit: 'Photo from the official notice' } : null);
  useEffect(() => {
    let live = true;
    if (recall.imageUrl) {
      setPhoto({ uri: recall.imageUrl, credit: 'Photo from the official notice' });
      return undefined;
    }
    setPhoto(null);
    const code = recall.source === 'fsa' || recall.source === 'fss' ? firstBarcode(recall) : null;
    if (code) {
      foodPhotoForBarcode(code).then((uri) => {
        if (live && uri) setPhoto({ uri, credit: 'Photo: Open Food Facts, matched by barcode. Packaging may have changed.' });
      });
    }
    return () => { live = false; };
  }, [recall.id]);
  return [photo, setPhoto];
}

function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Fact({ label, value }) {
  if (!value) return null;
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

export default function DetailScreen({ recall, match, onBack, onHaveIt, onNotMine }) {
  const badge = badgeFor(recall);
  const products = recall.products.length ? recall.products : [{ name: recall.title, batchCodes: [] }];
  const [photo, setPhoto] = usePhoto(recall);
  const [viewing, setViewing] = useState(false);

  const share = () => {
    Share.share({ message: `${recall.title}\n\nCheck if you have this: ${recall.sourceUrl}\n\nShared from Heads Up Home, UK recall alerts.` }).catch(() => {});
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.topBar}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" style={styles.roundButton}>
          <Ionicons name="chevron-back" size={22} color={colors.ink} />
        </Pressable>
        <Pressable onPress={share} accessibilityRole="button" accessibilityLabel="Share this recall" style={styles.roundButton}>
          <Ionicons name="share-outline" size={20} color={colors.ink} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          <Badge text={badge.text} tone={badge.tone} />
          {recall.categories.slice(0, 2).map((c) => <Badge key={c} text={categoryLabel(c)} tone="info" />)}
        </View>
        <Text style={styles.title}>{recall.title}</Text>
        <Text style={type.small}>{friendlyDate(recall.publishedAt)} · {sourceName(recall.source)}</Text>

        {photo ? (
          <View style={styles.photoBox}>
            <Pressable
              onPress={() => setViewing(true)}
              accessibilityRole="imagebutton"
              accessibilityLabel={`Photo of ${recall.title}. Tap to see it full screen and zoom in.`}
              style={({ pressed }) => pressed && { opacity: 0.85 }}
            >
              <Image
                source={{ uri: photo.uri }}
                style={styles.photo}
                resizeMode="contain"
                onError={() => setPhoto(null)}
              />
              <View style={styles.enlarge} pointerEvents="none">
                <Ionicons name="expand-outline" size={16} color="#FFFFFF" />
                <Text style={styles.enlargeText}>Tap to enlarge</Text>
              </View>
            </Pressable>
            <Text style={styles.photoCredit}>{photo.credit}</Text>
            <PhotoViewer
              uri={photo.uri}
              visible={viewing}
              onClose={() => setViewing(false)}
              label={`Photo of ${recall.title}`}
              credit={photo.credit}
            />
          </View>
        ) : null}

        {recall.documentUrl ? (
          <Pressable onPress={() => Linking.openURL(recall.documentUrl)} accessibilityRole="link" style={styles.photosLink}>
            <Ionicons name="images-outline" size={20} color={colors.ink} />
            <Text style={styles.photosLinkText}>{photo ? 'More photos and details (PDF)' : 'View official photos (PDF)'}</Text>
            <Ionicons name="open-outline" size={16} color={colors.muted} />
          </Pressable>
        ) : null}

        {match ? (
          <View style={styles.matchNote}>
            <Ionicons name="alert-circle" size={20} color={colors.accent} />
            <Text style={styles.matchText}>
              This may match <Text style={{ fontWeight: '700' }}>{match.item.name}</Text> in your cupboard. Check the details below against your pack.
            </Text>
          </View>
        ) : null}

        {recall.summary ? (
          <Section title="What's wrong">
            <Text style={styles.body}>{recall.summary}</Text>
          </Section>
        ) : null}

        <Section title="Check your pack">
          {products.map((p, i) => (
            <View key={`${p.name}-${i}`} style={[styles.product, i > 0 && styles.productDivider]}>
              <Text style={[styles.body, { fontWeight: '600' }]}>{p.name}</Text>
              <View style={styles.facts}>
                <Fact label="Pack size" value={p.packSize} />
                <Fact label="Batch code" value={p.batchCodes && p.batchCodes.length ? p.batchCodes.join(', ') : null} />
                <Fact label={recall.source === 'mhra' || recall.source === 'vmd' ? 'Expiry' : 'Best before'} value={p.bestBefore ? p.bestBefore.replace(/^Expiry:\s*/, '') : null} />
                <Fact label="Use by" value={p.useBy} />
                <Fact label="Barcode" value={p.barcode} />
              </View>
              {p.batchNotes ? <Text style={[type.small, { lineHeight: 19 }]}>{p.batchNotes}</Text> : null}
            </View>
          ))}
        </Section>

        {recall.advice ? (
          <Section title="What to do">
            <Text style={styles.body}>{recall.advice}</Text>
          </Section>
        ) : null}

        {recall.source === 'vmd' ? (
          <View style={[styles.medicineNote, { backgroundColor: '#F3E8DF' }]}>
            <Ionicons name="paw-outline" size={20} color="#8A4B1F" />
            <Text style={[styles.medicineText, { color: '#6B3A17' }]}>
              Don't stop or change your pet's medicine without talking to your vet first. They can check whether your pack is affected.
            </Text>
          </View>
        ) : null}

        {recall.source === 'mhra' ? (
          <View style={styles.medicineNote}>
            <Ionicons name="medkit-outline" size={20} color="#0F766E" />
            <Text style={styles.medicineText}>
              {recall.alertType === 'field-safety-notice' || recall.alertType === 'safety-alert'
                ? "Don't stop using a medical device you rely on without talking to your pharmacist, doctor, nurse or the clinic that gave it to you."
                : "Don't stop taking a prescribed medicine without talking to your pharmacist, doctor or nurse first. They can check whether your pack is affected."}
            </Text>
          </View>
        ) : null}

        {recall.source === 'eu' ? (
          <View style={[styles.medicineNote, { backgroundColor: '#E0E7FF' }]}>
            <Ionicons name="globe-outline" size={20} color="#3730A3" />
            <Text style={[styles.medicineText, { color: '#312E81' }]}>
              This is an EU warning, not a UK recall. The product was reported as dangerous in the EU. Products like it are often sold in the UK too, especially online, so check the brand, model and barcode.
            </Text>
          </View>
        ) : null}

        <Pressable onPress={() => Linking.openURL(recall.sourceUrl)} accessibilityRole="link" style={styles.sourceLink}>
          <Text style={styles.sourceText}>Read the official notice</Text>
          <Ionicons name="open-outline" size={16} color={colors.accent} />
        </Pressable>
        <Text style={[type.small, { lineHeight: 18 }]}>
          {recall.source === 'eu'
            ? `Source: ${sourceName(recall.source)}. Heads Up Home is an independent app and isn't connected to the European Commission or the UK government.`
            : `Source: ${sourceName(recall.source)}. Contains public sector information licensed under the Open Government Licence v3.0. Heads Up Home is an independent app and isn't connected to the government.`}
        </Text>
      </ScrollView>

      <View style={styles.actions}>
        <Button label="I have this" icon="hand-left-outline" onPress={() => onHaveIt(recall)} style={{ flex: 1 }} />
        <Button label="Not mine" kind="secondary" onPress={() => onNotMine(recall)} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: space.sm },
  roundButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: space.xl, paddingBottom: 24, gap: 14 },
  title: { fontSize: 26, lineHeight: 31, fontWeight: '700', color: colors.ink, letterSpacing: -0.3 },
  photoBox: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: space.md, gap: space.sm },
  photo: { width: '100%', height: 220, borderRadius: radius.sm, backgroundColor: '#FFFFFF' },
  photoCredit: { fontSize: 12, color: colors.muted },
  enlarge: {
    position: 'absolute', right: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(17,24,39,0.72)',
  },
  enlargeText: { fontSize: 12, fontWeight: '600', color: '#FFFFFF' },
  photosLink: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface },
  photosLinkText: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.ink },
  matchNote: { flexDirection: 'row', gap: 10, backgroundColor: colors.accentSoft, borderRadius: radius.md, padding: 14 },
  matchText: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.accentInk },
  section: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: space.lg, gap: space.sm },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
  body: { fontSize: 15, lineHeight: 21, color: '#374151' },
  product: { gap: space.sm },
  productDivider: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space.md, marginTop: space.xs },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  fact: { backgroundColor: colors.bg, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, minWidth: '47%', flexGrow: 1 },
  factLabel: { fontSize: 12, color: colors.muted },
  factValue: { fontSize: 15, fontWeight: '600', color: colors.ink },
  medicineNote: { flexDirection: 'row', gap: 10, backgroundColor: '#CCFBF1', borderRadius: radius.md, padding: 14 },
  medicineText: { flex: 1, fontSize: 14, lineHeight: 20, color: '#115E59' },
  sourceLink: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  sourceText: { fontSize: 15, fontWeight: '600', color: colors.accent },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.md, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.line },
});
