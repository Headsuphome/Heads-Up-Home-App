import React, { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { colors, radius, space, type } from '../theme';
import { Button } from '../components';
import { alreadyInCupboard, readReceipt } from '../receipt';

// Snap a receipt (Premium): the phone reads the photo itself with Google's on-device text reader,
// we list what was bought, and the person ticks what to add to their cupboard. The photo is
// deleted straight after reading and never leaves the phone.

let TextRecognition = null;
try {
  TextRecognition = require('@react-native-ml-kit/text-recognition').default; // eslint-disable-line global-require
} catch (e) {
  TextRecognition = null;
}
let FileApi = null;
try {
  FileApi = require('expo-file-system'); // eslint-disable-line global-require
} catch (e) {
  FileApi = null;
}

/** Deletes the photo once it's been read. */
function forget(uri) {
  try {
    const file = FileApi && FileApi.File ? new FileApi.File(uri) : null;
    if (file && file.exists) file.delete();
  } catch (e) { /* the phone clears its cache in time anyway */ }
}

let nextId = 1;

function Row({ item, onToggle, onRename, onDropBrand }) {
  return (
    <View style={[styles.row, !item.on && styles.rowOff]}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.on }}
        accessibilityLabel={`Add ${item.name}`}
        hitSlop={8}
        style={styles.tick}
      >
        <Ionicons name={item.on ? 'checkbox' : 'square-outline'} size={26} color={item.on ? colors.accent : colors.muted} />
      </Pressable>
      <View style={{ flex: 1, gap: 4 }}>
        <TextInput
          value={item.name}
          onChangeText={onRename}
          style={styles.name}
          accessibilityLabel="Product name"
          returnKeyType="done"
        />
        <View style={styles.tags}>
          {item.brand ? (
            <Pressable onPress={onDropBrand} style={styles.tag} accessibilityRole="button" accessibilityLabel={`Remove brand ${item.brand}`}>
              <Text style={styles.tagText}>{`${item.brand} own brand`}</Text>
              <Ionicons name="close" size={13} color={colors.muted} />
            </Pressable>
          ) : null}
          {item.qty > 1 ? <Text style={styles.meta}>{`× ${item.qty}`}</Text> : null}
          {item.price ? <Text style={styles.meta}>{item.price}</Text> : null}
          {item.have ? <Text style={[styles.meta, { color: colors.okInk }]}>Already in your cupboard</Text> : null}
        </View>
      </View>
    </View>
  );
}

export default function ReceiptScreen({ cupboard, onAddMany, onClose }) {
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [phase, setPhase] = useState('camera'); // 'camera' | 'reading' | 'review'
  const [shop, setShop] = useState(null);
  const [items, setItems] = useState([]);
  const [guesses, setGuesses] = useState(false);
  const [note, setNote] = useState(null);

  const chosen = items.filter((i) => i.on && i.name.trim().length >= 2);

  const snap = async () => {
    if (!camera.current || phase === 'reading') return;
    setPhase('reading');
    setNote(null);
    let uri = null;
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.85 });
      uri = photo && photo.uri;
      if (!TextRecognition) throw new Error('reader missing');
      const found = readReceipt(await TextRecognition.recognize(uri));
      if (found.shop) setShop(found.shop);
      const fresh = found.items
        .filter((f) => !items.some((i) => i.name.toLowerCase() === f.name.toLowerCase() && i.brand === f.brand))
        .map((f) => {
          const have = alreadyInCupboard(f, cupboard);
          return { ...f, id: nextId++, have, on: f.sure && !have };
        });
      if (!fresh.length) {
        setNote(items.length
          ? 'No new items in that photo. If that was the last part of the receipt, add your items below.'
          : 'We couldn\'t find any items in that photo. Lay the receipt flat in good light, fill the frame, and try again.');
        setPhase(items.length ? 'review' : 'camera');
        return;
      }
      setGuesses(fresh.every((f) => !f.sure));
      setItems((list) => [...list, ...fresh]);
      setPhase('review');
    } catch (e) {
      setNote(TextRecognition
        ? 'Something went wrong reading that photo. Please try again.'
        : 'Receipt reading isn\'t available in this version of the app. Please update Heads Up Home from Google Play.');
      setPhase(items.length ? 'review' : 'camera');
    } finally {
      if (uri) forget(uri);
    }
  };

  const change = (id, changes) => setItems((list) => list.map((i) => (i.id === id ? { ...i, ...changes } : i)));

  const add = () => {
    if (!chosen.length) { setNote('Tick at least one item to add.'); return; }
    onAddMany(chosen.map((i) => ({ name: i.name.trim(), brand: i.brand || null, barcode: null, via: 'receipt' })));
  };

  const restart = () => { setItems([]); setShop(null); setGuesses(false); setNote(null); setCameraReady(false); setPhase('camera'); };

  let body;
  if (phase === 'review') {
    body = (
      <View style={{ gap: space.md }}>
        <View style={styles.summary}>
          <Text style={type.heading}>{`Found ${items.length} ${items.length === 1 ? 'item' : 'items'}${shop ? ` from ${shop}` : ''}`}</Text>
          <Text style={[type.small, { lineHeight: 19 }]}>
            {guesses
              ? 'We couldn\'t line up the prices on this receipt, so these are our best guesses. Tick the ones that are products.'
              : 'Tills shorten names, so check each one reads like the product. Clear names help us match it to recalls. Tap a name to fix it.'}
          </Text>
        </View>
        {note ? <Text style={[type.small, { color: colors.accentInk }]}>{note}</Text> : null}
        <View style={styles.list}>
          {items.map((item, n) => (
            <View key={item.id} style={n ? styles.divider : null}>
              <Row
                item={item}
                onToggle={() => change(item.id, { on: !item.on })}
                onRename={(name) => change(item.id, { name })}
                onDropBrand={() => change(item.id, { brand: null })}
              />
            </View>
          ))}
        </View>
        <Button
          label={chosen.length ? `Add ${chosen.length} ${chosen.length === 1 ? 'item' : 'items'} to your cupboard` : 'Tick items to add them'}
          icon="add-circle-outline"
          onPress={add}
        />
        <Button label="Scan more of this receipt" kind="secondary" icon="camera-outline" onPress={() => { setNote(null); setCameraReady(false); setPhase('camera'); }} />
        <Pressable onPress={restart} accessibilityRole="button" style={styles.textButton}>
          <Text style={styles.textButtonText}>Start again with a different receipt</Text>
        </Pressable>
      </View>
    );
  } else if (!permission) {
    body = <ActivityIndicator style={{ marginTop: 60 }} color={colors.accent} />;
  } else if (!permission.granted) {
    body = (
      <View style={{ gap: space.md, paddingTop: space.lg }}>
        <View style={styles.bigIcon}><Ionicons name="receipt-outline" size={40} color={colors.accent} /></View>
        <Text style={[type.heading, { textAlign: 'center' }]}>Snap your receipt</Text>
        <Text style={[type.small, { textAlign: 'center', lineHeight: 19 }]}>
          Your phone reads the receipt itself. The photo is deleted straight after and never sent anywhere.
        </Text>
        {permission.canAskAgain ? (
          <Button label="Allow camera" icon="camera-outline" onPress={requestPermission} />
        ) : (
          <Button label="Open phone settings" icon="settings-outline" onPress={() => Linking.openSettings().catch(() => {})} />
        )}
        <Button label="Add items by hand instead" kind="secondary" onPress={onClose} />
      </View>
    );
  } else {
    const reading = phase === 'reading';
    body = (
      <View style={{ gap: space.md }}>
        <View style={styles.cameraBox}>
          <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" onCameraReady={() => setCameraReady(true)} />
          <View style={styles.frame} pointerEvents="none" />
          {reading ? (
            <View style={styles.reading}>
              <ActivityIndicator color="#FFFFFF" size="large" />
              <Text style={styles.readingText}>Reading your receipt…</Text>
            </View>
          ) : null}
        </View>
        {note ? <Text style={[type.small, { color: colors.accentInk }]}>{note}</Text> : null}
        <Text style={[type.small, { textAlign: 'center', lineHeight: 19 }]}>
          {items.length
            ? 'Now the next part of the receipt. Line it up and take another photo.'
            : 'Lay the receipt flat in good light and fill the frame. Long receipt? Do the top first, then the rest.'}
        </Text>
        <Button label={reading ? 'Reading…' : 'Take photo'} icon="camera" onPress={cameraReady && !reading ? snap : () => {}} />
        {items.length && !reading ? (
          <Button label={`Back to your list (${items.length})`} kind="secondary" icon="list-outline" onPress={() => setPhase('review')} />
        ) : null}
        <View style={styles.private}>
          <Ionicons name="lock-closed-outline" size={16} color={colors.muted} />
          <Text style={[type.small, { flex: 1 }]}>Read on your phone. The photo is deleted straight after and never sent anywhere.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.topBar}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={styles.roundButton}>
          <Ionicons name="close" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Snap a receipt</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {body}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: space.sm },
  topTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  roundButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: space.xl, paddingBottom: 40, gap: space.md },
  cameraBox: { height: 440, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#000000' },
  frame: { position: 'absolute', left: '10%', right: '10%', top: '5%', bottom: '5%', borderWidth: 3, borderColor: '#FB923C', borderRadius: 14 },
  reading: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(14,26,43,0.7)', alignItems: 'center', justifyContent: 'center', gap: 12 },
  readingText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  private: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  bigIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  summary: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: space.lg, gap: 6 },
  list: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  row: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 12 },
  rowOff: { opacity: 0.6 },
  tick: { paddingTop: 8 },
  name: { minHeight: 42, borderRadius: 10, borderWidth: 1, borderColor: colors.lineStrong, paddingHorizontal: 10, fontSize: 16, color: colors.ink, backgroundColor: colors.surface },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { fontSize: 12, fontWeight: '600', color: colors.muted },
  meta: { fontSize: 12, color: colors.muted },
  textButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  textButtonText: { color: colors.accent, fontSize: 15, fontWeight: '600' },
});
