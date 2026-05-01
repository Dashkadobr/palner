export type WeekDay = {
  date: Date;
  isoDate: string;
};

export type WeekColumnSide = "left" | "right";

export type IsoDate = `${number}-${number}-${number}`;

export type NotesByDate = Record<IsoDate, string>;

export type NoteRecord = {
  id: string;
  user_key: string;
  date: IsoDate;
  content: string;
  created_at: string | null;
  updated_at: string | null;
};

export type NotesGetResponse = {
  notes: NoteRecord[];
};

export type NoteUpsertRequest = {
  date: IsoDate;
  content: string;
};
