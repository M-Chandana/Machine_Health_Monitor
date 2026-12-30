import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';

import { API_URL, isDemo } from '@/api/config';
import * as session from '@/auth/session';

import type { PhotoImageProps } from './PhotoImage';

async function loadPhoto(id: number): Promise<Blob | null> {
  const token = session.get()?.access_token;
  if (isDemo) return (await import('@/demo')).demo.handle(`/photos/${id}`, { token }) as Blob;
  const headers = { Authorization: `Bearer ${token}` };
  const response = await fetch(`${API_URL}/photos/${id}`, { headers });
  return response.ok ? response.blob() : null;
}

/** Browser images cannot send a token, so the preview downloads the photo first. */
export function PhotoImage({ id, label, style }: PhotoImageProps) {
  const [uri, setUri] = useState<string | null>(null);

  useEffect(() => {
    let created: string | undefined;
    let closed = false;
    loadPhoto(id)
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
