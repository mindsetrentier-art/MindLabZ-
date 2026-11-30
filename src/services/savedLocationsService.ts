import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../firebase';
import { SavedWeatherLocation } from '../types/mapsWeather';

const LOCAL_STORAGE_KEY = 'mindlabz_saved_weather_locations_v1';

const DEFAULT_SAMPLE_LOCATIONS: SavedWeatherLocation[] = [
  {
    id: 'loc_paris',
    name: 'Paris',
    formattedAddress: 'Paris, Île-de-France, France',
    placeId: 'ChIJD7fiBh9u5kcRYJSMaMOCCwQ',
    latitude: 48.8566,
    longitude: 2.3522,
    isPinned: true,
  },
  {
    id: 'loc_tokyo',
    name: 'Tokyo',
    formattedAddress: 'Tokyo, Japon',
    placeId: 'ChIJ51cu8IcbXWARiRtXIothAS4',
    latitude: 35.6762,
    longitude: 139.6503,
    isPinned: false,
  },
];

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 120) || `loc_${Date.now()}`;
}

export function readLocalSavedLocations(): SavedWeatherLocation[] {
  if (typeof window === 'undefined') return DEFAULT_SAMPLE_LOCATIONS;
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return DEFAULT_SAMPLE_LOCATIONS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_SAMPLE_LOCATIONS;
  } catch {
    return DEFAULT_SAMPLE_LOCATIONS;
  }
}

export function writeLocalSavedLocations(locations: SavedWeatherLocation[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(locations.slice(0, 30)));
  } catch {
    // ignore storage quota failure
  }
}

export function subscribeToSavedLocations(
  userId: string | undefined | null,
  onUpdate: (locations: SavedWeatherLocation[]) => void
): () => void {
  if (!userId) {
    onUpdate(readLocalSavedLocations());
    return () => {};
  }

  const colRef = collection(db, 'users', userId, 'savedLocations');
  const q = query(colRef, orderBy('updatedAt', 'desc'));

  const unsubscribe = onSnapshot(
    q,
    (snap) => {
      const items: SavedWeatherLocation[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (typeof d.latitude === 'number' && typeof d.longitude === 'number') {
          items.push({
            id: d.id || docSnap.id,
            userId: d.userId,
            name: String(d.name || 'Lieu'),
            formattedAddress: String(d.formattedAddress || ''),
            placeId: String(d.placeId || ''),
            latitude: d.latitude,
            longitude: d.longitude,
            isPinned: Boolean(d.isPinned),
          });
        }
      });

      if (items.length === 0) {
        onUpdate(readLocalSavedLocations());
      } else {
        items.sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
        onUpdate(items);
      }
    },
    () => {
      onUpdate(readLocalSavedLocations());
    }
  );

  return unsubscribe;
}

export async function saveWeatherLocation(
  userId: string | undefined | null,
  input: Omit<SavedWeatherLocation, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<SavedWeatherLocation> {
  const latKey = Math.round(input.latitude * 1000);
  const lngKey = Math.round(input.longitude * 1000);
  const id = sanitizeId(input.id || `loc_${latKey}_${lngKey}`);

  const nextLoc: SavedWeatherLocation = {
    id,
    name: input.name.slice(0, 100) || 'Lieu sauvegardé',
    formattedAddress: (input.formattedAddress || '').slice(0, 200),
    placeId: (input.placeId || '').slice(0, 160),
    latitude: Number(input.latitude),
    longitude: Number(input.longitude),
    isPinned: Boolean(input.isPinned),
  };

  const existingLocal = readLocalSavedLocations();
  const mergedLocal = [nextLoc, ...existingLocal.filter((x) => x.id !== id)];
  writeLocalSavedLocations(mergedLocal);

  if (userId) {
    const docRef = doc(db, 'users', userId, 'savedLocations', id);
    await setDoc(
      docRef,
      {
        id,
        userId,
        name: nextLoc.name,
        formattedAddress: nextLoc.formattedAddress,
        placeId: nextLoc.placeId,
        latitude: nextLoc.latitude,
        longitude: nextLoc.longitude,
        isPinned: nextLoc.isPinned,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  return nextLoc;
}

export async function removeSavedWeatherLocation(
  userId: string | undefined | null,
  locationId: string
): Promise<void> {
  const existingLocal = readLocalSavedLocations();
  writeLocalSavedLocations(existingLocal.filter((x) => x.id !== locationId));

  if (userId) {
    const docRef = doc(db, 'users', userId, 'savedLocations', sanitizeId(locationId));
    await deleteDoc(docRef);
  }
}
