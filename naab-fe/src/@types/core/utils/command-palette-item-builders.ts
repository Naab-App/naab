import type { CommandPaletteItem } from '@/constants/core/command-palette';

export interface CommandPalettePatientSummary {
  id: string;
  fullName: string;
  customId?: string | null;
}

export interface CommandPaletteStaffMemberSummary {
  id: string;
  user: {
    name: string;
    email: string;
  };
  role: string;
}

export interface BuildEntityItemsParams<T> {
  items: T[];
  idPrefix: string;
  limit?: number;
  icon: CommandPaletteItem['icon'];
  onSelect: (item: T) => void;
  onOpenSubLevel?: (item: T) => void;
  getItemId: (item: T) => string;
  getLabel: (item: T) => string;
  getKeywords: (item: T) => string[];
}

export interface BuildPatientItemsParams {
  patients: CommandPalettePatientSummary[];
  idPrefix: string;
  limit?: number;
  onSelect: (patient: CommandPalettePatientSummary) => void;
  onOpenSubLevel?: (patient: CommandPalettePatientSummary) => void;
}

export interface BuildStaffItemsParams {
  staffMembers: CommandPaletteStaffMemberSummary[];
  idPrefix: string;
  limit?: number;
  onSelect: (member: CommandPaletteStaffMemberSummary) => void;
}

export interface TabCommandPaletteConfig<TTab extends string> {
  idPrefix: string;
  tabs: Array<{ tab: TTab; labelKey: string }>;
  icon: CommandPaletteItem['icon'];
  onSelectTab: (tab: TTab) => void;
  onPrefetchTab?: (tab: TTab) => void;
}
