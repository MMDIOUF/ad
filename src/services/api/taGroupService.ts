export type TAType = 'CATI' | 'F2F';

const KEY = 'ta_group_type_v1';

type Store = Record<string, TAType>; // taId -> type

function load(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) as Store : {};
  } catch { return {}; }
}
function save(s: Store) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
}

export const taGroupService = {
  getTAType(taId: string): TAType | undefined {
    const s = load();
    return s[taId];
  },
  setTAType(taId: string, type: TAType | undefined) {
    const s = load();
    if (!type) { delete s[taId]; save(s); return; }
    s[taId] = type; // exclusif par clé taId
    save(s);
  },
  listByType(type: TAType): string[] {
    const s = load();
    return Object.keys(s).filter(id => s[id] === type);
  },
  all(): Store {
    return load();
  }
};

export default taGroupService;
