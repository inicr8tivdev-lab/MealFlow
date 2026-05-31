/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createClient } from '@supabase/supabase-js';

// Retrieve Supabase credentials securely using type casting to avoid Vite metadata typescript errors
const supabaseUrl = ((import.meta as any).env)?.VITE_SUPABASE_URL || '';
const supabaseAnonKey = ((import.meta as any).env)?.VITE_SUPABASE_ANON_KEY || '';

// Initialize Supabase Client if credentials are provided
export const supabaseClient = (supabaseUrl && supabaseAnonKey) 
  ? createClient(supabaseUrl, supabaseAnonKey) 
  : null;

// Bypass deep typescript recursive instantiation checks by creating an 'any' references handle
const sClient: any = supabaseClient;

// Log Supabase configuration state
if (sClient) {
  console.log("Supabase Client initialized successfully with connected cloud project URL.");
} else {
  console.warn("Supabase credentials not fully configured in environment secrets. Using fully persistent LocalStorage simulation layer.");
}

// Ensure local persistence for offline/unconfigured preview state
const STORAGE_PREFIX = "supabase_simulation_";
function getLocalCollection(collectionName: string): any[] {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + collectionName);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error(`Failed to read simulated collection ${collectionName}:`, e);
    return [];
  }
}

function saveLocalCollection(collectionName: string, items: any[]) {
  try {
    localStorage.setItem(STORAGE_PREFIX + collectionName, JSON.stringify(items));
  } catch (e) {
    console.error(`Failed to save simulated collection ${collectionName}:`, e);
  }
}

// Seed the local simulated collection with initial menu items matching the design specifications if empty
function seedSimulatedDbIfEmpty() {
  const existingUsers = getLocalCollection('users');
  if (existingUsers.length === 0) {
    // Inject initial vendor demo accounts
    const initialVendors = [
      {
        uid: "vendor_ekiti_gourmet_id_1",
        email: "abiola@gourmetkitchen.ng",
        role: "vendor",
        name: "Abiola Ojo",
        restaurantName: "The Ekiti Gourmet Kitchen",
        balance: 1250.00,
        createdAt: new Date().toISOString()
      },
      {
        uid: "vendor_ado_native_id_2",
        email: "dipo@nativecooks.ng",
        role: "vendor",
        name: "Oladipo Alao",
        restaurantName: "Ado Native Eats",
        balance: 440.00,
        createdAt: new Date().toISOString()
      }
    ];
    saveLocalCollection('users', initialVendors);
  }

  const existingMeals = getLocalCollection('menu_items');
  if (existingMeals.length === 0) {
    const initialMeals = [
      {
        id: "meal_jollof",
        name: "Party Jollof Rice Special",
        price: 3500,
        description: "Smoky firewood Jollof rice served with grilled chicken, fried plantain (dodo), and salad.",
        image: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?auto=format&fit=crop&q=80&w=600",
        badge: "Spicy 🌶️",
        isSubscription: true,
        vendorId: "vendor_ekiti_gourmet_id_1",
        vendorName: "The Ekiti Gourmet Kitchen"
      },
      {
        id: "meal_egusi",
        name: "Pounded Yam & Egusi Soup",
        price: 4200,
        description: "Smooth pounded yam with rich Egusi soup containing assorted meats (shaki, beef, ponmo).",
        image: "https://images.unsplash.com/photo-1627308595229-7830a5c91f9f?auto=format&fit=crop&q=80&w=600",
        badge: "Chef Choice",
        isSubscription: true,
        vendorId: "vendor_ekiti_gourmet_id_1",
        vendorName: "The Ekiti Gourmet Kitchen"
      },
      {
        id: "meal_catfish",
        name: "Grilled Catfish (Full)",
        price: 8500,
        description: "Freshly caught and grilled catfish seasoned with local Ekiti spices and herbs.",
        image: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&q=80&w=600",
        badge: null,
        isSubscription: false,
        vendorId: "vendor_ekiti_gourmet_id_1",
        vendorName: "The Ekiti Gourmet Kitchen"
      },
      {
        id: "side_dodo",
        name: "Extra Sweet Fried Dodo (Plantain)",
        price: 600,
        description: "Perfectly ripened, sweet, golden fried plantain cuts.",
        image: "https://images.unsplash.com/photo-1564951434112-64d74cc2a2d7?auto=format&fit=crop&q=80&w=600",
        badge: "Popular",
        isSubscription: false,
        vendorId: "vendor_ekiti_gourmet_id_1",
        vendorName: "The Ekiti Gourmet Kitchen"
      },
      {
        id: "drink_zobo",
        name: "Zobo Special",
        price: 500,
        description: "Traditional hibiscus flower tea spiced with ginger, pineapple extracts, and cloves.",
        image: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&q=80&w=600",
        badge: "Ice Cold ❄️",
        isSubscription: false,
        vendorId: "vendor_ekiti_gourmet_id_1",
        vendorName: "The Ekiti Gourmet Kitchen"
      }
    ];
    saveLocalCollection('menu_items', initialMeals);
  }
}

seedSimulatedDbIfEmpty();

// --- EMULATION SCHEMAS FOR DROP-IN INTEROPERABILITY ---

export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
}

export type AuthListener = (user: User | null) => void;
const authListeners = new Set<AuthListener>();

// Simulated Active Session
let currentSimulatedUser: User | null = null;
const savedUser = localStorage.getItem("supabase_session_user");
if (savedUser) {
  try {
    currentSimulatedUser = JSON.parse(savedUser);
  } catch (e) {
    currentSimulatedUser = null;
  }
}

export const auth = {
  get currentUser() {
    return currentSimulatedUser;
  }
};

export const db = {}; // Mock marker representing database reference object

// Real connection state tracking
let isOffline = false;
const connectionListeners = new Set<(offline: boolean) => void>();

export function isDatabaseOffline() {
  return isOffline;
}

export function onConnectionStatusChange(listener: (offline: boolean) => void) {
  connectionListeners.add(listener);
  listener(isOffline);
  return () => {
    connectionListeners.delete(listener);
  };
}

// Authentication management with fallbacks
export function onAuthStateChanged(authInstance: any, callback: AuthListener) {
  // If actual Supabase client is active, sync its auth state
  if (sClient) {
    const { data: { subscription } } = sClient.auth.onAuthStateChange((event: string, session: any) => {
      if (session?.user) {
        const u: User = {
          uid: session.user.id,
          email: session.user.email ?? '',
          displayName: session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || ''
        };
        currentSimulatedUser = u;
        callback(u);
      } else {
        currentSimulatedUser = null;
        callback(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  } else {
    authListeners.add(callback);
    callback(currentSimulatedUser);
    return () => {
      authListeners.delete(callback);
    };
  }
}

function triggerAuthChanged(user: User | null) {
  currentSimulatedUser = user;
  if (user) {
    localStorage.setItem("supabase_session_user", JSON.stringify(user));
  } else {
    localStorage.removeItem("supabase_session_user");
  }
  authListeners.forEach(l => l(user));
}

// Sign up and Log in functions
export async function registerWithEmailAndPassword(email: string, password: string, displayName: string) {
  if (sClient) {
    const { data, error } = await sClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: displayName
        }
      }
    });
    if (error) throw error;
    if (data.user) {
      const u: User = {
        uid: data.user.id,
        email: data.user.email ?? '',
        displayName: displayName
      };
      return u;
    }
    throw new Error("Failed to register using Supabase Auth.");
  } else {
    // Simulate register
    const uid = "usr_" + Math.random().toString(36).substring(2, 11);
    const u: User = {
      uid,
      email,
      displayName
    };
    triggerAuthChanged(u);
    return u;
  }
}

export async function loginWithEmailAndPassword(email: string, password: string) {
  if (sClient) {
    const { data, error } = await sClient.auth.signInWithPassword({
      email,
      password
    });
    if (error) throw error;
    if (data.user) {
      const u: User = {
        uid: data.user.id,
        email: data.user.email ?? '',
        displayName: data.user.user_metadata?.full_name || email.split('@')[0] || ''
      };
      return u;
    }
    throw new Error("Invalid Supabase login session.");
  } else {
    // Simulation check: search corresponding users
    const users = getLocalCollection('users');
    const match = users.find(u => u.email?.toLowerCase().trim() === email.toLowerCase().trim());
    const matchedName = match ? match.name : email.split('@')[0];
    const uid = match ? match.uid : "usr_" + Math.random().toString(36).substring(2, 11);
    
    const u: User = {
      uid,
      email,
      displayName: matchedName
    };
    triggerAuthChanged(u);
    return u;
  }
}

export async function loginWithGoogle() {
  if (sClient) {
    const { data, error } = await sClient.auth.signInWithOAuth({
      provider: 'google'
    });
    if (error) throw error;
    return null;
  } else {
    // Simulate Login
    const uid = "g_usr_" + Math.random().toString(36).substring(2, 11);
    const u: User = {
      uid,
      email: "google.user@example.com",
      displayName: "Ekiti Foodie Local"
    };
    triggerAuthChanged(u);
    return u;
  }
}

export async function logoutUser() {
  if (sClient) {
    await sClient.auth.signOut();
  }
  triggerAuthChanged(null);
}

// --- CLOUD FIRESTORE SIMULATED WRAPPERS ROUTED TO SUPABASE ---
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function handleFirestoreError(error: unknown, op: OperationType, path: string | null) {
  console.warn(`Supabase compatibility logs [OPL: ${op}, PATH: ${path}]:`, error);
  throw error;
}

// Wrapper Reference representing documents
export interface DocumentReference {
  path: string;
  collectionName: string;
  id: string;
}

export function doc(dbInstance: any, collectionName: string, id: string): DocumentReference {
  return {
    path: `${collectionName}/${id}`,
    collectionName,
    id
  };
}

export function collection(dbInstance: any, collectionName: string) {
  return {
    path: collectionName,
    collectionName
  };
}

export interface QueryConstraint {
  field: string;
  operator: string;
  value: any;
}

export function where(field: string, operator: string, value: any): QueryConstraint {
  return { field, operator, value };
}

export interface CollectionQuery {
  collectionName: string;
  constraints: QueryConstraint[];
}

export function query(collectionRef: any, ...constraints: QueryConstraint[]): CollectionQuery {
  return {
    collectionName: collectionRef.collectionName,
    constraints
  };
}

// Live subscriptions collection listener triggers
const activeDatabaseListeners = new Set<{
  collectionName: string;
  onNext: (snapshot: any) => void;
  queryConstraints?: QueryConstraint[];
}>();

// Poll/Update change watcher to trigger listeners
function notifyDatabaseChanges(collectionName: string) {
  const collectionData = getLocalCollection(collectionName);
  activeDatabaseListeners.forEach((listener) => {
    if (listener.collectionName === collectionName) {
      let filtered = [...collectionData];
      if (listener.queryConstraints) {
        for (const c of listener.queryConstraints) {
          if (c.operator === '==') {
            filtered = filtered.filter(item => item[c.field] === c.value);
          }
        }
      }
      
      listener.onNext({
        empty: filtered.length === 0,
        forEach: (callback: (docSnap: any) => void) => {
          filtered.forEach(item => {
            callback({
              id: item.id || item.uid,
              data: () => item
            });
          });
        }
      });
    }
  });
}

// Core DB operations mapped to Postgres or simulated local collections
export async function getDoc(docRef: DocumentReference) {
  const col = docRef.collectionName;
  const id = docRef.id;

  if (sClient) {
    try {
      // Maps doc retrieval to Supabase Table query
      const pKey = col === 'users' ? 'uid' : 'id';
      const { data, error } = await sClient.from(col).select('*').eq(pKey, id).maybeSingle();
      if (error) throw error;
      
      return {
        exists: () => !!data,
        id,
        data: () => data
      };
    } catch (err) {
      console.warn(`Supabase actual query failed for ${docRef.path}, trying local cache...`, err);
    }
  }

  // Fallback to Sim storage
  const list = getLocalCollection(col);
  const match = list.find(item => (item.id === id || item.uid === id));
  return {
    exists: () => !!match,
    id,
    data: () => match
  };
}

export async function getDocs(queryObj: any) {
  const col = queryObj.collectionName;
  const constraints = queryObj.constraints || [];

  if (sClient) {
    try {
      let qBuilder = sClient.from(col).select('*');
      for (const c of constraints) {
        if (c.operator === '==') {
          qBuilder = qBuilder.eq(c.field, c.value);
        }
      }
      const { data, error } = await qBuilder;
      if (error) throw error;

      return {
        empty: !data || data.length === 0,
        forEach: (callback: (doc: any) => void) => {
          data?.forEach((row: any) => {
            callback({
              id: row.id || row.uid,
              data: () => row
            });
          });
        }
      };
    } catch (err) {
      console.warn(`Supabase actual getDocs failed for ${col}, trying local cache...`, err);
    }
  }

  // Fallback translation
  let list = getLocalCollection(col);
  for (const c of constraints) {
    if (c.operator === '==') {
      list = list.filter(item => item[c.field] === c.value);
    }
  }

  return {
    empty: list.length === 0,
    forEach: (callback: (doc: any) => void) => {
      list.forEach((item: any) => {
        callback({
          id: item.id || item.uid,
          data: () => item
        });
      });
    }
  };
}

export async function setDoc(docRef: DocumentReference, data: any, options?: any) {
  const col = docRef.collectionName;
  const id = docRef.id;
  const record = { ...data, [col === 'users' ? 'uid' : 'id']: id };

  if (sClient) {
    try {
      const { error } = await sClient.from(col).upsert(record);
      if (error) throw error;
    } catch (err) {
      console.warn(`Supabase actual setDoc fails for ${docRef.path}, keeping simulated storage in sync:`, err);
    }
  }

  // Save to Simulated DB
  let list = getLocalCollection(col);
  const index = list.findIndex(item => (item.id === id || item.uid === id));
  if (index !== -1) {
    list[index] = { ...list[index], ...record };
  } else {
    list.push(record);
  }
  saveLocalCollection(col, list);
  notifyDatabaseChanges(col);
}

export async function updateDoc(docRef: DocumentReference, data: any) {
  const col = docRef.collectionName;
  const id = docRef.id;

  if (sClient) {
    try {
      const pKey = col === 'users' ? 'uid' : 'id';
      const { error } = await sClient.from(col).update(data).eq(pKey, id);
      if (error) throw error;
    } catch (err) {
      console.warn(`Supabase actual updateDoc fails for ${docRef.path}, keeping simulated storage in sync:`, err);
    }
  }

  // Local storage update
  let list = getLocalCollection(col);
  const index = list.findIndex(item => (item.id === id || item.uid === id));
  if (index !== -1) {
    list[index] = { ...list[index], ...data };
    saveLocalCollection(col, list);
    notifyDatabaseChanges(col);
  } else {
    throw new Error(`Document ${id} does not exist in local collection ${col}`);
  }
}

export async function deleteDoc(docRef: DocumentReference) {
  const col = docRef.collectionName;
  const id = docRef.id;

  if (sClient) {
    try {
      const pKey = col === 'users' ? 'uid' : 'id';
      const { error } = await sClient.from(col).delete().eq(pKey, id);
      if (error) throw error;
    } catch (err) {
      console.warn(`Supabase actual deleteDoc fails for ${docRef.path}:`, err);
    }
  }

  let list = getLocalCollection(col);
  const filtered = list.filter(item => !(item.id === id || item.uid === id));
  saveLocalCollection(col, filtered);
  notifyDatabaseChanges(col);
}

// Live snapshot listener emulation
export function onSnapshot(
  queryOrRef: any,
  onNext: (snapshot: any) => void,
  onError?: (error: any) => void
) {
  const collectionName = queryOrRef.collectionName || queryOrRef.path;
  const constraints = queryOrRef.constraints || [];

  const listenerObj = {
    collectionName,
    onNext,
    queryConstraints: constraints.length > 0 ? constraints : undefined
  };

  activeDatabaseListeners.add(listenerObj);

  // Initial trigger
  setTimeout(() => {
    let list = getLocalCollection(collectionName);
    if (constraints.length > 0) {
      constraints.forEach((c: any) => {
        if (c.operator === '==') {
          list = list.filter(item => item[c.field] === c.value);
        }
      });
    }

    onNext({
      empty: list.length === 0,
      forEach: (callback: (doc: any) => void) => {
        list.forEach((item: any) => {
          callback({
            id: item.id || item.uid,
            data: () => item
          });
        });
      }
    });
  }, 50);

  // If Supabase realtime is active, subscribe to changes
  let supabaseSub: any = null;
  if (sClient) {
    supabaseSub = sClient
      .channel(`${collectionName}_db_changes`)
      .on('postgres_changes', { event: '*', filter: undefined, schema: 'public', table: collectionName }, () => {
        // Trigger live local syncer update
        setTimeout(async () => {
          try {
            const freshDocs = await getDocs(queryOrRef);
            onNext(freshDocs);
          } catch (e) {
            console.warn("Supabase onSnapshot subscription error poll: ", e);
          }
        }, 300);
      })
      .subscribe();
  }

  // De-register function (unsub)
  return () => {
    activeDatabaseListeners.delete(listenerObj);
    if (supabaseSub && sClient) {
      sClient.removeChannel(supabaseSub);
    }
  };
}
