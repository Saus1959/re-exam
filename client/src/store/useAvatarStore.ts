import { create } from "zustand";

interface AvatarStore {
  userId: string | null;
  profilePictureUrl: string | null | undefined;
  setProfilePicture: (userId: string, newUrl: string | null) => void;
  reset: () => void;
}

export const useAvatarStore = create<AvatarStore>()((set) => ({
  userId: null,
  profilePictureUrl: undefined,
  setProfilePicture: (userId, newUrl) =>
    set({ userId, profilePictureUrl: newUrl }),
  reset: () => set({ userId: null, profilePictureUrl: undefined }),
}));
