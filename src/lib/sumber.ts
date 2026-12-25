export const REPO = 'https://github.com/lesaullianachmadargito/baca-tanaman';

export const SUMBER = {
  plantcv: {
    teks: 'Schuhl H, Acosta-Gamboa L, dkk. PlantCV thermal image analysis tutorial (data: FLIR0077.csv). CC BY 4.0.',
    url: 'https://doi.org/10.5281/zenodo.10552709',
  },
  messina: {
    teks: 'Messina G, Modica G (2020). Applications of UAV Thermal Imagery in Precision Agriculture. Remote Sensing 12(9):1491.',
    url: 'https://www.mdpi.com/2072-4292/12/9/1491',
  },
  costa: {
    teks: 'Costa JM, Grant OM, Chaves MM (2013). Thermography to explore plant–environment interactions. Journal of Experimental Botany 64(13):3937.',
    url: 'https://doi.org/10.1093/jxb/ert029',
  },
  fahad: {
    teks: 'Fahad S, dkk. (2017). Crop Production under Drought and Heat Stress. Frontiers in Plant Science 8:1147.',
    url: 'https://doi.org/10.3389/fpls.2017.01147',
  },
  buss: {
    teks: 'Buss E, Aust T, Hamann H (2026). Water Stress Detection from Plant Electrophysiology. Zenodo.',
    url: 'https://doi.org/10.5281/zenodo.22081982',
  },
  haeverbeke: {
    teks: 'Van Haeverbeke M, De Baets B, Stock M (2023). Plant impedance spectroscopy. Frontiers in Plant Science 14:1187573.',
    url: 'https://doi.org/10.3389/fpls.2023.1187573',
  },
  ndvi: {
    teks: 'Wikipedia: Normalized difference vegetation index.',
    url: 'https://en.wikipedia.org/wiki/Normalized_difference_vegetation_index',
  },
  fluoresensi: {
    teks: 'Wikipedia: Chlorophyll fluorescence.',
    url: 'https://en.wikipedia.org/wiki/Chlorophyll_fluorescence',
  },
  ecostress: {
    teks: 'NASA Jet Propulsion Laboratory. ECOSTRESS.',
    url: 'https://ecostress.jpl.nasa.gov/',
  },
} as const;

export type KunciSumber = keyof typeof SUMBER;
export const tautan = (jalur: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${jalur}`;
