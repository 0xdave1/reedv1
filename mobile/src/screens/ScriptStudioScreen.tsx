import React, { useEffect, useMemo, useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import {
  Alert,
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors, radii, spacing } from '../theme/tokens';
import {
  countWords,
  estimateReadingSeconds,
  formatReadingTime,
  type RootRoute,
  type ScriptRecord,
} from '../types/models';

interface ScriptLibraryProps {
  scripts: ScriptRecord[];
  wpm: number;
  onNavigate: (route: RootRoute) => void;
  onCreate: () => void;
  onSelectForEdit: (id: string) => void;
  onSelectForStudio: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ScriptLibraryScreen({
  scripts,
  wpm,
  onNavigate,
  onCreate,
  onSelectForEdit,
  onSelectForStudio,
  onDuplicate,
  onDelete,
}: ScriptLibraryProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return scripts;
    return scripts.filter(
      (s) => s.title.toLowerCase().includes(q) || s.content.toLowerCase().includes(q)
    );
  }, [scripts, query]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.heading}>Your scripts</Text>
        <Pressable style={styles.newBtn} onPress={onCreate}>
          <Text style={styles.newBtnText}>+ New</Text>
        </Pressable>
      </View>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search scripts by title or keyword"
        placeholderTextColor={colors.outline}
        style={styles.search}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              {query.trim() ? 'No matching scripts' : 'Your library is empty'}
            </Text>
            <Text style={styles.emptyBody}>
              {query.trim()
                ? 'Try another keyword or clear your search.'
                : 'Create a script to organize talks, lessons, and video outlines.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const est = formatReadingTime(estimateReadingSeconds(item.wordCount, wpm));
          return (
            <View style={styles.card}>
              <Pressable style={{ flex: 1 }} onPress={() => onSelectForStudio(item.id)}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.cardMeta}>
                  {item.wordCount} words · {est}
                </Text>
              </Pressable>
              <View style={styles.actions}>
                <Pressable style={styles.actionBtn} onPress={() => onSelectForEdit(item.id)}>
                  <Text style={styles.actionText}>Edit</Text>
                </Pressable>
                <Pressable style={styles.actionBtn} onPress={() => onDuplicate(item.id)}>
                  <Text style={styles.actionText}>Copy</Text>
                </Pressable>
                <Pressable
                  style={styles.actionBtn}
                  onPress={() =>
                    Alert.alert(
                      'Delete script?',
                      `Permanently remove "${item.title}"?`,
                      [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Delete', style: 'destructive', onPress: () => onDelete(item.id) },
                      ]
                    )
                  }
                >
                  <Text style={[styles.actionText, { color: colors.error }]}>Delete</Text>
                </Pressable>
              </View>
            </View>
          );
        }}
      />

      <View style={styles.tabBar}>
        {[
          { label: 'Home', route: 'home' as RootRoute, active: false },
          { label: 'Scripts', route: 'scripts' as RootRoute, active: true },
          { label: 'Studio', route: 'teleprompter-settings' as RootRoute, active: false },
          { label: 'Settings', route: 'settings' as RootRoute, active: false },
        ].map((tab) => (
          <Pressable key={tab.route} onPress={() => onNavigate(tab.route)} style={styles.tabItem}>
            <Text style={[styles.tabLabel, tab.active && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

interface ScriptEditorProps {
  script: ScriptRecord;
  wpm: number;
  onSave: (id: string, title: string, content: string) => Promise<void>;
  onBack: () => void;
  onPrepareStudio: () => void;
}

export function ScriptEditorScreen({
  script,
  wpm,
  onSave,
  onBack,
  onPrepareStudio,
}: ScriptEditorProps) {
  const [title, setTitle] = useState(script.title);
  const [content, setContent] = useState(script.content);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setTitle(script.title);
    setContent(script.content);
    setDirty(false);
  }, [script.id]);

  // Autosave to SQLite after 1.2s pause in typing
  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => {
      void onSave(script.id, title, content).then(() => setDirty(false));
    }, 1200);
    return () => clearTimeout(timer);
  }, [dirty, title, content, script.id, onSave]);

  const words = countWords(content);
  const est = formatReadingTime(estimateReadingSeconds(words, wpm));

  async function handlePasteClipboard() {
    const pasted = await Clipboard.getStringAsync();
    if (pasted.trim()) {
      setContent((prev) => (prev.trim() ? `${prev.trim()}\n\n${pasted.trim()}` : pasted.trim()));
      setDirty(true);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.editorHeader}>
        <Pressable onPress={onBack} hitSlop={10}>
          <Text style={styles.link}>← Back</Text>
        </Pressable>
        <Text style={styles.cardMeta}>{dirty ? 'Saving...' : 'Saved to SQLite'}</Text>
        <Pressable
          style={styles.newBtn}
          onPress={async () => {
            await onSave(script.id, title, content);
            setDirty(false);
          }}
        >
          <Text style={styles.newBtnText}>Save</Text>
        </Pressable>
      </View>

      <View style={styles.editorBody}>
        <TextInput
          value={title}
          onChangeText={(t) => {
            setTitle(t);
            setDirty(true);
          }}
          placeholder="Untitled script"
          placeholderTextColor={colors.outline}
          style={styles.editorTitle}
        />

        <View style={styles.metricsRow}>
          <Text style={styles.cardMeta}>
            {words} words · {est} read
          </Text>
          <Pressable
            onPress={async () => {
              await onSave(script.id, title, content);
              setDirty(false);
              onPrepareStudio();
            }}
          >
            <Text style={styles.link}>Prepare Studio →</Text>
          </Pressable>
        </View>

        <TextInput
          value={content}
          onChangeText={(c) => {
            setContent(c);
            setDirty(true);
          }}
          placeholder="Start writing or paste your script..."
          placeholderTextColor={colors.outline}
          multiline
          textAlignVertical="top"
          style={styles.editorInput}
        />
      </View>

      <View style={styles.editorFooter}>
        <Pressable style={styles.actionBtn} onPress={handlePasteClipboard}>
          <Text style={styles.actionText}>Paste clipboard</Text>
        </Pressable>
        <Pressable
          style={styles.actionBtn}
          onPress={() => {
            const cleaned = content.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
            setContent(cleaned);
            setDirty(true);
          }}
        >
          <Text style={styles.actionText}>Clean spacing</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  heading: { fontSize: 24, fontWeight: '700', color: colors.onSurface },
  newBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
  },
  newBtnText: { color: colors.onPrimary, fontSize: 13, fontWeight: '600' },
  search: {
    marginHorizontal: spacing.xl,
    marginBottom: spacing.md,
    backgroundColor: colors.surfaceLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.onSurface,
  },
  list: { paddingHorizontal: spacing.xl, paddingBottom: 90, gap: spacing.md },
  card: {
    backgroundColor: colors.surfaceLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.md,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: colors.onSurface },
  cardMeta: { fontSize: 12, color: colors.onSurfaceVariant, fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', gap: spacing.sm, paddingTop: spacing.xs },
  actionBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
  },
  actionText: { fontSize: 12, fontWeight: '600', color: colors.onSurface },
  empty: {
    backgroundColor: colors.surfaceLow,
    borderRadius: radii.lg,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: colors.onSurface },
  emptyBody: { fontSize: 14, color: colors.onSurfaceVariant, textAlign: 'center' },
  link: { fontSize: 14, fontWeight: '600', color: colors.primary },
  editorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  editorBody: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.lg, gap: spacing.md },
  editorTitle: { fontSize: 24, fontWeight: '700', color: colors.onSurface },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
    paddingBottom: spacing.sm,
  },
  editorInput: {
    flex: 1,
    fontSize: 17,
    lineHeight: 26,
    color: colors.onSurface,
  },
  editorFooter: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
    paddingVertical: spacing.md,
  },
  tabItem: { flex: 1, alignItems: 'center', minHeight: 44, justifyContent: 'center' },
  tabLabel: { fontSize: 12, fontWeight: '600', color: colors.onSurfaceVariant },
  tabLabelActive: { color: colors.primary },
});
