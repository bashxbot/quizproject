export interface Language {
  id: string;
  name: string;
  code: string;
  icon: string;
}

export interface Option {
  id: string;
  letter: string;
  value: string;
}

export type AspectRatio = '1:1' | '4:5' | '16:9';

export interface Template {
  id: string;
  name: string;
  background: string;
  titleColor: string;
  codeBackground: string;
  codeBorder: string;
  codeTextColor: string;
  optionColor: string;
  optionLetterColor: string;
  handleColor: string;
  accentColor: string;
  fontStyle?: string;
  glassEffect?: boolean;
  neonGlow?: boolean;
}

export interface QuizState {
  title: string;
  code: string;
  options: Option[];
  handle: string;
  showHandle: boolean;
  selectedLanguage: Language;
  selectedTemplate: string;
  aspectRatio: AspectRatio;
  zoomLevel: number;
  isDarkMode: boolean;
  isGenerating: boolean;
}

export interface QuizActions {
  setTitle: (title: string) => void;
  setCode: (code: string) => void;
  addOption: () => void;
  removeOption: (id: string) => void;
  updateOption: (id: string, value: string) => void;
  setOptions: (options: Option[]) => void;
  setHandle: (handle: string) => void;
  setShowHandle: (show: boolean) => void;
  setSelectedLanguage: (language: Language) => void;
  setSelectedTemplate: (templateId: string) => void;
  setAspectRatio: (ratio: AspectRatio) => void;
  setZoomLevel: (level: number) => void;
  setIsDarkMode: (isDark: boolean) => void;
  setIsGenerating: (isGenerating: boolean) => void;
  resetForm: () => void;
}

export const LANGUAGES: Language[] = [
  { id: 'python', name: 'Python', code: 'python', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/python/python-original.svg' },
  { id: 'javascript', name: 'JavaScript', code: 'javascript', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg' },
  { id: 'typescript', name: 'TypeScript', code: 'typescript', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/typescript/typescript-original.svg' },
  { id: 'java', name: 'Java', code: 'java', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/java/java-original.svg' },
  { id: 'cpp', name: 'C++', code: 'cpp', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/cplusplus/cplusplus-original.svg' },
  { id: 'csharp', name: 'C#', code: 'csharp', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/csharp/csharp-original.svg' },
  { id: 'c', name: 'C', code: 'c', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/c/c-original.svg' },
  { id: 'ruby', name: 'Ruby', code: 'ruby', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/ruby/ruby-original.svg' },
  { id: 'php', name: 'PHP', code: 'php', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/php/php-original.svg' },
  { id: 'swift', name: 'Swift', code: 'swift', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/swift/swift-original.svg' },
  { id: 'go', name: 'Go', code: 'go', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/go/go-original.svg' },
  { id: 'rust', name: 'Rust', code: 'rust', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/rust/rust-original.svg' },
  { id: 'kotlin', name: 'Kotlin', code: 'kotlin', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/kotlin/kotlin-original.svg' },
  { id: 'r', name: 'R', code: 'r', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/r/r-original.svg' },
  { id: 'perl', name: 'Perl', code: 'perl', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/perl/perl-original.svg' },
  { id: 'scala', name: 'Scala', code: 'scala', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/scala/scala-original.svg' },
  { id: 'haskell', name: 'Haskell', code: 'haskell', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/haskell/haskell-original.svg' },
  { id: 'dart', name: 'Dart', code: 'dart', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/dart/dart-original.svg' },
];

export const ASPECT_RATIOS: { value: AspectRatio; label: string; width: number; height: number }[] = [
  { value: '1:1', label: 'Square', width: 1080, height: 1080 },
  { value: '4:5', label: 'Portrait', width: 720, height: 1280 },
  { value: '16:9', label: 'Landscape', width: 1920, height: 1080 },
];
