import {remapMediaContent} from '../config/media';
/* eslint-disable react-refresh/only-export-components */
import {onAuthStateChanged, signInWithEmailAndPassword, signOut, User} from 'firebase/auth';
import {createContext, ReactNode, useContext, useEffect, useMemo, useState} from 'react';
import {auth, firebaseConfigError, firebaseConfigured} from '../config/firebase';
import {agents as staticAgents} from '../data/agents';
import {areas as staticAreas} from '../data/areas';
import {projects as staticProjects} from '../data/projects';
import {Agent, Area, Project} from '../data/types';
import {
    deleteAgentFromFirestore,
    deleteAreaFromFirestore,
    deleteProjectFromFirestore,
    saveAgentToFirestore,
    saveAreaToFirestore,
    saveProjectToFirestore,
    subscribeAdminFirestore,
} from '../services/adminFirestore';

type MediaMode = 'dropbox' | 'upload';
type BackendMode = 'firestore' | 'local';

export interface AdminProject extends Project {
    mediaSource?: MediaMode;
    mediaToolkitUrl?: string;
    sourceUrls?: string[];
    helpfulLinks?: string[];
}

export interface AdminArea extends Area {
    mediaSource?: MediaMode;
    mediaToolkitUrl?: string;
    sourceUrls?: string[];
    helpfulLinks?: string[];
}

export interface AdminAgent extends Agent {
    mediaSource?: MediaMode;
    mediaToolkitUrl?: string;
    sourceUrls?: string[];
    helpfulLinks?: string[];
}

interface AdminContentSnapshot {
    projects: AdminProject[];
    areas: AdminArea[];
    agents: AdminAgent[];
}

interface AdminContextValue extends AdminContentSnapshot {
    featuredProjects: AdminProject[];
    isAuthenticated: boolean;
    isLoadingContent: boolean;
    backendMode: BackendMode;
    backendError: string | null;
    loginError: string | null;
    login: (email: string, password: string) => Promise<boolean>;
    logout: () => Promise<void>;
    upsertProject: (project: AdminProject) => Promise<void>;
    deleteProject: (id: string) => Promise<void>;
    upsertArea: (area: AdminArea) => Promise<void>;
    deleteArea: (id: string) => Promise<void>;
    upsertAgent: (agent: AdminAgent) => Promise<void>;
    deleteAgent: (id: string) => Promise<void>;
    resetAdminContent: () => Promise<void>;
}

const CONTENT_STORAGE_KEY = 'scattolini-admin-content-v1';
const AUTH_STORAGE_KEY = 'scattolini-admin-auth-v1';
const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL as string | undefined) ?? 'admin@scattolinigroup.com';
const ADMIN_PASSWORD = (import.meta.env.VITE_ADMIN_PASSWORD as string | undefined) ?? 'admin123!';
const HIDDEN_PROJECT_IDS = new Set(['spectre']);

const AdminContext = createContext<AdminContextValue | null>(null);

function cloneStaticContent(): AdminContentSnapshot {
    return {
        projects: JSON.parse(JSON.stringify(staticProjects)),
        areas: JSON.parse(JSON.stringify(staticAreas)),
        agents: JSON.parse(JSON.stringify(staticAgents)),
    };
}

function computeAreaProjectCounts(areas: AdminArea[], projects: AdminProject[]): AdminArea[] {
    return areas.map((area) => ({
        ...area,
        projectCount: projects.filter((project) => project.areaId === area.id).length,
    }));
}

function sanitizeContent(snapshot: AdminContentSnapshot): AdminContentSnapshot {
    snapshot = remapMediaContent(snapshot);
    const areaIds = new Set(snapshot.areas.map((area) => area.id));
    const projects = snapshot.projects
        .filter((project) => !HIDDEN_PROJECT_IDS.has(project.id))
        .filter((project) => areaIds.size === 0 || areaIds.has(project.areaId))
        .map((project) => {
            const areaMatch = snapshot.areas.find((area) => area.id === project.areaId);
            return {
                ...project,
                areaName: areaMatch ? areaMatch.name : project.areaName,
            };
        });

    const normalizedAreas = computeAreaProjectCounts(snapshot.areas, projects);
    return {projects, areas: normalizedAreas, agents: snapshot.agents};
}

function loadContentFromStorage(): AdminContentSnapshot {
    const fallback = cloneStaticContent();
    if (typeof window === 'undefined') return fallback;
    try {
        const raw = window.localStorage.getItem(CONTENT_STORAGE_KEY);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw) as AdminContentSnapshot;
        if (!parsed || !Array.isArray(parsed.projects) || !Array.isArray(parsed.areas) || !Array.isArray(parsed.agents)) {
            return fallback;
        }
        return sanitizeContent(parsed);
    } catch {
        return fallback;
    }
}

function loadAuthFromStorage(): boolean {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(AUTH_STORAGE_KEY) === '1';
}

export function AdminProvider({children}: { children: ReactNode }) {
    const [content, setContent] = useState<AdminContentSnapshot>(() => loadContentFromStorage());
    const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => loadAuthFromStorage());
    const [isLoadingContent, setIsLoadingContent] = useState<boolean>(firebaseConfigured);
    const [loginError, setLoginError] = useState<string | null>(null);
    const [backendError, setBackendError] = useState<string | null>(firebaseConfigError);
    const [backendMode, setBackendMode] = useState<BackendMode>(firebaseConfigured ? 'firestore' : 'local');

    useEffect(() => {
        window.localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(content));
    }, [content]);

    useEffect(() => {
        if (isAuthenticated) window.localStorage.setItem(AUTH_STORAGE_KEY, '1');
        else window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }, [isAuthenticated]);

    useEffect(() => {
        if (!firebaseConfigured || !auth) return;
        const unsub = onAuthStateChanged(auth, (user: User | null) => {
            setIsAuthenticated(Boolean(user));
        });
        return () => unsub();
    }, []);

    useEffect(() => {
        if (!firebaseConfigured) {
            setBackendMode('local');
            setIsLoadingContent(false);
            return;
        }

        setBackendMode('firestore');
        const unsub = subscribeAdminFirestore(
            (snapshot) => {
                const allEmpty = snapshot.projects.length === 0 && snapshot.areas.length === 0 && snapshot.agents.length === 0;
                if (allEmpty) {
                    setContent((current) => sanitizeContent(current));
                } else {
                    setContent(sanitizeContent(snapshot));
                }
                setBackendError(null);
                setIsLoadingContent(false);
            },
            (message) => {
                setBackendError(message);
                setBackendMode('local');
                setIsLoadingContent(false);
            },
        );

        return () => unsub();
    }, []);

    const value = useMemo<AdminContextValue>(() => {
        const updateLocal = (next: AdminContentSnapshot) => setContent(sanitizeContent(next));

        const runWrite = async (action: () => Promise<void>) => {
            try {
                await action();
                setBackendError(null);
            } catch (error) {
                const message = error instanceof Error ? error.message : 'Unknown persistence error.';
                setBackendError(message);
            }
        };

        return {
            ...content,
            featuredProjects: content.projects.filter((project) => project.featured),
            isAuthenticated,
            isLoadingContent,
            backendMode,
            backendError,
            loginError,
            login: async (email: string, password: string) => {
                if (firebaseConfigured && auth) {
                    try {
                        await signInWithEmailAndPassword(auth, email.trim(), password);
                        setIsAuthenticated(true);
                        setLoginError(null);
                        return true;
                    } catch (error) {
                        const message = error instanceof Error ? error.message : 'Unknown authentication error.';
                        setLoginError(`Firebase login failed: ${message}`);
                        return false;
                    }
                }

                const normalizedEmail = email.trim().toLowerCase();
                if (normalizedEmail === ADMIN_EMAIL.trim().toLowerCase() && password === ADMIN_PASSWORD) {
                    setIsAuthenticated(true);
                    setLoginError(null);
                    return true;
                }
                setLoginError('Invalid credentials. Configure Firebase Auth or VITE_ADMIN_EMAIL/VITE_ADMIN_PASSWORD.');
                return false;
            },
            logout: async () => {
                if (firebaseConfigured && auth) {
                    try {
                        await signOut(auth);
                    } catch (error) {
                        setBackendError(error instanceof Error ? error.message : 'Failed to sign out.');
                    }
                }
                setIsAuthenticated(false);
            },
            upsertProject: async (project: AdminProject) => {
                const next = {
                    ...content,
                    projects: content.projects.some((item) => item.id === project.id)
                        ? content.projects.map((item) => (item.id === project.id ? project : item))
                        : [...content.projects, project],
                };
                updateLocal(next);
                if (firebaseConfigured) await runWrite(() => saveProjectToFirestore(project));
            },
            deleteProject: async (id: string) => {
                updateLocal({
                    ...content,
                    projects: content.projects.filter((project) => project.id !== id),
                });
                if (firebaseConfigured) await runWrite(() => deleteProjectFromFirestore(id));
            },
            upsertArea: async (area: AdminArea) => {
                const next = {
                    ...content,
                    areas: content.areas.some((item) => item.id === area.id)
                        ? content.areas.map((item) => (item.id === area.id ? area : item))
                        : [...content.areas, area],
                };
                updateLocal(next);
                if (firebaseConfigured) await runWrite(() => saveAreaToFirestore(area));
            },
            deleteArea: async (id: string) => {
                const removedProjects = content.projects.filter((project) => project.areaId === id).map((project) => project.id);
                updateLocal({
                    ...content,
                    areas: content.areas.filter((area) => area.id !== id),
                    projects: content.projects.filter((project) => project.areaId !== id),
                });
                if (firebaseConfigured) {
                    await runWrite(async () => {
                        await deleteAreaFromFirestore(id);
                        await Promise.all(removedProjects.map((projectId) => deleteProjectFromFirestore(projectId)));
                    });
                }
            },
            upsertAgent: async (agent: AdminAgent) => {
                const next = {
                    ...content,
                    agents: content.agents.some((item) => item.id === agent.id)
                        ? content.agents.map((item) => (item.id === agent.id ? agent : item))
                        : [...content.agents, agent],
                };
                updateLocal(next);
                if (firebaseConfigured) await runWrite(() => saveAgentToFirestore(agent));
            },
            deleteAgent: async (id: string) => {
                updateLocal({
                    ...content,
                    agents: content.agents.filter((agent) => agent.id !== id),
                });
                if (firebaseConfigured) await runWrite(() => deleteAgentFromFirestore(id));
            },
            resetAdminContent: async () => {
                const reset = cloneStaticContent();
                updateLocal(reset);
            },
        };
    }, [backendError, backendMode, content, isAuthenticated, isLoadingContent, loginError]);

    return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdminContent() {
    const context = useContext(AdminContext);
    if (!context) throw new Error('useAdminContent must be used inside AdminProvider');
    return context;
}
