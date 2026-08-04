import {ChevronLeft, ChevronRight, LayoutGrid, X} from 'lucide-react';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {useTranslation} from '../../i18n';

interface ImageGalleryProps {
    images: string[];
    alt: string;
}


export default function ImageGallery({images: sourceImages, alt}: ImageGalleryProps) {
    const {t} = useTranslation();
    const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
    const [isOverviewOpen, setIsOverviewOpen] = useState(false);
    // Images that fail to load at runtime are dropped so the layout re-flows
    // instead of showing a broken/empty tile.
    const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
    const images = useMemo(() => sourceImages.filter((src) => !failed.has(src)), [sourceImages, failed]);

    const markFailed = useCallback((src: string) => {
        setFailed((prev) => {
            const next = new Set(prev);
            next.add(src);
            return next;
        });
    }, []);

    const close = useCallback(() => setLightboxIndex(null), []);
    const prev = useCallback(() => setLightboxIndex((i) => (i !== null ? (i - 1 + images.length) % images.length : null)), [images.length]);
    const next = useCallback(() => setLightboxIndex((i) => (i !== null ? (i + 1) % images.length : null)), [images.length]);

    useEffect(() => {
        if (lightboxIndex === null && !isOverviewOpen) return;
        const handler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                close();
                setIsOverviewOpen(false);
            }
            if (e.key === 'ArrowLeft') prev();
            if (e.key === 'ArrowRight') next();
        };
        window.addEventListener('keydown', handler);
        document.documentElement.style.overflow = 'hidden';
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', handler);
            document.documentElement.style.overflow = '';
            document.body.style.overflow = '';
        };
    }, [lightboxIndex, isOverviewOpen, close, prev, next]);

    if (!images.length) return null;

    // The mosaic adapts to how many photos exist: 1 hero shot, side-by-side
    // pairs, 1+2, 1+3, or the full 1+4 grid with a "+N" counter.
    const visible = images.slice(0, 5);
    const remaining = images.length - visible.length;

    const gridClass = {
        1: 'grid-cols-1 grid-rows-1',
        2: 'grid-cols-2 grid-rows-1',
        3: 'grid-cols-3 grid-rows-2',
        4: 'grid-cols-4 grid-rows-2',
        5: 'grid-cols-4 grid-rows-2',
    }[visible.length as 1 | 2 | 3 | 4 | 5];

    const tileClass = (i: number): string => {
        if (visible.length <= 2) return '';
        if (i === 0) return 'col-span-2 row-span-2';
        if (visible.length === 4 && i === 1) return 'col-span-2';
        return '';
    };

    const galleryImg = (src: string, i: number) => (
        <button
            key={src}
            type="button"
            className={`group relative cursor-pointer overflow-hidden ${tileClass(i)}`}
            onClick={() => {
                if (i === visible.length - 1 && remaining > 0) {
                    setIsOverviewOpen(true);
                } else {
                    setLightboxIndex(i);
                }
            }}
        >
            <img
                src={src}
                alt={`${alt} ${i + 1}`}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
                decoding="async"
                onError={() => markFailed(src)}
            />
            {i === visible.length - 1 && remaining > 0 && (
                <span
                    className="absolute inset-0 flex items-center justify-center bg-[rgba(15,27,45,0.55)] text-lg font-medium text-cream">
          +{remaining}
        </span>
            )}
        </button>
    );

    return (
        <>
            <div className="relative group/gallery">
                <div className={`grid ${gridClass} gap-1.5 overflow-hidden rounded-lg`} style={{height: 420}}>
                    {visible.map((src, i) => galleryImg(src, i))}
                </div>

                {images.length > 2 && (
                    <button
                        type="button"
                        onClick={() => setIsOverviewOpen(true)}
                        className="absolute bottom-4 right-4 z-10 flex items-center gap-2 rounded-md bg-white px-3.5 py-2 text-xs font-bold uppercase tracking-editorial text-navy shadow-soft transition hover:bg-gold hover:text-white"
                    >
                        <LayoutGrid size={14}/>
                        {t('projectDetail.viewAllPhotos')}
                    </button>
                )}
            </div>

            {/* Overview Grid Modal */}
            {isOverviewOpen && (
                <div className="fixed inset-0 z-[60] flex flex-col bg-section-bg overflow-hidden">
                    <div
                        className="sticky top-0 z-10 flex items-center justify-between border-b border-navy/10 bg-section-bg px-6 py-4">
                        <h3 className="text-xs font-bold uppercase tracking-editorial text-navy">{t('projectDetail.photoGallery')}</h3>
                        <button
                            type="button"
                            onClick={() => setIsOverviewOpen(false)}
                            className="rounded-full bg-navy/5 p-2 text-navy transition hover:bg-navy/10"
                        >
                            <X size={20}/>
                        </button>
                    </div>
                    <div className="flex-1 overflow-y-auto site-container py-12">
                        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                            {images.map((src, i) => (
                                <button
                                    key={`${src}-${i}`}
                                    type="button"
                                    className="group relative aspect-[4/3] cursor-pointer overflow-hidden rounded-lg bg-navy/5"
                                    onClick={() => {
                                        setLightboxIndex(i);
                                        setIsOverviewOpen(false);
                                    }}
                                >
                                    <img
                                        src={src}
                                        alt={`${alt} ${i + 1}`}
                                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                                        loading="lazy"
                                        onError={() => markFailed(src)}
                                    />
                                    <div className="absolute inset-0 bg-navy/0 transition-colors group-hover:bg-navy/10" />
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Lightbox overlay */}
            {lightboxIndex !== null && images[lightboxIndex] !== undefined && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(0,0,0,0.92)]"
                     onClick={close}>
                    <div className="absolute right-4 top-4 z-10 flex gap-2">
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                close();
                                setIsOverviewOpen(true);
                            }}
                            className="rounded-full bg-white/[0.12] p-2 text-cream transition hover:bg-white/[0.24]"
                            title={t('projectDetail.photoGallery')}
                        >
                            <LayoutGrid size={22}/>
                        </button>
                        <button type="button" onClick={close}
                                className="rounded-full bg-white/[0.12] p-2 text-cream transition hover:bg-white/[0.24]">
                            <X size={22}/>
                        </button>
                    </div>

                    <button
                        type="button"
                        className="absolute left-4 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/[0.12] p-2.5 text-cream transition hover:bg-white/[0.24]"
                        onClick={(e) => {
                            e.stopPropagation();
                            prev();
                        }}
                    >
                        <ChevronLeft size={24}/>
                    </button>

                    <img
                        src={images[lightboxIndex]}
                        alt={`${alt} ${lightboxIndex + 1}`}
                        className="max-h-[85vh] max-w-[90vw] rounded object-contain"
                        onClick={(e) => e.stopPropagation()}
                    />

                    <button
                        type="button"
                        className="absolute right-4 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/[0.12] p-2.5 text-cream transition hover:bg-white/[0.24]"
                        onClick={(e) => {
                            e.stopPropagation();
                            next();
                        }}
                    >
                        <ChevronRight size={24}/>
                    </button>

                    <span className="absolute bottom-6 left-1/2 -translate-x-1/2 text-sm text-white/[0.6]">
            {lightboxIndex + 1} / {images.length}
          </span>
                </div>
            )}
        </>
    );
}
