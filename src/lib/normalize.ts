/** Strip diacritics and lowercase so "Áreas" matches "areas". */
export function normalize(value: string): string {
    return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
}
