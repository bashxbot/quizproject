import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { QuizState, QuizActions, Language, AspectRatio, Option } from './types';
import { LANGUAGES } from './types';

const generateId = () => Math.random().toString(36).substring(2, 9);
const getNextLetter = (options: Option[]): string => {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return letters[options.length] || 'A';
};

const initialOptions: Option[] = [
  { id: generateId(), letter: 'A', value: '' },
  { id: generateId(), letter: 'B', value: '' },
  { id: generateId(), letter: 'C', value: '' },
  { id: generateId(), letter: 'D', value: '' },
];

const initialState: QuizState = {
  title: 'WHAT IS THE OUTPUT?',
  code: `def greet(name):
    return f"Hello, {name}!"

print(greet("World"))`,
  options: initialOptions,
  handle: '@codingforgeai',
  showHandle: true,
  selectedLanguage: LANGUAGES[0],
  selectedTemplate: 'classic-dark',
  aspectRatio: '1:1',
  zoomLevel: -1,
  isDarkMode: true,
  isGenerating: false,
};

export const useQuizStore = create<QuizState & QuizActions>()(
  persist(
    (set, get) => ({
      ...initialState,

      setTitle: (title) => set({ title }),

      setCode: (code) => set({ code }),

      addOption: () => {
        const { options } = get();
        if (options.length >= 26) return;
        
        const newOption: Option = {
          id: generateId(),
          letter: getNextLetter(options),
          value: '',
        };
        set({ options: [...options, newOption] });
      },

      removeOption: (id) => {
        const { options } = get();
        if (options.length <= 2) return;
        
        const filtered = options.filter(o => o.id !== id);
        const reLettered = filtered.map((o, i) => ({
          ...o,
          letter: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i],
        }));
        set({ options: reLettered });
      },

      updateOption: (id, value) => {
        const { options } = get();
        set({
          options: options.map(o => o.id === id ? { ...o, value } : o),
        });
      },

      setOptions: (options) => set({ options }),

      setHandle: (handle) => set({ handle }),

      setShowHandle: (showHandle) => set({ showHandle }),

      setSelectedLanguage: (selectedLanguage) => set({ selectedLanguage }),

      setSelectedTemplate: (selectedTemplate) => set({ selectedTemplate }),

      setAspectRatio: (aspectRatio) => set({ aspectRatio }),

      setZoomLevel: (zoomLevel) => set({ zoomLevel }),

      setIsDarkMode: (isDarkMode) => set({ isDarkMode }),

      setIsGenerating: (isGenerating) => set({ isGenerating }),

      resetForm: () => {
        const { isDarkMode, selectedTemplate, selectedLanguage } = get();
        set({
          ...initialState,
          isDarkMode,
          selectedTemplate,
          selectedLanguage,
          options: [
            { id: generateId(), letter: 'A', value: '' },
            { id: generateId(), letter: 'B', value: '' },
            { id: generateId(), letter: 'C', value: '' },
            { id: generateId(), letter: 'D', value: '' },
          ],
        });
      },
    }),
    {
      name: 'quiz-generator-storage',
      partialize: (state) => ({
        selectedTemplate: state.selectedTemplate,
        selectedLanguage: state.selectedLanguage,
        handle: state.handle,
        showHandle: state.showHandle,
        aspectRatio: state.aspectRatio,
        isDarkMode: state.isDarkMode,
      }),
    }
  )
);
