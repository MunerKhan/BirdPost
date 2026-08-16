export type Profile = {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  onboarding_completed: boolean;
  created_at: string;
};

export type Nest = {
  user_id: string;
  label: string;
  city: string;
  latitude: number;
  longitude: number;
};

export type Friend = {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  nest_city: string | null;
};

export type FriendRequest = {
  id: string;
  sender_id: string;
  sender_username: string;
  sender_display_name: string;
  created_at: string;
};

export type MessageRow = {
  id: string;
  sender_id: string;
  recipient_id: string;
  bird_type: string;
  origin_label: string;
  origin_city: string;
  origin_latitude: number;
  origin_longitude: number;
  destination_label: string;
  destination_city: string;
  destination_latitude: number;
  destination_longitude: number;
  distance_km: number;
  sent_at: string;
  arrives_at: string;
  notified_at: string | null;
  sender?: Pick<Profile, 'id' | 'username' | 'display_name'> | null;
  recipient?: Pick<Profile, 'id' | 'username' | 'display_name'> | null;
};
