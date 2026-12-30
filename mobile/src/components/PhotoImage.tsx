import { useState } from 'react';
import { Image, type ImageStyle, type StyleProp } from 'react-native';

import { refreshAccessToken } from '@/api/authorized';
import { API_URL } from '@/api/config';
import * as session from '@/auth/session';

export type PhotoImageProps = { id: number; label: string; style: StyleProp<ImageStyle> };

/** Photos are private, so the image is loaded with the user's access token. */
export function PhotoImage({ id, label, style }: PhotoImageProps) {
  const [token, setToken] = useState(() => session.get()?.access_token);
  const [retried, setRetried] = useState(false);

  const retry = () => {
    if (retried) return;
    setRetried(true);
    refreshAccessToken().then(setToken, () => undefined);
  };

  return (
    <Image
      accessibilityLabel={label}
      onError={retry}
      resizeMode="contain"
      source={{ uri: `${API_URL}/photos/${id}`, headers: { Authorization: `Bearer ${token}` } }}
      style={style}
    />
  );
}
