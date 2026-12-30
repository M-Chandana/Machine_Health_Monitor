import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, radius, space } from '@/theme';

import { Button } from './Button';

const MAX_NOTE_LENGTH = 500;

export function AcknowledgeForm({ onSubmit }: { onSubmit: (note: string) => void }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');

  if (!open) return <Button label="Acknowledge" onPress={() => setOpen(true)} />;
  return (
    <View style={styles.form}>
      <Text style={styles.label}>What did you find or do? (optional)</Text>
      <TextInput
        accessibilityLabel="Note"
        autoFocus
        maxLength={MAX_NOTE_LENGTH}
        multiline
        onChangeText={setNote}
        style={styles.input}
        value={note}
      />
      <Button label="Acknowledge alert" onPress={() => onSubmit(note)} />
      <Button label="Cancel" variant="outline" onPress={() => setOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.sm },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink },
  input: {
    minHeight: 80,
    borderWidth: 1,
    borderColor: colors.muted,
    borderRadius: radius,
    padding: space.sm,
    fontSize: 16,
    color: colors.ink,
    textAlignVertical: 'top',
  },
});
