import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';

import { API_URL } from '@/api/config';
import * as session from '@/auth/session';

import type { PhotoImageProps } from './PhotoImage';

/** Browser images cannot send a token, so the preview downloads the photo first. */
export function PhotoImage({ id, label, style }: PhotoImageProps) {
  const [uri, setUri] = useState<string | null>(null);

  useEffect(() => {
    let created: string | undefined;
    let closed = false;
    const headers = { Authorization: `Bearer ${session.get()?.access_token}` };
    fetch(`${API_URL}/photos/${id}`, { headers })
      .then((response) => (response.ok ? response.blob() : null))
      .then((blob) => {
        if (!blob || closed) return;
        created = URL.createObjectURL(blob);
        setUri(created);
      })
      .catch(() => undefined);
    return () => {
      closed = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [id]);

  if (!uri) return <View style={style} />;
  return <Image accessibilityLabel={label} resizeMode="contain" source={{ uri }} style={style} />;
}
