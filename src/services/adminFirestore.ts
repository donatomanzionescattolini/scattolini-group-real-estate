import {
    collection,
    deleteDoc,
    doc,
    DocumentData,
    FirestoreError,
    onSnapshot,
    QueryDocumentSnapshot,
    QuerySnapshot,
    setDoc,
    Unsubscribe,
} from 'firebase/firestore';
import {db} from '../config/firebase';
import {AdminAgent, AdminArea, AdminProject} from '../admin/AdminContext';

interface FirestoreSnapshot {
    projects: AdminProject[];
    areas: AdminArea[];
    agents: AdminAgent[];
}

function ensureDb() {
    if (!db) throw new Error('Firestore is unavailable because Firebase config is missing.');
    return db;
}

function normalizeDoc<T extends { id: string }>(id: string, data: Record<string, unknown>): T {
    return {...(data as T), id: (data.id as string | undefined) ?? id};
}

function sanitizeForFirestore(value: unknown): unknown {
    if (value === undefined || typeof value === 'function') return null;
    if (Array.isArray(value)) return value.map(sanitizeForFirestore).filter((v) => v !== null);
    if (value && typeof value === 'object') {
        const out: Record<string, unknown> = {};
        for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
            const clean = sanitizeForFirestore(item);
            if (clean !== null) out[key] = clean;
        }
        return out;
    }
    return value;
}

export function subscribeAdminFirestore(
    onData: (snapshot: FirestoreSnapshot) => void,
    onError: (message: string) => void,
): Unsubscribe {
    const database = ensureDb();

    let projects: AdminProject[] = [];
    let areas: AdminArea[] = [];
    let agents: AdminAgent[] = [];

    const emit = () => onData({projects, areas, agents});

    const unsubs: Unsubscribe[] = [];
    unsubs.push(onSnapshot(
        collection(database, 'desarrollos'),
        (snap: QuerySnapshot<DocumentData>) => {
            projects = snap.docs.map((d: QueryDocumentSnapshot<DocumentData>) => normalizeDoc<AdminProject>(d.id, d.data()));
            emit();
        },
        (error: FirestoreError) => onError(`Firestore read failed for desarrollos: ${error.message}`),
    ));
    unsubs.push(onSnapshot(
        collection(database, 'areas'),
        (snap: QuerySnapshot<DocumentData>) => {
            areas = snap.docs.map((d: QueryDocumentSnapshot<DocumentData>) => normalizeDoc<AdminArea>(d.id, d.data()));
            emit();
        },
        (error: FirestoreError) => onError(`Firestore read failed for areas: ${error.message}`),
    ));
    unsubs.push(onSnapshot(
        collection(database, 'agents'),
        (snap: QuerySnapshot<DocumentData>) => {
            agents = snap.docs.map((d: QueryDocumentSnapshot<DocumentData>) => normalizeDoc<AdminAgent>(d.id, d.data()));
            emit();
        },
        (error: FirestoreError) => onError(`Firestore read failed for agents: ${error.message}`),
    ));

    return () => {
        for (const unsub of unsubs) unsub();
    };
}

export async function saveProjectToFirestore(project: AdminProject) {
    const database = ensureDb();
    await setDoc(doc(database, 'desarrollos', project.id), sanitizeForFirestore(project) as Record<string, unknown>, {merge: true});
}

export async function deleteProjectFromFirestore(id: string) {
    const database = ensureDb();
    await deleteDoc(doc(database, 'desarrollos', id));
}

export async function saveAreaToFirestore(area: AdminArea) {
    const database = ensureDb();
    await setDoc(doc(database, 'areas', area.id), sanitizeForFirestore(area) as Record<string, unknown>, {merge: true});
}

export async function deleteAreaFromFirestore(id: string) {
    const database = ensureDb();
    await deleteDoc(doc(database, 'areas', id));
}

export async function saveAgentToFirestore(agent: AdminAgent) {
    const database = ensureDb();
    await setDoc(doc(database, 'agents', agent.id), sanitizeForFirestore(agent) as Record<string, unknown>, {merge: true});
}

export async function deleteAgentFromFirestore(id: string) {
    const database = ensureDb();
    await deleteDoc(doc(database, 'agents', id));
}
