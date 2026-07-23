import {FormEvent, useMemo, useState} from 'react';
import {AdminAgent, AdminArea, AdminProject, useAdminContent} from '../admin/AdminContext';
import {fileExtension, uploadBrowserFileToS3} from '../admin/s3BrowserUpload';
import {extractPageData} from '../admin/webImport';
import {LocaleString} from '../data/types';

type EditorTab = 'projects' | 'areas' | 'agents';

function emptyLocale(): LocaleString {
    return {en: '', es: ''};
}

function splitLines(value: string): string[] {
    return value.split('\n').map((line) => line.trim()).filter(Boolean);
}

function joinLines(values: LocaleString[]): string {
    return values.map((value) => `${value.en} | ${value.es}`).join('\n');
}

function parseLocaleLineItems(raw: string): LocaleString[] {
    return splitLines(raw).map((line) => {
        const [en = '', es = ''] = line.split('|').map((part) => part.trim());
        return {en, es};
    });
}

function mergeUniqueStrings(existing: string[] | undefined, incoming: string[] | undefined): string[] {
    return [...new Set([...(existing ?? []), ...(incoming ?? [])].filter(Boolean))];
}

function toSlug(value: string): string {
    return value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80);
}

function defaultProject(areaId: string, areaName: string): AdminProject {
    return {
        id: '',
        name: '',
        areaId,
        areaName,
        tagline: emptyLocale(),
        description: emptyLocale(),
        amenities: [],
        features: [],
        image: '',
        thumbnail: '',
        type: 'luxury',
        status: 'pre-construction',
        featured: false,
        gallery: [],
        mediaToolkitUrl: '',
        sourceUrls: [],
        helpfulLinks: [],
    };
}

function defaultArea(): AdminArea {
    return {
        id: '',
        name: '',
        tagline: emptyLocale(),
        description: emptyLocale(),
        image: '',
        bannerImage: '',
        projectCount: 0,
        gallery: [],
        mediaToolkitUrl: '',
        sourceUrls: [],
        helpfulLinks: [],
    };
}

function defaultAgent(): AdminAgent {
    return {
        id: '',
        firstName: '',
        lastName: '',
        role: emptyLocale(),
        phone: '',
        email: '',
        photo: '',
        mediaToolkitUrl: '',
        sourceUrls: [],
        helpfulLinks: [],
    };
}

export default function EditorPage() {
    const {
        projects,
        areas,
        agents,
        upsertProject,
        deleteProject,
        upsertArea,
        deleteArea,
        upsertAgent,
        deleteAgent,
        logout,
        resetAdminContent,
    } = useAdminContent();

    const [tab, setTab] = useState<EditorTab>('projects');
    const [selectedProjectId, setSelectedProjectId] = useState<string>('new');
    const [selectedAreaId, setSelectedAreaId] = useState<string>('new');
    const [selectedAgentId, setSelectedAgentId] = useState<string>('new');
    const [projectDraft, setProjectDraft] = useState<AdminProject>(() => defaultProject(areas[0]?.id ?? '', areas[0]?.name ?? ''));
    const [areaDraft, setAreaDraft] = useState<AdminArea>(() => defaultArea());
    const [agentDraft, setAgentDraft] = useState<AdminAgent>(() => defaultAgent());
    const [amenitiesRaw, setAmenitiesRaw] = useState('');
    const [featuresRaw, setFeaturesRaw] = useState('');
    const [projectGalleryRaw, setProjectGalleryRaw] = useState('');
    const [areaGalleryRaw, setAreaGalleryRaw] = useState('');
    const [projectSourceRaw, setProjectSourceRaw] = useState('');
    const [areaSourceRaw, setAreaSourceRaw] = useState('');
    const [agentSourceRaw, setAgentSourceRaw] = useState('');
    const [projectLinksRaw, setProjectLinksRaw] = useState('');
    const [areaLinksRaw, setAreaLinksRaw] = useState('');
    const [agentLinksRaw, setAgentLinksRaw] = useState('');
    const [importUrl, setImportUrl] = useState('');
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [errorMessages, setErrorMessages] = useState<string[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [isImporting, setIsImporting] = useState(false);

    const sortedAreas = useMemo(() => [...areas].sort((a, b) => a.name.localeCompare(b.name)), [areas]);
    const sortedProjects = useMemo(() => [...projects].sort((a, b) => a.name.localeCompare(b.name)), [projects]);
    const sortedAgents = useMemo(() => [...agents].sort((a, b) => `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`)), [agents]);

    const clearMessages = () => {
        setStatusMessage(null);
        setErrorMessages([]);
    };

    const appendError = (message: string) => setErrorMessages((current) => [...current, message]);

    const loadProjectDraft = (nextId: string) => {
        clearMessages();
        setSelectedProjectId(nextId);
        if (nextId === 'new') {
            const firstArea = sortedAreas[0];
            const draft = defaultProject(firstArea?.id ?? '', firstArea?.name ?? '');
            setProjectDraft(draft);
            setAmenitiesRaw('');
            setFeaturesRaw('');
            setProjectGalleryRaw('');
            setProjectSourceRaw('');
            setProjectLinksRaw('');
            return;
        }

        const selected = sortedProjects.find((project) => project.id === nextId);
        if (!selected) return;
        setProjectDraft(selected);
        setAmenitiesRaw(joinLines(selected.amenities));
        setFeaturesRaw(joinLines(selected.features));
        setProjectGalleryRaw((selected.gallery ?? []).join('\n'));
        setProjectSourceRaw((selected.sourceUrls ?? []).join('\n'));
        setProjectLinksRaw((selected.helpfulLinks ?? []).join('\n'));
    };

    const loadAreaDraft = (nextId: string) => {
        clearMessages();
        setSelectedAreaId(nextId);
        if (nextId === 'new') {
            setAreaDraft(defaultArea());
            setAreaGalleryRaw('');
            setAreaSourceRaw('');
            setAreaLinksRaw('');
            return;
        }
        const selected = sortedAreas.find((area) => area.id === nextId);
        if (!selected) return;
        setAreaDraft(selected);
        setAreaGalleryRaw((selected.gallery ?? []).join('\n'));
        setAreaSourceRaw((selected.sourceUrls ?? []).join('\n'));
        setAreaLinksRaw((selected.helpfulLinks ?? []).join('\n'));
    };

    const loadAgentDraft = (nextId: string) => {
        clearMessages();
        setSelectedAgentId(nextId);
        if (nextId === 'new') {
            setAgentDraft(defaultAgent());
            setAgentSourceRaw('');
            setAgentLinksRaw('');
            return;
        }
        const selected = sortedAgents.find((agent) => agent.id === nextId);
        if (!selected) return;
        setAgentDraft(selected);
        setAgentSourceRaw((selected.sourceUrls ?? []).join('\n'));
        setAgentLinksRaw((selected.helpfulLinks ?? []).join('\n'));
    };

    const onAutoImport = async () => {
        clearMessages();
        const url = importUrl.trim();
        if (!url) {
            appendError('Enter a source URL before importing.');
            return;
        }

        setIsImporting(true);
        const result = await extractPageData(url);
        setIsImporting(false);

        if (!result.ok) {
            appendError(`Auto-import failed: ${result.error}`);
            return;
        }

        const {data} = result;
        const reasons = data.reasons.length ? ` Notes: ${data.reasons.join(' ')}` : '';

        if (tab === 'projects') {
            const matchedArea = sortedAreas.find((area) => area.name.toLowerCase() === data.project.areaName.toLowerCase());
            const next = {
                ...projectDraft,
                id: projectDraft.id || toSlug(data.project.name || data.title),
                name: data.project.name || projectDraft.name,
                description: {
                    en: data.project.description || projectDraft.description.en,
                    es: projectDraft.description.es || data.project.description || '',
                },
                image: data.project.image || projectDraft.image,
                thumbnail: data.project.image || projectDraft.thumbnail,
                factsheetPdf: data.project.factsheetPdf || projectDraft.factsheetPdf,
                floorplansPdf: data.project.floorplansPdf || projectDraft.floorplansPdf,
                videoUrl: data.project.videoUrl || projectDraft.videoUrl,
                gallery: mergeUniqueStrings(projectDraft.gallery, data.project.gallery),
                areaId: matchedArea?.id || projectDraft.areaId,
                areaName: matchedArea?.name || projectDraft.areaName,
                sourceUrls: mergeUniqueStrings(projectDraft.sourceUrls, [data.sourceUrl]),
                helpfulLinks: mergeUniqueStrings(projectDraft.helpfulLinks, data.links),
            };
            setProjectDraft(next);
            setProjectGalleryRaw((next.gallery ?? []).join('\n'));
            setProjectSourceRaw((next.sourceUrls ?? []).join('\n'));
            setProjectLinksRaw((next.helpfulLinks ?? []).join('\n'));
            setStatusMessage(`Project data imported from ${data.sourceUrl}.${reasons}`);
            return;
        }

        if (tab === 'areas') {
            const next = {
                ...areaDraft,
                id: areaDraft.id || toSlug(data.area.name || data.title),
                name: data.area.name || areaDraft.name,
                description: {
                    en: data.area.description || areaDraft.description.en,
                    es: areaDraft.description.es || data.area.description || '',
                },
                image: data.area.image || areaDraft.image,
                bannerImage: data.area.bannerImage || areaDraft.bannerImage,
                gallery: mergeUniqueStrings(areaDraft.gallery, data.area.gallery),
                sourceUrls: mergeUniqueStrings(areaDraft.sourceUrls, [data.sourceUrl]),
                helpfulLinks: mergeUniqueStrings(areaDraft.helpfulLinks, data.links),
            };
            setAreaDraft(next);
            setAreaGalleryRaw((next.gallery ?? []).join('\n'));
            setAreaSourceRaw((next.sourceUrls ?? []).join('\n'));
            setAreaLinksRaw((next.helpfulLinks ?? []).join('\n'));
            setStatusMessage(`Area data imported from ${data.sourceUrl}.${reasons}`);
            return;
        }

        const next = {
            ...agentDraft,
            id: agentDraft.id || toSlug(`${data.agent.firstName} ${data.agent.lastName}`.trim() || data.title),
            firstName: data.agent.firstName || agentDraft.firstName,
            lastName: data.agent.lastName || agentDraft.lastName,
            email: data.agent.email || agentDraft.email,
            phone: data.agent.phone || agentDraft.phone,
            photo: data.agent.photo || agentDraft.photo,
            role: {
                en: data.agent.role || agentDraft.role.en,
                es: agentDraft.role.es || data.agent.role || '',
            },
            sourceUrls: mergeUniqueStrings(agentDraft.sourceUrls, [data.sourceUrl]),
            helpfulLinks: mergeUniqueStrings(agentDraft.helpfulLinks, data.links),
        };
        setAgentDraft(next);
        setAgentSourceRaw((next.sourceUrls ?? []).join('\n'));
        setAgentLinksRaw((next.helpfulLinks ?? []).join('\n'));
        setStatusMessage(`Agent data imported from ${data.sourceUrl}.${reasons}`);
    };

    const uploadProjectMedia = async (
        file: File,
        target: 'image' | 'thumbnail' | 'gallery' | 'factsheetPdf' | 'floorplansPdf' | 'videoUrl',
    ) => {
        clearMessages();
        if (!projectDraft.id.trim()) {
            appendError('Project id is required before uploading media.');
            return;
        }

        const ext = fileExtension(file.name);
        const projectId = projectDraft.id.trim();
        let key = '';
        if (target === 'image' || target === 'thumbnail') key = `assets2/desarrollos/${projectId}/banner.${ext}`;
        if (target === 'gallery') key = `assets2/desarrollos/${projectId}/image-gallery/image (${(projectDraft.gallery?.length ?? 0) + 1}).${ext}`;
        if (target === 'factsheetPdf') key = `assets2/desarrollos/${projectId}/pdfs/hoja.${ext}`;
        if (target === 'floorplansPdf') key = `assets2/desarrollos/${projectId}/pdfs/planos.${ext}`;
        if (target === 'videoUrl') key = `assets2/desarrollos/${projectId}/video.${ext}`;

        setIsUploading(true);
        const result = await uploadBrowserFileToS3(key, file);
        setIsUploading(false);
        if (!result.ok || !result.url) {
            appendError(`Upload failed for ${target}: ${result.error ?? 'Unknown reason.'}`);
            return;
        }

        if (target === 'gallery') {
            const nextGallery = [...(projectDraft.gallery ?? []), result.url];
            setProjectDraft((current) => ({...current, gallery: nextGallery}));
            setProjectGalleryRaw(nextGallery.join('\n'));
            setStatusMessage(`Uploaded gallery image to ${result.url}`);
            return;
        }

        setProjectDraft((current) => ({
            ...current,
            [target]: result.url,
            ...(target === 'image' ? {thumbnail: result.url} : {}),
        }));
        setStatusMessage(`Uploaded ${target} to ${result.url}`);
    };

    const uploadAreaMedia = async (file: File, target: 'image' | 'bannerImage' | 'gallery') => {
        clearMessages();
        if (!areaDraft.id.trim()) {
            appendError('Area id is required before uploading media.');
            return;
        }

        const ext = fileExtension(file.name);
        const areaId = areaDraft.id.trim();
        let key = '';
        if (target === 'image') key = `assets2/areas/${areaId}/thumbnail.${ext}`;
        if (target === 'bannerImage') key = `assets2/areas/${areaId}/banner.${ext}`;
        if (target === 'gallery') key = `assets2/areas/${areaId}/image-gallery/image (${(areaDraft.gallery?.length ?? 0) + 1}).${ext}`;

        setIsUploading(true);
        const result = await uploadBrowserFileToS3(key, file);
        setIsUploading(false);
        if (!result.ok || !result.url) {
            appendError(`Upload failed for ${target}: ${result.error ?? 'Unknown reason.'}`);
            return;
        }

        if (target === 'gallery') {
            const nextGallery = [...(areaDraft.gallery ?? []), result.url];
            setAreaDraft((current) => ({...current, gallery: nextGallery}));
            setAreaGalleryRaw(nextGallery.join('\n'));
            setStatusMessage(`Uploaded gallery image to ${result.url}`);
            return;
        }

        setAreaDraft((current) => ({...current, [target]: result.url}));
        setStatusMessage(`Uploaded ${target} to ${result.url}`);
    };

    const uploadAgentMedia = async (file: File) => {
        clearMessages();
        if (!agentDraft.id.trim()) {
            appendError('Agent id is required before uploading media.');
            return;
        }

        const ext = fileExtension(file.name);
        const key = `assets2/asociados/${agentDraft.id.trim()}.${ext}`;
        setIsUploading(true);
        const result = await uploadBrowserFileToS3(key, file);
        setIsUploading(false);
        if (!result.ok || !result.url) {
            appendError(`Upload failed for photo: ${result.error ?? 'Unknown reason.'}`);
            return;
        }

        setAgentDraft((current) => ({...current, photo: result.url}));
        setStatusMessage(`Uploaded photo to ${result.url}`);
    };

    const onSaveProject = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        clearMessages();
        const draft = {
            ...projectDraft,
            id: projectDraft.id.trim(),
            name: projectDraft.name.trim(),
            areaName: sortedAreas.find((area) => area.id === projectDraft.areaId)?.name ?? projectDraft.areaName,
            amenities: parseLocaleLineItems(amenitiesRaw),
            features: parseLocaleLineItems(featuresRaw),
            gallery: splitLines(projectGalleryRaw),
            sourceUrls: splitLines(projectSourceRaw),
            helpfulLinks: splitLines(projectLinksRaw),
        };

        if (!draft.id || !draft.name || !draft.areaId) {
            appendError('Project id, name, and area are required.');
            return;
        }

        upsertProject(draft);
        setStatusMessage(`Saved project "${draft.name}".`);
        loadProjectDraft(draft.id);
    };

    const onSaveArea = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        clearMessages();
        const draft = {
            ...areaDraft,
            id: areaDraft.id.trim(),
            name: areaDraft.name.trim(),
            gallery: splitLines(areaGalleryRaw),
            sourceUrls: splitLines(areaSourceRaw),
            helpfulLinks: splitLines(areaLinksRaw),
        };
        if (!draft.id || !draft.name) {
            appendError('Area id and name are required.');
            return;
        }

        upsertArea(draft);
        setStatusMessage(`Saved area "${draft.name}".`);
        loadAreaDraft(draft.id);
    };

    const onSaveAgent = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        clearMessages();
        const draft = {
            ...agentDraft,
            id: agentDraft.id.trim(),
            firstName: agentDraft.firstName.trim(),
            lastName: agentDraft.lastName.trim(),
            phone: agentDraft.phone?.trim() || '',
            email: agentDraft.email?.trim() || '',
            sourceUrls: splitLines(agentSourceRaw),
            helpfulLinks: splitLines(agentLinksRaw),
        };
        if (!draft.id || !draft.firstName || !draft.lastName) {
            appendError('Agent id, first name, and last name are required.');
            return;
        }

        upsertAgent(draft);
        setStatusMessage(`Saved agent "${draft.firstName} ${draft.lastName}".`);
        loadAgentDraft(draft.id);
    };

    const onDeleteCurrent = () => {
        clearMessages();
        if (tab === 'projects' && selectedProjectId !== 'new') {
            deleteProject(selectedProjectId);
            loadProjectDraft('new');
            setStatusMessage('Project deleted.');
            return;
        }
        if (tab === 'areas' && selectedAreaId !== 'new') {
            deleteArea(selectedAreaId);
            loadAreaDraft('new');
            setStatusMessage('Area deleted. Projects in that area were also removed.');
            return;
        }
        if (tab === 'agents' && selectedAgentId !== 'new') {
            deleteAgent(selectedAgentId);
            loadAgentDraft('new');
            setStatusMessage('Agent deleted.');
        }
    };

    return (
        <section className="bg-section-bg py-16">
            <div className="site-container">
                <div
                    className="flex flex-col gap-5 border border-navy/[0.12] bg-white p-6 shadow-card lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p className="editorial-label">Admin Console</p>
                        <h1 className="mt-4 text-4xl">Broker Toolkit</h1>
                        <p className="mt-3 text-sm text-muted">Start with web import, then adjust manually only when
                            needed.</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <button type="button" className="button-secondary-light" onClick={resetAdminContent}>Reset Local
                            Overrides
                        </button>
                        <button type="button" className="button-secondary-light" onClick={logout}>Log out</button>
                    </div>
                </div>

                <div className="mt-6 grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
                    <aside className="border border-navy/[0.12] bg-white p-3 shadow-card">
                        {(['projects', 'areas', 'agents'] as EditorTab[]).map((key) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setTab(key)}
                                className={`mb-2 w-full border px-4 py-3 text-left text-xs font-semibold uppercase tracking-editorial ${
                                    tab === key ? 'border-gold bg-gold text-navy' : 'border-navy/[0.15] text-navy hover:border-gold'
                                }`}
                            >
                                {key}
                            </button>
                        ))}
                    </aside>

                    <div className="space-y-6">
                        <section className="border border-navy/[0.12] bg-white p-6 shadow-card">
                            <p className="editorial-label">Import Assistant</p>
                            <h2 className="mt-3 text-3xl">Auto-fill From Official Page</h2>
                            <p className="mt-3 text-sm text-muted">Paste a project/area/agent page URL. The editor will
                                extract available data before you edit fields.</p>
                            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                                <input
                                    className="input-field flex-1"
                                    placeholder="https://example.com/project-page"
                                    value={importUrl}
                                    onChange={(event) => setImportUrl(event.target.value)}
                                />
                                <button type="button" className="button-primary sm:w-auto" onClick={onAutoImport}
                                        disabled={isImporting}>
                                    {isImporting ? 'Importing...' : 'Auto-import'}
                                </button>
                            </div>
                        </section>

                        <div className="border border-navy/[0.12] bg-white p-6 shadow-card">
                            {statusMessage ?
                                <p className="mb-4 border border-[#c9e6ce] bg-[#ecf9ef] p-3 text-sm text-[#1e5b2e]">{statusMessage}</p> : null}
                            {errorMessages.length > 0 ? (
                                <div className="mb-4 border border-[#efc2c2] bg-[#fff3f3] p-3 text-sm text-[#8d2a2a]">
                                    {errorMessages.map((message) => <p key={message}>{message}</p>)}
                                </div>
                            ) : null}
                            {isUploading ? <p className="mb-4 text-sm text-muted">Uploading media...</p> : null}

                            {tab === 'projects' ? (
                                <form onSubmit={onSaveProject} className="space-y-6">
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div>
                                            <label
                                                className="mb-2 block text-xs font-semibold uppercase tracking-editorial text-muted">Select
                                                Project</label>
                                            <select className="input-field" value={selectedProjectId}
                                                    onChange={(event) => loadProjectDraft(event.target.value)}>
                                                <option value="new">New project</option>
                                                {sortedProjects.map((project) => <option key={project.id}
                                                                                         value={project.id}>{project.name}</option>)}
                                            </select>
                                        </div>
                                        <div className="flex items-end justify-end">
                                            <button type="button" className="button-secondary-light"
                                                    onClick={onDeleteCurrent} disabled={selectedProjectId === 'new'}>
                                                Delete Project
                                            </button>
                                        </div>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <input className="input-field" placeholder="id (slug)" value={projectDraft.id}
                                               onChange={(event) => setProjectDraft((current) => ({
                                                   ...current,
                                                   id: event.target.value
                                               }))}/>
                                        <input className="input-field" placeholder="name" value={projectDraft.name}
                                               onChange={(event) => setProjectDraft((current) => ({
                                                   ...current,
                                                   name: event.target.value
                                               }))}/>
                                        <select className="input-field" value={projectDraft.areaId}
                                                onChange={(event) => setProjectDraft((current) => ({
                                                    ...current,
                                                    areaId: event.target.value
                                                }))}>
                                            {sortedAreas.map((area) => <option key={area.id}
                                                                               value={area.id}>{area.name}</option>)}
                                        </select>
                                        <input className="input-field" placeholder="priceFrom"
                                               value={projectDraft.priceFrom ?? ''}
                                               onChange={(event) => setProjectDraft((current) => ({
                                                   ...current,
                                                   priceFrom: event.target.value
                                               }))}/>
                                        <select className="input-field" value={projectDraft.type}
                                                onChange={(event) => setProjectDraft((current) => ({
                                                    ...current,
                                                    type: event.target.value as AdminProject['type']
                                                }))}>
                                            <option value="luxury">luxury</option>
                                            <option value="residential">residential</option>
                                            <option value="resort">resort</option>
                                            <option value="branded">branded</option>
                                        </select>
                                        <select className="input-field" value={projectDraft.status}
                                                onChange={(event) => setProjectDraft((current) => ({
                                                    ...current,
                                                    status: event.target.value as AdminProject['status']
                                                }))}>
                                            <option value="pre-construction">pre-construction</option>
                                            <option value="under-construction">under-construction</option>
                                            <option value="completed">completed</option>
                                        </select>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <input className="input-field" placeholder="tagline (en)"
                                               value={projectDraft.tagline.en}
                                               onChange={(event) => setProjectDraft((current) => ({
                                                   ...current,
                                                   tagline: {...current.tagline, en: event.target.value}
                                               }))}/>
                                        <input className="input-field" placeholder="tagline (es)"
                                               value={projectDraft.tagline.es}
                                               onChange={(event) => setProjectDraft((current) => ({
                                                   ...current,
                                                   tagline: {...current.tagline, es: event.target.value}
                                               }))}/>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <textarea className="input-field textarea-field" placeholder="description (en)"
                                                  value={projectDraft.description.en}
                                                  onChange={(event) => setProjectDraft((current) => ({
                                                      ...current,
                                                      description: {...current.description, en: event.target.value}
                                                  }))}/>
                                        <textarea className="input-field textarea-field" placeholder="description (es)"
                                                  value={projectDraft.description.es}
                                                  onChange={(event) => setProjectDraft((current) => ({
                                                      ...current,
                                                      description: {...current.description, es: event.target.value}
                                                  }))}/>
                                    </div>

                                    <textarea className="input-field textarea-field"
                                              placeholder="amenities: one per line as EN | ES" value={amenitiesRaw}
                                              onChange={(event) => setAmenitiesRaw(event.target.value)}/>
                                    <textarea className="input-field textarea-field"
                                              placeholder="features: one per line as EN | ES" value={featuresRaw}
                                              onChange={(event) => setFeaturesRaw(event.target.value)}/>
                                    <textarea className="input-field textarea-field"
                                              placeholder="gallery URLs: one per line" value={projectGalleryRaw}
                                              onChange={(event) => setProjectGalleryRaw(event.target.value)}/>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <input className="input-field" placeholder="image URL"
                                               value={projectDraft.image}
                                               onChange={(event) => setProjectDraft((current) => ({
                                                   ...current,
                                                   image: event.target.value
                                               }))}/>
                                        <input className="input-field" placeholder="thumbnail URL"
                                               value={projectDraft.thumbnail ?? ''}
                                               onChange={(event) => setProjectDraft((current) => ({
                                                   ...current,
                                                   thumbnail: event.target.value
                                               }))}/>
                                        <input className="input-field" placeholder="factsheet PDF URL"
                                               value={projectDraft.factsheetPdf ?? ''}
                                               onChange={(event) => setProjectDraft((current) => ({
                                                   ...current,
                                                   factsheetPdf: event.target.value
                                               }))}/>
                                        <input className="input-field" placeholder="floorplans PDF URL"
                                               value={projectDraft.floorplansPdf ?? ''}
                                               onChange={(event) => setProjectDraft((current) => ({
                                                   ...current,
                                                   floorplansPdf: event.target.value
                                               }))}/>
                                        <input className="input-field" placeholder="video URL"
                                               value={projectDraft.videoUrl ?? ''}
                                               onChange={(event) => setProjectDraft((current) => ({
                                                   ...current,
                                                   videoUrl: event.target.value
                                               }))}/>
                                        <label className="flex items-center gap-2 text-sm text-navy">
                                            <input type="checkbox" checked={Boolean(projectDraft.featured)}
                                                   onChange={(event) => setProjectDraft((current) => ({
                                                       ...current,
                                                       featured: event.target.checked
                                                   }))}/>
                                            Featured
                                        </label>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <input className="input-field"
                                               placeholder="Broker toolkit Dropbox URL (optional)"
                                               value={projectDraft.mediaToolkitUrl ?? ''}
                                               onChange={(event) => setProjectDraft((current) => ({
                                                   ...current,
                                                   mediaToolkitUrl: event.target.value
                                               }))}/>
                                        <FileUploadButton label="Upload banner/image" accept="image/*"
                                                          onSelect={(file) => uploadProjectMedia(file, 'image')}/>
                                        <FileUploadButton label="Upload gallery image" accept="image/*"
                                                          onSelect={(file) => uploadProjectMedia(file, 'gallery')}/>
                                        <FileUploadButton label="Upload factsheet PDF" accept="application/pdf"
                                                          onSelect={(file) => uploadProjectMedia(file, 'factsheetPdf')}/>
                                        <FileUploadButton label="Upload floorplans PDF" accept="application/pdf"
                                                          onSelect={(file) => uploadProjectMedia(file, 'floorplansPdf')}/>
                                        <FileUploadButton label="Upload video" accept="video/*"
                                                          onSelect={(file) => uploadProjectMedia(file, 'videoUrl')}/>
                                    </div>

                                    <textarea className="input-field textarea-field"
                                              placeholder="Source URLs (one per line)" value={projectSourceRaw}
                                              onChange={(event) => setProjectSourceRaw(event.target.value)}/>
                                    <textarea className="input-field textarea-field"
                                              placeholder="Helpful links (one per line)" value={projectLinksRaw}
                                              onChange={(event) => setProjectLinksRaw(event.target.value)}/>

                                    <button type="submit" className="button-primary">Save Project</button>
                                </form>
                            ) : null}

                            {tab === 'areas' ? (
                                <form onSubmit={onSaveArea} className="space-y-6">
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div>
                                            <label
                                                className="mb-2 block text-xs font-semibold uppercase tracking-editorial text-muted">Select
                                                Area</label>
                                            <select className="input-field" value={selectedAreaId}
                                                    onChange={(event) => loadAreaDraft(event.target.value)}>
                                                <option value="new">New area</option>
                                                {sortedAreas.map((area) => <option key={area.id}
                                                                                   value={area.id}>{area.name}</option>)}
                                            </select>
                                        </div>
                                        <div className="flex items-end justify-end">
                                            <button type="button" className="button-secondary-light"
                                                    onClick={onDeleteCurrent} disabled={selectedAreaId === 'new'}>
                                                Delete Area
                                            </button>
                                        </div>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <input className="input-field" placeholder="id (slug)" value={areaDraft.id}
                                               onChange={(event) => setAreaDraft((current) => ({
                                                   ...current,
                                                   id: event.target.value
                                               }))}/>
                                        <input className="input-field" placeholder="name" value={areaDraft.name}
                                               onChange={(event) => setAreaDraft((current) => ({
                                                   ...current,
                                                   name: event.target.value
                                               }))}/>
                                        <input className="input-field" placeholder="tagline (en)"
                                               value={areaDraft.tagline.en}
                                               onChange={(event) => setAreaDraft((current) => ({
                                                   ...current,
                                                   tagline: {...current.tagline, en: event.target.value}
                                               }))}/>
                                        <input className="input-field" placeholder="tagline (es)"
                                               value={areaDraft.tagline.es}
                                               onChange={(event) => setAreaDraft((current) => ({
                                                   ...current,
                                                   tagline: {...current.tagline, es: event.target.value}
                                               }))}/>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <textarea className="input-field textarea-field" placeholder="description (en)"
                                                  value={areaDraft.description.en}
                                                  onChange={(event) => setAreaDraft((current) => ({
                                                      ...current,
                                                      description: {...current.description, en: event.target.value}
                                                  }))}/>
                                        <textarea className="input-field textarea-field" placeholder="description (es)"
                                                  value={areaDraft.description.es}
                                                  onChange={(event) => setAreaDraft((current) => ({
                                                      ...current,
                                                      description: {...current.description, es: event.target.value}
                                                  }))}/>
                                    </div>

                                    <textarea className="input-field textarea-field"
                                              placeholder="gallery URLs: one per line" value={areaGalleryRaw}
                                              onChange={(event) => setAreaGalleryRaw(event.target.value)}/>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <input className="input-field" placeholder="thumbnail URL"
                                               value={areaDraft.image} onChange={(event) => setAreaDraft((current) => ({
                                            ...current,
                                            image: event.target.value
                                        }))}/>
                                        <input className="input-field" placeholder="banner URL"
                                               value={areaDraft.bannerImage}
                                               onChange={(event) => setAreaDraft((current) => ({
                                                   ...current,
                                                   bannerImage: event.target.value
                                               }))}/>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <input className="input-field"
                                               placeholder="Broker toolkit Dropbox URL (optional)"
                                               value={areaDraft.mediaToolkitUrl ?? ''}
                                               onChange={(event) => setAreaDraft((current) => ({
                                                   ...current,
                                                   mediaToolkitUrl: event.target.value
                                               }))}/>
                                        <FileUploadButton label="Upload thumbnail" accept="image/*"
                                                          onSelect={(file) => uploadAreaMedia(file, 'image')}/>
                                        <FileUploadButton label="Upload banner" accept="image/*"
                                                          onSelect={(file) => uploadAreaMedia(file, 'bannerImage')}/>
                                        <FileUploadButton label="Upload gallery image" accept="image/*"
                                                          onSelect={(file) => uploadAreaMedia(file, 'gallery')}/>
                                    </div>

                                    <textarea className="input-field textarea-field"
                                              placeholder="Source URLs (one per line)" value={areaSourceRaw}
                                              onChange={(event) => setAreaSourceRaw(event.target.value)}/>
                                    <textarea className="input-field textarea-field"
                                              placeholder="Helpful links (one per line)" value={areaLinksRaw}
                                              onChange={(event) => setAreaLinksRaw(event.target.value)}/>

                                    <button type="submit" className="button-primary">Save Area</button>
                                </form>
                            ) : null}

                            {tab === 'agents' ? (
                                <form onSubmit={onSaveAgent} className="space-y-6">
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div>
                                            <label
                                                className="mb-2 block text-xs font-semibold uppercase tracking-editorial text-muted">Select
                                                Agent</label>
                                            <select className="input-field" value={selectedAgentId}
                                                    onChange={(event) => loadAgentDraft(event.target.value)}>
                                                <option value="new">New agent</option>
                                                {sortedAgents.map((agent) => <option key={agent.id}
                                                                                     value={agent.id}>{agent.firstName} {agent.lastName}</option>)}
                                            </select>
                                        </div>
                                        <div className="flex items-end justify-end">
                                            <button type="button" className="button-secondary-light"
                                                    onClick={onDeleteCurrent} disabled={selectedAgentId === 'new'}>
                                                Delete Agent
                                            </button>
                                        </div>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <input className="input-field" placeholder="id (slug)" value={agentDraft.id}
                                               onChange={(event) => setAgentDraft((current) => ({
                                                   ...current,
                                                   id: event.target.value
                                               }))}/>
                                        <input className="input-field" placeholder="first name"
                                               value={agentDraft.firstName}
                                               onChange={(event) => setAgentDraft((current) => ({
                                                   ...current,
                                                   firstName: event.target.value
                                               }))}/>
                                        <input className="input-field" placeholder="last name"
                                               value={agentDraft.lastName}
                                               onChange={(event) => setAgentDraft((current) => ({
                                                   ...current,
                                                   lastName: event.target.value
                                               }))}/>
                                        <input className="input-field" placeholder="email"
                                               value={agentDraft.email ?? ''}
                                               onChange={(event) => setAgentDraft((current) => ({
                                                   ...current,
                                                   email: event.target.value
                                               }))}/>
                                        <input className="input-field" placeholder="phone"
                                               value={agentDraft.phone ?? ''}
                                               onChange={(event) => setAgentDraft((current) => ({
                                                   ...current,
                                                   phone: event.target.value
                                               }))}/>
                                        <input className="input-field" placeholder="photo URL"
                                               value={agentDraft.photo ?? ''}
                                               onChange={(event) => setAgentDraft((current) => ({
                                                   ...current,
                                                   photo: event.target.value
                                               }))}/>
                                        <input className="input-field" placeholder="role (en)"
                                               value={agentDraft.role.en}
                                               onChange={(event) => setAgentDraft((current) => ({
                                                   ...current,
                                                   role: {...current.role, en: event.target.value}
                                               }))}/>
                                        <input className="input-field" placeholder="role (es)"
                                               value={agentDraft.role.es}
                                               onChange={(event) => setAgentDraft((current) => ({
                                                   ...current,
                                                   role: {...current.role, es: event.target.value}
                                               }))}/>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <input className="input-field"
                                               placeholder="Broker toolkit Dropbox URL (optional)"
                                               value={agentDraft.mediaToolkitUrl ?? ''}
                                               onChange={(event) => setAgentDraft((current) => ({
                                                   ...current,
                                                   mediaToolkitUrl: event.target.value
                                               }))}/>
                                        <FileUploadButton label="Upload photo" accept="image/*"
                                                          onSelect={uploadAgentMedia}/>
                                    </div>

                                    <textarea className="input-field textarea-field"
                                              placeholder="Source URLs (one per line)" value={agentSourceRaw}
                                              onChange={(event) => setAgentSourceRaw(event.target.value)}/>
                                    <textarea className="input-field textarea-field"
                                              placeholder="Helpful links (one per line)" value={agentLinksRaw}
                                              onChange={(event) => setAgentLinksRaw(event.target.value)}/>

                                    <button type="submit" className="button-primary">Save Agent</button>
                                </form>
                            ) : null}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

function FileUploadButton({
                              label,
                              accept,
                              onSelect,
                          }: {
    label: string;
    accept: string;
    onSelect: (file: File) => void | Promise<void>;
}) {
    return (
        <label
            className="inline-flex cursor-pointer items-center justify-center border border-navy/[0.2] px-4 py-3 text-xs font-semibold uppercase tracking-editorial text-navy hover:border-gold">
            {label}
            <input
                type="file"
                accept={accept}
                className="sr-only"
                onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    void onSelect(file);
                    event.currentTarget.value = '';
                }}
            />
        </label>
    );
}

